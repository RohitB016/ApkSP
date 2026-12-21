package com.studypartner.mobile

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var status: TextView
    private lateinit var action: Button
    private lateinit var progress: ProgressBar
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val prefs by lazy { TrackingControl.prefs(this) }
    private val frontendHost by lazy { Uri.parse(BuildConfig.FRONTEND_URL).host }
    private val backendHost by lazy { Uri.parse(BuildConfig.BACKEND_URL).host }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        status = TextView(this).apply { textSize = 13f; setTextColor(Color.parseColor("#0F172A")) }
        action = Button(this)
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#F1F5F9"))
            setPadding(dp(12), dp(4), dp(8), dp(4))
            addView(status, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(action)
        }

        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            visibility = View.GONE
        }

        web = WebView(this)
        configureWebView()

        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(bar)
            addView(progress, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(3)))
            addView(web, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(BuildConfig.FRONTEND_URL)

        wakeServer()

        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf("android.permission.POST_NOTIFICATIONS"), 1)
        }
    }

    private fun configureWebView() {
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true // the site keeps your login in localStorage
        web.settings.userAgentString = web.settings.userAgentString + " StudyPartnerAndroid/1.0"

        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val host = request.url.host
                if (host == null || host == frontendHost || host == backendHost) return false
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url)) // other sites open in the browser
                } catch (ignored: Exception) {
                }
                return true
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    view.loadDataWithBaseURL(
                        BuildConfig.FRONTEND_URL,
                        "<html><body style='font-family:sans-serif;padding:32px;text-align:center'>" +
                            "<h2>Cannot reach StudyPartner</h2>" +
                            "<p>Check your internet connection. A free server can also need up to a minute to wake up.</p>" +
                            "<p><a href='${BuildConfig.FRONTEND_URL}' style='font-size:18px'>Try again</a></p>" +
                            "</body></html>",
                        "text/html", "utf-8", null
                    )
                }
            }
        }

        // Without these the site's confirm()/prompt() dialogs and file pickers silently do nothing
        // (so you could not delete a note or add an image).
        web.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            }

            override fun onJsAlert(view: WebView, url: String, message: String, result: JsResult): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }

            override fun onJsConfirm(view: WebView, url: String, message: String, result: JsResult): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result.confirm() }
                    .setNegativeButton("Cancel") { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView, url: String, message: String, defaultValue: String?, result: JsPromptResult
            ): Boolean {
                val input = EditText(this@MainActivity).apply { setText(defaultValue ?: "") }
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setView(input)
                    .setPositiveButton("OK") { _, _ -> result.confirm(input.text.toString()) }
                    .setNegativeButton("Cancel") { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }

            override fun onShowFileChooser(
                view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    startActivityForResult(params.createIntent(), REQUEST_FILE)
                    true
                } catch (ex: Exception) {
                    fileCallback = null
                    callback.onReceiveValue(null)
                    false
                }
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_FILE) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        } else {
            @Suppress("DEPRECATION")
            super.onActivityResult(requestCode, resultCode, data)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        refresh()
    }

    override fun onPause() {
        web.onPause()
        super.onPause()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack()
        else @Suppress("DEPRECATION") super.onBackPressed()
    }

    /** A free server sleeps when idle: poke it now so the site is ready by the time you log in. */
    private fun wakeServer() {
        Thread {
            try {
                val c = URL(BuildConfig.BACKEND_URL.trimEnd('/') + "/api/ai/status").openConnection() as HttpURLConnection
                c.connectTimeout = 10_000
                c.readTimeout = 90_000
                c.responseCode
                c.disconnect()
            } catch (ignored: Exception) {
            }
        }.start()
    }

    // ---- setup bar -------------------------------------------------------------------------

    private fun refresh() {
        val access = Usage.hasAccess(this)
        val paired = TrackingControl.isPaired(this)
        val enabled = TrackingControl.isEnabled(this)

        when {
            !access -> show("Step 1 of 2: allow Usage Access so StudyPartner can see which apps you use", "Allow") {
                openUsageSettings()
            }
            !paired -> show("Step 2 of 2: pair this phone with your account", "Pair") { pairDialog() }
            !enabled -> show("Tracking is paused", "Resume") {
                prefs.edit().putBoolean("enabled", true).apply()
                refresh()
            }
            else -> {
                show("Tracking is on \u00B7 live", "Options") { optionsDialog() }
                TrackingControl.start(this)
            }
        }
    }

    private fun show(text: String, button: String, onClick: () -> Unit) {
        status.text = text
        action.text = button
        action.setOnClickListener { onClick() }
    }

    private fun openUsageSettings() {
        startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) // pick StudyPartner and switch it on
    }

    private fun optionsDialog() {
        val items = arrayOf(
            "Pause tracking",
            "Pair again (new code)",
            "Keep tracking alive (battery settings)",
            "Usage Access settings",
            "Unpair this phone"
        )
        AlertDialog.Builder(this)
            .setTitle("Tracking")
            .setItems(items) { _, which ->
                when (which) {
                    0 -> {
                        prefs.edit().putBoolean("enabled", false).apply()
                        TrackingControl.stop(this)
                        refresh()
                    }
                    1 -> pairDialog()
                    2 -> startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                    3 -> openUsageSettings()
                    4 -> {
                        prefs.edit().remove("token").remove("cursor").remove("open").apply()
                        TrackingControl.stop(this)
                        refresh()
                    }
                }
            }
            .show()
    }

    private fun pairDialog() {
        val input = EditText(this).apply { hint = "Pairing code" }
        AlertDialog.Builder(this)
            .setTitle("Pair this phone")
            .setMessage("On the website open Devices > Generate pairing code (name it e.g. My Phone), then type the code here.")
            .setView(input)
            .setPositiveButton("Pair") { _, _ -> pair(input.text.toString().trim()) }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun pair(code: String) {
        if (code.isEmpty()) return
        Toast.makeText(this, "Pairing... the server can take a minute to wake up", Toast.LENGTH_LONG).show()
        Thread {
            val message = try {
                val token = Api.pair(code)
                prefs.edit()
                    .putString("token", token)
                    .putLong("cursor", System.currentTimeMillis())
                    .putBoolean("enabled", true)
                    .remove("open")
                    .apply()
                "Paired. Tracking is on."
            } catch (ignored: BadRecord) {
                "Wrong or expired code. Generate a new one."
            } catch (ignored: AuthRejected) {
                "Wrong or expired code. Generate a new one."
            } catch (ex: Exception) {
                "Pairing failed: ${ex.message ?: "no connection"}"
            }
            runOnUiThread {
                Toast.makeText(this, message, Toast.LENGTH_LONG).show()
                refresh()
            }
        }.start()
    }

    companion object {
        private const val REQUEST_FILE = 41
    }
}
