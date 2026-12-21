package com.studypartner.mobile

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

class AuthRejected : Exception()
class BadRecord : Exception()

object Api {
    private fun iso(ms: Long): String =
        DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(
            Instant.ofEpochMilli(ms / 1000 * 1000).atOffset(ZoneOffset.UTC)
        )

    private fun post(
        path: String,
        body: JSONObject,
        token: String?,
        connectMs: Int = 30_000,
        readMs: Int = 90_000 // a sleeping free Render server needs about a minute to wake
    ): String {
        val c = URL(BuildConfig.BACKEND_URL.trimEnd('/') + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"
            c.connectTimeout = connectMs
            c.readTimeout = readMs
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json")
            if (token != null) c.setRequestProperty("Authorization", "Device $token")
            c.outputStream.use { it.write(body.toString().toByteArray()) }
            val code = c.responseCode
            if (code == 401 || code == 403) throw AuthRejected()
            if (code in 400..499) throw BadRecord()
            if (code >= 500) throw IOException("server error $code")
            return c.inputStream.bufferedReader().readText()
        } finally {
            c.disconnect()
        }
    }

    /** Exchanges the code from the website (Devices > Generate pairing code) for a device token. */
    fun pair(code: String): String =
        JSONObject(post("/api/activity-devices/pair", JSONObject().put("pairingCode", code), null))
            .getString("deviceToken")

    /** Saves one finished stretch of app usage. */
    fun upload(token: String, app: String, category: String, startMs: Long, endMs: Long) {
        val body = JSONObject()
            .put("sourceRecordId", startMs) // the server skips a record it already has for this device
            .put("appName", app.take(150))
            .put("windowTitle", app.take(1000)) // Android has no window titles; the app name is the best we have
            .put("processId", 1)
            .put("startedAt", iso(startMs))
            .put("endedAt", iso(endMs))
            .put("durationSeconds", (endMs - startMs) / 1000)
            .put("category", category)
        post("/api/activity-logs/device", body, token)
    }

    /** Tells the dashboard what the phone is doing right now (live card). */
    fun heartbeat(token: String, state: String, app: String, category: String, segmentStartMs: Long) {
        val body = JSONObject()
            .put("state", state)
            .put("appName", app.take(150))
            .put("windowTitle", app.take(1000))
            .put("processId", 1)
            .put("category", category)
            .put("segmentStartedAt", iso(segmentStartMs))
        post("/api/live/heartbeat", body, token, connectMs = 4_000, readMs = 6_000)
    }
}
