
import sqlite3
import os
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
# the Windows installer sets this so data survives outside the packaged exe
DATA_DIRECTORY = Path(os.environ.get("STUDYPARTNER_DATA_DIR") or PROJECT_ROOT / "data")
DATABASE_PATH = DATA_DIRECTORY / "activity.db"


def get_connection():
    DATA_DIRECTORY.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                app_name TEXT NOT NULL,
                window_title TEXT NOT NULL,
                process_id INTEGER,
                started_at TEXT NOT NULL,
                ended_at TEXT NOT NULL,
                duration_seconds INTEGER NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                synced_at TEXT,
                category TEXT NOT NULL DEFAULT 'Neutral',
                suggested_subject_id INTEGER,
                suggested_subject_name TEXT,
                suggestion_score INTEGER
            )
        """)

        columns = {
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(activity_logs)"
            ).fetchall()
        }

        migrations = {
            "synced_at": """
                ALTER TABLE activity_logs
                ADD COLUMN synced_at TEXT
            """,
            "category": """
                ALTER TABLE activity_logs
                ADD COLUMN category TEXT NOT NULL DEFAULT 'Neutral'
            """,
            "suggested_subject_id": """
                ALTER TABLE activity_logs
                ADD COLUMN suggested_subject_id INTEGER
            """,
            "suggested_subject_name": """
                ALTER TABLE activity_logs
                ADD COLUMN suggested_subject_name TEXT
            """,
            "suggestion_score": """
                ALTER TABLE activity_logs
                ADD COLUMN suggestion_score INTEGER
            """,
        }

        for column_name, migration in migrations.items():
            if column_name not in columns:
                connection.execute(migration)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS subject_cache (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                cached_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_activity_started_at
            ON activity_logs(started_at)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_activity_app_name
            ON activity_logs(app_name)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_activity_synced_at
            ON activity_logs(synced_at)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_activity_category
            ON activity_logs(category)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_activity_suggested_subject
            ON activity_logs(suggested_subject_id)
        """)

        connection.commit()


def save_subjects(subjects):
    with get_connection() as connection:
        connection.execute("DELETE FROM subject_cache")

        connection.executemany(
            """
            INSERT INTO subject_cache (
                id,
                name,
                description,
                cached_at
            )
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            """,
            [
                (
                    subject["id"],
                    subject["name"],
                    subject.get("description"),
                )
                for subject in subjects
            ],
        )

        connection.commit()


def get_cached_subjects():
    with get_connection() as connection:
        cursor = connection.execute("""
            SELECT id, name, description
            FROM subject_cache
            ORDER BY name COLLATE NOCASE
        """)

        return [dict(row) for row in cursor.fetchall()]


def save_activity(
    app_name,
    window_title,
    process_id,
    started_at,
    ended_at,
    duration_seconds,
    category="Neutral",
    suggested_subject_id=None,
    suggested_subject_name=None,
    suggestion_score=None,
):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO activity_logs (
                app_name,
                window_title,
                process_id,
                started_at,
                ended_at,
                duration_seconds,
                category,
                suggested_subject_id,
                suggested_subject_name,
                suggestion_score
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                app_name,
                window_title,
                process_id,
                started_at,
                ended_at,
                duration_seconds,
                category,
                suggested_subject_id,
                suggested_subject_name,
                suggestion_score,
            ),
        )

        connection.commit()
        return cursor.lastrowid


def get_recent_activities(limit=20):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            SELECT *
            FROM activity_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        )

        return [dict(row) for row in cursor.fetchall()]


def get_unsynced_activities(limit=100):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            SELECT *
            FROM activity_logs
            WHERE synced_at IS NULL
            ORDER BY id ASC
            LIMIT ?
            """,
            (limit,),
        )

        return [dict(row) for row in cursor.fetchall()]


def mark_activity_synced(activity_id):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE activity_logs
            SET synced_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND synced_at IS NULL
            """,
            (activity_id,),
        )

        connection.commit()
        return cursor.rowcount > 0


if __name__ == "__main__":
    initialize_database()
    print(f"Database initialized: {DATABASE_PATH}")

