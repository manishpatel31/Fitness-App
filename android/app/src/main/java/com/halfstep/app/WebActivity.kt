package com.halfstep.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.lifecycleScope
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.Locale

/**
 * All of Halfstep in one screen: the live website, full screen, with the phone features a browser page cannot reach.
 * The page and this class talk through assets/halfstep-shim.js. The website keeps its own offline copy, so new
 * versions of Halfstep arrive by themselves. A new APK is only needed when something in this folder changes.
 */
class WebActivity : ComponentActivity() {
    companion object {
        const val ORIGIN = "https://manishpatel31.github.io"
        const val HOME = "$ORIGIN/Fitness-App/"
        /** The Firebase project's public "Web client" id. Google makes the sign-in token for it. */
        const val WEB_CLIENT = "439389730325-vn0oee3q8d0rnaipi9u1493nnbvcuksm.apps.googleusercontent.com"
    }

    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var steps: Steps
    private var offline: View? = null
    private var page: JavaScriptReplyProxy? = null
    private var opening: String? = null
    private var files: ValueCallback<Array<Uri>>? = null
    private var saving: ByteArray? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var toSay: Triple<String, String, Float>? = null
    private var healthReply: ((Boolean) -> Unit)? = null
    private var noteReply: (() -> Unit)? = null
    private val prefs by lazy { getSharedPreferences("halfstep", MODE_PRIVATE) }

    private val askHealth = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { ok -> healthReply?.invoke(ok.containsAll(steps.permission)); healthReply = null }
    private val askNote = registerForActivityResult(ActivityResultContracts.RequestPermission()) { noteReply?.invoke(); noteReply = null }
    private val pick = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r -> files?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); files = null }
    private val saveAs = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val to = r.data?.data; val b = saving; saving = null
        if (to != null && b != null) toast(try { contentResolver.openOutputStream(to)!!.use { it.write(b) }; "Saved" } catch (e: Exception) { "Could not save the file" })
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        steps = Steps(this); Reminders.channel(this); opening = intent.getStringExtra("open")
        root = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.bg)) }
        setContentView(root)
        build()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (offline != null) { moveTaskToBack(true); return }
                web.evaluateJavascript("!!(window.Halfstep && Halfstep.back && Halfstep.back())") { if (it != "true") moveTaskToBack(true) }
            }
        })
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun build() {
        web = WebView(this).apply { setBackgroundColor(getColor(R.color.bg)) }
        root.addView(web, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        web.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false; allowContentAccess = false; textZoom = (100 * resources.configuration.fontScale).toInt().coerceIn(85, 130)
            userAgentString = "$userAgentString HalfstepApp/${version()}"
        }
        val shim = assets.open("halfstep-shim.js").bufferedReader().use { it.readText() }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addWebMessageListener(web, "HalfstepNative", setOf(ORIGIN)) { _, m, _, top, reply -> if (top && here()) try { hear(JSONObject(m.data ?: "{}"), reply) } catch (e: Exception) { } }
            WebViewCompat.addDocumentStartJavaScript(web, shim, setOf(ORIGIN))
        } else toast("Please update Android System WebView in the Play Store")
        web.webViewClient = Client(); web.webChromeClient = Chrome()
        web.loadUrl(HOME)
    }

    private fun here() = web.url?.startsWith(HOME) == true
    private fun version() = packageManager.getPackageInfo(packageName, 0).versionName ?: ""
    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i); setIntent(i); val id = i.getStringExtra("open") ?: return
        val p = page; if (p != null && here()) p.postMessage(JSONObject().put("type", "open").put("v", id).toString()) else opening = id
    }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }
    override fun onDestroy() { tts?.shutdown(); root.removeAllViews(); web.destroy(); super.onDestroy() }

    // ---------- the page asks, the phone answers ----------
    private fun hear(m: JSONObject, reply: JavaScriptReplyProxy) {
        val id = m.optString("id")
        fun back(o: JSONObject = JSONObject()) { if (id.isNotEmpty()) runOnUiThread { try { reply.postMessage(o.put("id", id).toString()) } catch (e: Exception) { } } }
        when (m.optString("type")) {
            "hello" -> { page = reply; back(JSONObject().put("version", version()).put("open", opening ?: "")); opening = null }
            "steps" -> lifecycleScope.launch { back(try { val s = steps.state(); JSONObject().put("state", s).also { if (s == "on") it.put("records", steps.read(m.optInt("days", 7))) } } catch (e: Exception) { JSONObject().put("error", e.javaClass.simpleName) }) }
            "connect" -> connect(::back)
            "health" -> start(steps.settings())
            "store" -> start(steps.store())
            "reminders" -> Reminders.save(this, m.optString("json"))
            "notify" -> notifications { back(JSONObject().put("value", it)) }
            "notifySettings" -> start(listOf(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)))
            "signIn" -> lifecycleScope.launch { back(signIn()) }
            "signOut" -> lifecycleScope.launch { try { CredentialManager.create(this@WebActivity).clearCredentialState(ClearCredentialStateRequest()) } catch (e: Exception) { } }
            "open" -> browser(Uri.parse(m.optString("url")))
            "copy" -> getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Halfstep", m.optString("text")))
            "save" -> save(m.optString("name", "halfstep"), m.optString("mime"), Base64.decode(m.optString("data"), Base64.DEFAULT))
            "say" -> say(m.optString("text"), m.optString("lang"), m.optDouble("rate", 1.0).toFloat())
            "hush" -> { toSay = null; tts?.stop() }
            "awake" -> web.keepScreenOn = m.optBoolean("on")
            "bar" -> try { val c = Color.parseColor(m.optString("color")); @Suppress("DEPRECATION") window.statusBarColor = c; @Suppress("DEPRECATION") window.navigationBarColor = c } catch (e: Exception) { }
        }
    }

    private fun start(tries: List<Intent>) { for (i in tries) try { startActivity(i); return } catch (e: Exception) { }; toast("This phone could not open that screen") }
    private fun browser(u: Uri) { if (u.scheme in listOf("https", "http", "tel", "mailto")) start(listOf(Intent(if (u.scheme == "tel") Intent.ACTION_DIAL else Intent.ACTION_VIEW, u))) }

    private fun connect(back: (JSONObject) -> Unit) = lifecycleScope.launch {
        try {
            val s = steps.state(); if (s != "ask") { back(JSONObject().put("state", s)); return@launch }
            val began = System.currentTimeMillis()
            // after two refusals Android closes the question at once, so a very quick "no" means it was never shown
            healthReply = { ok -> back(JSONObject().put("state", if (ok) "on" else "ask").put("blocked", !ok && System.currentTimeMillis() - began < 700)) }
            askHealth.launch(steps.permission)
        } catch (e: Exception) { healthReply = null; back(JSONObject().put("state", "").put("blocked", true)) }
    }

    private fun notifications(done: (String) -> Unit) {
        val nm = getSystemService(android.app.NotificationManager::class.java); val answer = { done(if (nm.areNotificationsEnabled()) "granted" else "denied") }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) { noteReply = answer; askNote.launch(Manifest.permission.POST_NOTIFICATIONS) } else answer()
    }

    private suspend fun signIn(): JSONObject {
        fun no(s: String) = JSONObject().put("error", s)
        return try {
            val r = CredentialManager.create(this).getCredential(this, GetCredentialRequest.Builder().addCredentialOption(GetSignInWithGoogleOption.Builder(WEB_CLIENT).build()).build())
            val c = r.credential
            if (c is CustomCredential && c.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) JSONObject().put("idToken", GoogleIdTokenCredential.createFrom(c.data).idToken) else no("Google did not return an account. Please try again.")
        } catch (e: GetCredentialException) {
            val t = e.message ?: ""
            when {
                t.contains("28444") || t.contains("eveloper console") -> no("One setup step is missing: add this Android app in the Firebase console (Halfstep README, Android app).")
                e is GetCredentialCancellationException -> no("Sign-in was closed before it finished.")
                e is NoCredentialException -> no("No Google account found on this phone. Add one in Android settings, then try again.")
                else -> no("Google sign-in did not work. Check the internet and try again. ($t)")
            }
        } catch (e: Exception) { no("Google sign-in did not work. Please try again.") }
    }

    private fun save(name: String, mime: String, bytes: ByteArray) {
        if (Build.VERSION.SDK_INT < 29) { saving = bytes; saveAs.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name)); return }
        toast(try {
            val v = ContentValues().apply { put(MediaStore.Downloads.DISPLAY_NAME, name); put(MediaStore.Downloads.MIME_TYPE, mime) }
            val u = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
            contentResolver.openOutputStream(u)!!.use { it.write(bytes) }; "Saved in Downloads"
        } catch (e: Exception) { "Could not save the file" })
    }

    private fun say(text: String, lang: String, rate: Float) {
        toSay = Triple(text, lang, rate)
        if (tts == null) tts = TextToSpeech(applicationContext) { ok -> runOnUiThread { ttsReady = ok == TextToSpeech.SUCCESS; speakNow() } } else speakNow()
    }
    private fun speakNow() { val (t, l, r) = toSay ?: return; val s = tts ?: return; if (!ttsReady) return; toSay = null; if (s.setLanguage(Locale.forLanguageTag(l)) < 0) s.setLanguage(Locale.ENGLISH); s.setSpeechRate(r); s.speak(t, TextToSpeech.QUEUE_FLUSH, null, "say") }

    // ---------- the page itself ----------
    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (!r.isForMainFrame || (r.url.toString().startsWith(HOME) && r.url.path?.endsWith(".apk") != true)) return false
            browser(r.url); return true
        }
        /** Until the website has opened once with internet, its files come from the APK. After that it uses its own saved copy. */
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (r.method != "GET" || prefs.getBoolean("ready", false)) return null
            val u = r.url.toString().substringBefore('?').substringBefore('#'); if (!u.startsWith(HOME)) return null
            val f = u.removePrefix(HOME).ifEmpty { "index.html" }
            val type = when (f) { "index.html" -> "text/html"; "manifest.json" -> "application/json"; "icon-192.png", "icon-512.png" -> "image/png"; else -> return null }
            return try { WebResourceResponse(type, if (type == "image/png") null else "utf-8", assets.open("site/$f")) } catch (e: Exception) { null }
        }
        override fun onPageStarted(v: WebView, url: String?, icon: android.graphics.Bitmap?) { page = null; v.keepScreenOn = false }
        override fun onPageFinished(v: WebView, url: String?) {
            // the website has its own saved copy once its service worker holds the page
            if (!prefs.getBoolean("ready", false)) v.postDelayed({ if (!isDestroyed) web.evaluateJavascript("!!(navigator.serviceWorker && navigator.serviceWorker.controller)") { if (it == "true") prefs.edit().putBoolean("ready", true).apply() } }, 12000)
        }
        override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) showOffline() }
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { page = null; root.removeView(web); web.destroy(); build(); return true }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            files?.onReceiveValue(null); files = cb
            return try { pick.launch(Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")); true } catch (e: Exception) { files = null; false }
        }
    }

    private fun showOffline() {
        if (offline != null) return
        val pad = (32 * resources.displayMetrics.density).toInt()
        fun line(s: String, sp: Float) = TextView(this).apply { text = s; gravity = Gravity.CENTER; setTextColor(getColor(R.color.ink)); setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); setPadding(0, 0, 0, pad / 2) }
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(pad, pad, pad, pad); setBackgroundColor(getColor(R.color.bg))
            addView(line("No internet yet", 24f)); addView(line("Halfstep needs the internet once. After that it opens offline too.", 16f))
            addView(Button(context).apply { text = "Try again"; isAllCaps = false; setOnClickListener { root.removeView(offline); offline = null; web.loadUrl(HOME) } })
        }
        offline = box; root.addView(box, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }
}
