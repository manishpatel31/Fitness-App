package com.halfstep.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.media.AudioManager
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.provider.Settings
import android.speech.RecognizerIntent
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
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import androidx.core.view.WindowCompat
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
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale
import kotlin.coroutines.resume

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
        /** How much of a shared PDF goes to the page at once. A multiple of 3, so the parts of Base64 fit together. */
        const val PART = 600_000
        const val WEB_CLIENT = "439389730325-vn0oee3q8d0rnaipi9u1493nnbvcuksm.apps.googleusercontent.com"
        /** Where phone brands hide "Autostart". There is no official list; if none opens, the app's own settings page does. */
        val AUTOSTART = listOf(
            "com.miui.securitycenter" to "com.miui.permcenter.autostart.AutoStartManagementActivity",
            "com.coloros.safecenter" to "com.coloros.safecenter.startupapp.StartupAppListActivity",
            "com.coloros.safecenter" to "com.coloros.safecenter.permission.startup.StartupAppListActivity",
            "com.oppo.safe" to "com.oppo.safe.permission.startup.StartupAppListActivity",
            "com.vivo.permissionmanager" to "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
            "com.oneplus.security" to "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity")
    }

    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var steps: Steps
    private var offline: View? = null
    private var page: JavaScriptReplyProxy? = null
    private var opening: String? = null
    private var files: ValueCallback<Array<Uri>>? = null
    private var saving: ByteArray? = null
    private val reports = ArrayDeque<JSONObject>()
    private var heard: ((JSONObject) -> Unit)? = null
    private var pdf: ByteArray? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var toSay: Triple<String, String, Float>? = null
    private var healthReply: ((Set<String>) -> Unit)? = null
    private var noteReply: (() -> Unit)? = null
    private val ringer = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = quiet() }
    private val prefs by lazy { getSharedPreferences("halfstep", MODE_PRIVATE) }

    private val askHealth = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { ok -> healthReply?.invoke(ok); healthReply = null }
    private val askNote = registerForActivityResult(ActivityResultContracts.RequestPermission()) { noteReply?.invoke(); noteReply = null }
    private val pick = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r -> files?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); files = null }
    private val pickReport = registerForActivityResult(ActivityResultContracts.GetContent()) { if (it != null) read(it) }
    private val listen = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val t = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull(); heard?.invoke(if (t.isNullOrBlank()) JSONObject().put("cancel", true) else JSONObject().put("text", t)); heard = null
    }
    private val saveAs = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val to = r.data?.data; val b = saving; saving = null
        if (to != null && b != null) toast(try { contentResolver.openOutputStream(to)!!.use { it.write(b) }; "Saved" } catch (e: Exception) { "Could not save the file" })
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        steps = Steps(this); Reminders.channel(this); Reminders.schedule(this); Inbox.tell = { runOnUiThread { try { page?.postMessage(JSONObject().put("type", "inbox").toString()) } catch (e: Exception) { } } }; opening = intent.getStringExtra("open")
        root = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.bg)) }
        setContentView(root); quick()
        build(); if (b == null) shared(intent)
        ContextCompat.registerReceiver(this, ringer, IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION), ContextCompat.RECEIVER_NOT_EXPORTED)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (offline != null) { moveTaskToBack(true); return }
                web.evaluateJavascript("!!(window.Halfstep && Halfstep.back && Halfstep.back())") { if (it != "true") moveTaskToBack(true) }
            }
        })
    }

    /** Many phones with a 90 or 120 Hz screen keep an app at 60 pictures a second until it asks. Same sharpness, highest rate. */
    private fun quick() {
        try {
            @Suppress("DEPRECATION") val d = if (Build.VERSION.SDK_INT >= 30) display else windowManager.defaultDisplay
            val now = d?.mode; val best = d?.supportedModes?.filter { it.physicalWidth == now?.physicalWidth && it.physicalHeight == now.physicalHeight }?.maxByOrNull { it.refreshRate }
            if (best != null) window.attributes = window.attributes.apply { preferredDisplayModeId = best.modeId }
        } catch (e: Exception) { }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun build() {
        web = WebView(this).apply { setBackgroundColor(getColor(R.color.bg)) }
        if (Build.VERSION.SDK_INT >= 35) web.requestedFrameRate = View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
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
        super.onNewIntent(i); setIntent(i); shared(i); val id = i.getStringExtra("open") ?: return
        val p = page; if (p != null && here()) p.postMessage(JSONObject().put("type", "open").put("v", id).toString()) else opening = id
    }
    override fun onResume() { super.onResume(); Inbox.open = true; web.onResume(); quiet() }
    private fun quiet() { try { page?.postMessage(JSONObject().put("type", "quiet").put("v", Feel.quiet(this)).toString()) } catch (e: Exception) { } }
    override fun onPause() { Inbox.open = false; web.onPause(); super.onPause() }
    override fun onDestroy() { Inbox.tell = null; try { unregisterReceiver(ringer) } catch (e: Exception) { }; tts?.shutdown(); root.removeAllViews(); web.destroy(); super.onDestroy() }

    // ---------- the page asks, the phone answers ----------
    private fun hear(m: JSONObject, reply: JavaScriptReplyProxy) {
        val id = m.optString("id")
        fun back(o: JSONObject = JSONObject()) { if (id.isNotEmpty()) runOnUiThread { try { reply.postMessage(o.put("id", id).toString()) } catch (e: Exception) { } } }
        when (m.optString("type")) {
            "hello" -> { page = reply; back(JSONObject().put("version", version()).put("open", opening ?: "")); opening = null; quiet() }
            "haptic" -> Feel.play(this, m.optString("kind"))
            "steps" -> lifecycleScope.launch { back(try { val s = steps.state(); JSONObject().put("state", s).also { if (s == "on") it.put("records", steps.read(m.optInt("days", 7))) } } catch (e: Exception) { JSONObject().put("error", e.javaClass.simpleName) }) }
            "connect" -> connect(::back)
            "health" -> start(steps.settings())
            "store" -> start(steps.store())
            "reminders" -> Reminders.save(this, m.optString("json"))
            "notify" -> notifications { back(JSONObject().put("value", it)) }
            "notifySettings" -> start(listOf(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)))
            "check" -> lifecycleScope.launch { back(Reminders.check(this@WebActivity).put("widgets", Widget.count(this@WebActivity)).put("bg", try { steps.backgroundState() } catch (e: Exception) { "no" })) }
            "scan" -> scan(::back)
            "report" -> back(reports.removeFirstOrNull() ?: JSONObject())
            "inbox" -> back(JSONObject().put("list", Inbox.list(this)))
            "inboxDone" -> Inbox.done(this, m.optJSONArray("ids") ?: JSONArray())
            "listen" -> { heard = ::back; try { listen.launch(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, m.optString("lang", "en-IN")).putExtra(RecognizerIntent.EXTRA_PROMPT, m.optString("hint"))) } catch (e: Exception) { heard = null; back(JSONObject().put("error", "listen")) } }
            "wakePlan" -> { Wake.save(this, m.optString("json")); back(Wake.state(this)) }
            "wakeState" -> back(Wake.state(this))
            "wakeNight" -> back(JSONObject().put("at", Wake.night(this) ?: 0))
            // while it rings only the kitchen stops it, not a tap in bed
            "wakeOff" -> { val rings = Wake.rings(this); if (!rings) Wake.off(this); back(JSONObject().put("rings", rings)) }
            "wakeTest" -> back(JSONObject().put("ok", Wake.test(this)))
            "wakeFull" -> start(listOfNotNull(if (Build.VERSION.SDK_INT >= 34) Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName")) else null, details()))
            "pdfPart" -> { val b = pdf; val at = m.optInt("at"); if (b == null || at >= b.size) { pdf = null; back() } else back(JSONObject().put("data", Base64.encodeToString(b, at, minOf(PART, b.size - at), Base64.NO_WRAP))) }
            "readPicture" -> lifecycleScope.launch {
                val pic = withContext(Dispatchers.Default) { try { Base64.decode(m.optString("data").substringAfter(","), Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) } } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null } }
                if (pic == null) back(JSONObject().put("error", "picture")) else words(pic, 0, ::back)
            }
            "pickReport" -> try { pickReport.launch("image/*") } catch (e: Exception) { toast("This phone could not open your pictures") }
            "widget" -> Today.page(this, m.optString("json"))
            "glasses" -> back(JSONObject().put("glasses", Today.glasses(this)))
            "place" -> back(JSONObject().put("ok", Widget.place(this)))
            "background" -> { healthReply = { back(JSONObject().put("ok", it.containsAll(steps.background))) }; try { askHealth.launch(steps.background) } catch (e: Exception) { healthReply = null; back(JSONObject().put("ok", false)) } }
            "testRing" -> { Reminders.test(this); back() }
            "battery" -> start(listOf(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")), Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), details()))
            "autostart" -> start(AUTOSTART.map { Intent().setComponent(ComponentName(it.first, it.second)) } + details())
            "signIn" -> lifecycleScope.launch { back(signIn()) }
            "signOut" -> lifecycleScope.launch { try { CredentialManager.create(this@WebActivity).clearCredentialState(ClearCredentialStateRequest()) } catch (e: Exception) { } }
            "open" -> browser(Uri.parse(m.optString("url")))
            "copy" -> getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Halfstep", m.optString("text")))
            "save" -> save(m.optString("name", "halfstep"), m.optString("mime"), Base64.decode(m.optString("data"), Base64.DEFAULT))
            "say" -> say(m.optString("text"), m.optString("lang"), m.optDouble("rate", 1.0).toFloat())
            "hush" -> { toSay = null; tts?.stop() }
            "awake" -> web.keepScreenOn = m.optBoolean("on")
            "bar" -> try {
                val c = Color.parseColor(m.optString("color")); @Suppress("DEPRECATION") window.statusBarColor = c; @Suppress("DEPRECATION") window.navigationBarColor = c
                // dark icons on a light bar, white ones on a dark bar
                WindowCompat.getInsetsController(window, window.decorView).run { val light = Color.luminance(c) > 0.4f; isAppearanceLightStatusBars = light; isAppearanceLightNavigationBars = light }
            } catch (e: Exception) { }
        }
    }

    private fun details() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
    private fun start(tries: List<Intent>) { for (i in tries) try { startActivity(i); return } catch (e: Exception) { }; toast("This phone could not open that screen") }
    private fun browser(u: Uri) { if (u.scheme in listOf("https", "http", "tel", "mailto")) start(listOf(Intent(if (u.scheme == "tel") Intent.ACTION_DIAL else Intent.ACTION_VIEW, u))) }

    private fun connect(back: (JSONObject) -> Unit) = lifecycleScope.launch {
        try {
            val s = steps.state(); if (s != "ask") { back(JSONObject().put("state", s)); return@launch }
            val began = System.currentTimeMillis()
            // after two refusals Android closes the question at once, so a very quick "no" means it was never shown
            healthReply = { got -> val ok = got.containsAll(steps.permission); back(JSONObject().put("state", if (ok) "on" else "ask").put("blocked", !ok && System.currentTimeMillis() - began < 700)) }
            askHealth.launch(steps.permission)
        } catch (e: Exception) { healthReply = null; back(JSONObject().put("state", "").put("blocked", true)) }
    }

    private fun notifications(done: (String) -> Unit) {
        val nm = getSystemService(android.app.NotificationManager::class.java); val answer = { done(if (nm.areNotificationsEnabled()) "granted" else "denied") }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) { noteReply = answer; askNote.launch(Manifest.permission.POST_NOTIFICATIONS) } else answer()
    }

    /** Google's own scanner screen. The camera stays with Google Play services; the app only receives the number. */
    private fun scan(back: (JSONObject) -> Unit) {
        val o = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A).enableAutoZoom().build()
        try {
            GmsBarcodeScanning.getClient(this, o).startScan()
                .addOnSuccessListener { back(JSONObject().put("code", it.rawValue ?: "")) }
                .addOnCanceledListener { back(JSONObject().put("cancel", true)) }
                .addOnFailureListener { back(JSONObject().put("error", it.message ?: "The scanner did not open")) }
        } catch (e: Exception) { back(JSONObject().put("error", "The scanner did not open")) }
    }

    // ---------- a scale report, a lab report or a menu, shared from another app ----------
    /** Only pictures, a PDF or words that another app hands over (content://). A file path is never opened, and opening from "recent apps" does not read it again. */
    private fun shared(i: Intent) {
        val isPdf = i.type == "application/pdf"
        if (i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY == 0 && i.action == Intent.ACTION_SEND && i.type?.startsWith("text/") == true) { i.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim()?.take(3000)?.takeIf { it.isNotEmpty() }?.let { ready(JSONObject().put("text", it)) }; return }
        if (i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY == 0 && i.action == Intent.ACTION_SEND_MULTIPLE && i.type?.startsWith("image/") == true) { IntentCompat.getParcelableArrayListExtra(i, Intent.EXTRA_STREAM, Uri::class.java)?.filter { it.scheme == "content" }?.take(8)?.let { readAll(it) }; return }
        if (i.action != Intent.ACTION_SEND || !(isPdf || i.type?.startsWith("image/") == true) || i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        val u = IntentCompat.getParcelableExtra(i, Intent.EXTRA_STREAM, Uri::class.java) ?: return
        if (u.scheme == "content") { if (isPdf) readPdf(u) else read(u) }
    }

    private suspend fun nameOf(u: Uri) = withContext(Dispatchers.IO) { try { contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } } catch (e: Exception) { null } } ?: u.lastPathSegment ?: ""
    private fun ready(o: JSONObject) { reports.addLast(o); try { page?.postMessage(JSONObject().put("type", "report").toString()) } catch (e: Exception) { } }

    /** A shared PDF is handed to the page in parts (pdfPart). It stays in memory only until the page has it. */
    private fun readPdf(u: Uri) = lifecycleScope.launch {
        toast("Opening your report…"); val name = nameOf(u)
        val b = withContext(Dispatchers.IO) {
            try {
                contentResolver.openInputStream(u)?.use { s ->
                    val o = java.io.ByteArrayOutputStream(); val p = ByteArray(1 shl 16)
                    while (true) { val n = s.read(p); if (n < 0) break; o.write(p, 0, n); if (o.size() > 40_000_000) return@use null }; o.toByteArray()
                }
            } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null }
        }
        pdf = b; ready(if (b == null || b.isEmpty()) JSONObject().put("error", "pdf").put("name", name) else JSONObject().put("pdf", b.size).put("name", name))
    }

    /** The words in a picture and where they stand. turn: how far the camera held the picture, in degrees. */
    private fun words(pic: Bitmap, turn: Int, done: (JSONObject) -> Unit) {
        val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS); val side = turn % 180 != 0
        reader.process(InputImage.fromBitmap(pic, turn)).addOnSuccessListener { t ->
            val words = JSONArray(); var line = 0
            for (b in t.textBlocks) for (l in b.lines) { line++; for (e in l.elements) e.boundingBox?.let { words.put(JSONArray().put(e.text).put(it.left).put(it.top).put(it.width()).put(it.height()).put(line)) } }
            done(JSONObject().put("words", words).put("w", if (side) pic.height else pic.width).put("h", if (side) pic.width else pic.height))
        }.addOnFailureListener { done(JSONObject().put("error", "reader")) }.addOnCompleteListener { reader.close() }
    }

    /** Finds the words in the picture on the phone itself. The picture is not kept and not sent anywhere; the page only gets the words and where they stand. */
    private fun read(u: Uri) { toast("Reading your report…"); lifecycleScope.launch { ready(wordsOf(u)) } }

    /** Several pictures of one thing, such as the pages of a lab report or a long order: read one after the other, handed over together. */
    private fun readAll(l: List<Uri>) { toast(if (l.size == 1) "Reading your picture…" else "Reading ${l.size} pictures…"); lifecycleScope.launch { val a = JSONArray(); for (u in l) a.put(wordsOf(u)); ready(if (a.length() == 1) a.getJSONObject(0) else JSONObject().put("pages", a)) } }

    private suspend fun wordsOf(u: Uri): JSONObject = suspendCancellableCoroutine { wait -> lifecycleScope.launch {
        val name = nameOf(u); fun done(o: JSONObject) { if (wait.isActive) wait.resume(o.put("name", name)) }
        // a photo of paper is often stored lying down, with a note how to turn it
        val turn = withContext(Dispatchers.IO) { try { contentResolver.openInputStream(u)?.use { when (ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) { 6 -> 90; 3 -> 180; 8 -> 270; else -> 0 } } } catch (e: Exception) { null } } ?: 0
        val pic = withContext(Dispatchers.IO) {
            try {
                val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                contentResolver.openInputStream(u)?.use { BitmapFactory.decodeStream(it, null, o) }
                var n = 1; while (maxOf(o.outWidth, o.outHeight) / n > 5000) n *= 2
                contentResolver.openInputStream(u)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = n }) }
            } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null }
        } ?: return@launch done(JSONObject().put("error", "picture"))
        words(pic, turn) { o ->
            // small print in a small picture: read it once more, enlarged. The page takes what it can use better.
            val big = if (o.has("words") && maxOf(pic.width, pic.height) < 3200) try { Bitmap.createScaledBitmap(pic, pic.width * 3 / 2, pic.height * 3 / 2, true) } catch (e: Throwable) { null } else null
            if (big == null) done(o) else words(big, turn) { b -> if (b.has("words")) o.put("big", b); done(o) }
        }
    } }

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
