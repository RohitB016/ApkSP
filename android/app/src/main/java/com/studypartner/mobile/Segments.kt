package com.studypartner.mobile

/** One usage event (same numbers as android.app.usage.UsageEvents.Event). */
data class Ev(val type: Int, val pkg: String?, val ts: Long)

/** An app that was in front from [start] to [end] (epoch milliseconds). */
data class Seg(val pkg: String, val start: Long, val end: Long)

class SegmentResult(val segments: List<Seg>, val stillOpen: String?)

/**
 * Turns the phone's app-switch events into "app X was open from A to B".
 * Pure Kotlin on purpose, so it can be tested without a phone.
 */
object Segments {
    const val MOVE_TO_FOREGROUND = 1
    const val MOVE_TO_BACKGROUND = 2
    const val SCREEN_NON_INTERACTIVE = 16
    const val DEVICE_SHUTDOWN = 26

    /**
     * @param openPkg app that was already in front at [since] (from the last run)
     * @param since   start of the window these events cover
     * @param now     end of the window; the open app is reported up to here
     */
    fun build(
        events: List<Ev>,
        openPkg: String?,
        since: Long,
        now: Long,
        minMs: Long = 5_000
    ): SegmentResult {
        var cur: String? = openPkg
        var curStart = since
        val out = ArrayList<Seg>()

        fun close(end: Long) {
            val p = cur
            if (p != null && end - curStart >= minMs) out.add(Seg(p, curStart, end))
            cur = null
        }

        for (e in events) {
            when (e.type) {
                MOVE_TO_FOREGROUND -> {
                    val pkg = e.pkg
                    if (pkg != null && pkg != cur) {
                        close(e.ts)
                        cur = pkg
                        curStart = e.ts
                    }
                }
                MOVE_TO_BACKGROUND -> if (e.pkg == cur) close(e.ts)
                SCREEN_NON_INTERACTIVE, DEVICE_SHUTDOWN -> close(e.ts)
            }
        }

        val stillOpen = cur
        close(now) // report the part so far; the next run continues the same app
        return SegmentResult(out, stillOpen)
    }
}
