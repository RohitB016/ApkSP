package com.studypartner.mobile

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import java.io.IOException

/**
 * Real-time tracking. While it runs it
 *  - notices which app is in front every few seconds and tells the dashboard (live card)
 *  - uploads finished usage about once a minute
 */
class TrackerService : Service() {

    @Volatile private var running = false
    private var worker: Thread? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "Tracking", NotificationManager.IMPORTANCE_LOW)
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Android requires this right after startForegroundService, even if we stop again below.
        enterForeground()

        if (!TrackingControl.isEnabled(this) || !TrackingControl.isPaired(this)) {
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        if (worker == null) {
            running = true
            worker = Thread({ loop() }, "studypartner-tracker").also { it.start() }
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        worker?.interrupt()
        worker = null
        val app = applicationContext
        Thread { // best effort: save the last stretch
            try { Collector.collect(app) } catch (ignored: Exception) { }
        }.start()
        super.onDestroy()
    }

    private fun enterForeground() {
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        val notification = Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("StudyPartner is tracking")
            .setContentText("Recording which apps you use. No screenshots.")
            .setContentIntent(open)
            .setOngoing(true)
            .build()

        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun loop() {
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val power = getSystemService(Context.POWER_SERVICE) as PowerManager
        val skip = Collector.skippedPackages(this)

        var current: String? = null
        var lastPoll = System.currentTimeMillis() - SEED_LOOKBACK_MS
        var lastCollect = 0L
        var heartbeatFailures = 0
        var heartbeatPausedUntil = 0L

        while (running) {
            val now = System.currentTimeMillis()

            try {
                if (!Usage.hasAccess(this)) break // permission was switched off

                // which app is in front right now?
                val events = usm.queryEvents(lastPoll, now)
                val e = UsageEvents.Event()
                while (events.hasNextEvent()) {
                    events.getNextEvent(e)
                    when (e.eventType) {
                        Segments.MOVE_TO_FOREGROUND -> current = e.packageName
                        Segments.MOVE_TO_BACKGROUND -> if (e.packageName == current) current = null
                        Segments.SCREEN_NON_INTERACTIVE, Segments.DEVICE_SHUTDOWN -> current = null
                    }
                }
                lastPoll = now

                val token = TrackingControl.prefs(this).getString("token", null) ?: break

                // live status for the dashboard
                if (now >= heartbeatPausedUntil) {
                    val pkg = current
                    val active = power.isInteractive && pkg != null && pkg !in skip
                    val (label, category) =
                        if (pkg != null && pkg !in skip) Collector.describe(this, pkg) else "Phone" to "Neutral"
                    val segmentStart = TrackingControl.prefs(this).getLong("cursor", now)

                    try {
                        Api.heartbeat(token, if (active) "ACTIVE" else "IDLE", label, category, segmentStart)
                        heartbeatFailures = 0
                    } catch (ignored: AuthRejected) {
                        TrackingControl.prefs(this).edit().remove("token").apply()
                        break
                    } catch (ignored: Exception) {
                        heartbeatFailures++
                        if (heartbeatFailures >= 3) heartbeatPausedUntil = now + 30_000
                    }
                }

                // upload finished usage about once a minute
                if (now - lastCollect >= COLLECT_EVERY_MS) {
                    lastCollect = now
                    Collector.collect(this)
                }
            } catch (ignored: SecurityException) {
                break
            } catch (ignored: IOException) {
                // try again on the next round
            } catch (ignored: RuntimeException) {
                // never let one bad round kill the tracker
            }

            try {
                Thread.sleep(POLL_MS)
            } catch (ignored: InterruptedException) {
                break
            }
        }

        if (running) { // stopped on its own (permission removed or unpaired)
            stopSelf()
        }
    }

    companion object {
        private const val CHANNEL = "tracking"
        private const val NOTIFICATION_ID = 1
        private const val POLL_MS = 3_000L
        private const val COLLECT_EVERY_MS = 60_000L
        private const val SEED_LOOKBACK_MS = 2 * 60 * 60_000L
    }
}
