package com.studypartner.mobile

import android.app.AppOpsManager
import android.app.job.JobInfo
import android.app.job.JobScheduler
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Process
import java.io.IOException

object Usage {
    fun hasAccess(ctx: Context): Boolean {
        val ops = ctx.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        @Suppress("DEPRECATION")
        return ops.checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName
        ) == AppOpsManager.MODE_ALLOWED
    }
}

/** Starts and stops everything that tracks in the background. */
object TrackingControl {
    fun prefs(ctx: Context): SharedPreferences =
        ctx.getSharedPreferences("sp", Context.MODE_PRIVATE)

    fun isPaired(ctx: Context) = prefs(ctx).getString("token", null) != null

    fun isEnabled(ctx: Context) = prefs(ctx).getBoolean("enabled", true)

    fun isReady(ctx: Context) = isPaired(ctx) && isEnabled(ctx) && Usage.hasAccess(ctx)

    fun start(ctx: Context) {
        try {
            ctx.startForegroundService(Intent(ctx, TrackerService::class.java))
        } catch (ignored: Exception) {
            // not allowed right now (app in background); the periodic job still collects
        }
        SyncJobService.schedule(ctx)
    }

    fun stop(ctx: Context) {
        ctx.stopService(Intent(ctx, TrackerService::class.java))
        SyncJobService.cancel(ctx)
    }
}

/** Reads the app-usage events since the last run and uploads them. */
object Collector {
    private val study = setOf(
        "com.google.android.apps.classroom", "com.duolingo", "org.khanacademy.android",
        "com.google.android.apps.docs", "com.google.android.apps.docs.editors.docs",
        "com.google.android.keep", "com.microsoft.office.word", "com.microsoft.office.onenote",
        "notion.id", "com.byjus.thelearningapp", "com.unacademy.consumption", "com.udemy.android",
        "org.coursera.android", "com.ichi2.anki", "com.adobe.reader", "com.google.android.apps.books"
    )

    private val distraction = setOf(
        "com.instagram.android", "com.facebook.katana", "com.snapchat.android",
        "com.zhiliaoapp.musically", "com.twitter.android", "com.reddit.frontpage",
        "com.netflix.mediaclient", "com.facebook.orca"
    )

    private val labels = HashMap<String, Pair<String, String>>()

    /** Apps that are not "studying or distracting": the launcher, system UI and this app. */
    fun skippedPackages(ctx: Context): Set<String> {
        val home = ctx.packageManager.resolveActivity(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0
        )?.activityInfo?.packageName
        return setOfNotNull(ctx.packageName, "com.android.systemui", "android", home)
    }

    /** Friendly app name and the category used by the dashboard. */
    @Synchronized
    fun describe(ctx: Context, pkg: String): Pair<String, String> {
        labels[pkg]?.let { return it }
        val pm = ctx.packageManager
        val result = try {
            val ai = pm.getApplicationInfo(pkg, 0)
            val category = when {
                pkg in distraction ||
                    ai.category == ApplicationInfo.CATEGORY_GAME ||
                    ai.category == ApplicationInfo.CATEGORY_SOCIAL -> "Distraction"
                pkg in study || ai.category == ApplicationInfo.CATEGORY_PRODUCTIVITY -> "Study"
                else -> "Neutral"
            }
            pm.getApplicationLabel(ai).toString() to category
        } catch (ignored: PackageManager.NameNotFoundException) {
            pkg to "Neutral"
        }
        labels[pkg] = result
        return result
    }

    /**
     * Uploads everything since the last run.
     * @return false if the server could not be reached (the same events are read again next time)
     */
    @Synchronized
    fun collect(ctx: Context): Boolean {
        val prefs = TrackingControl.prefs(ctx)
        val token = prefs.getString("token", null) ?: return true
        val now = System.currentTimeMillis()
        val since = prefs.getLong("cursor", now - 5 * 60_000)

        val usm = ctx.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val events = ArrayList<Ev>()
        val query = usm.queryEvents(since, now)
        val e = UsageEvents.Event()
        while (query.hasNextEvent()) {
            query.getNextEvent(e)
            events.add(Ev(e.eventType, e.packageName, e.timeStamp))
        }

        val result = Segments.build(events, prefs.getString("open", null), since, now)
        val skip = skippedPackages(ctx)

        try {
            for (seg in result.segments) {
                if (seg.pkg in skip) continue
                val (label, category) = describe(ctx, seg.pkg)
                try {
                    Api.upload(token, label, category, seg.start, seg.end)
                } catch (ignored: BadRecord) {
                    // the server will never accept this one, drop it
                }
            }
        } catch (ignored: AuthRejected) {
            // the pairing was removed on the website: ask to pair again next time the app opens
            prefs.edit().remove("token").apply()
            return true
        } catch (ignored: IOException) {
            return false // cursor not moved; the server drops duplicates when we retry
        }

        prefs.edit().putLong("cursor", now).putString("open", result.stillOpen).apply()
        return true
    }
}
