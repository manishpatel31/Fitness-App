package com.halfstep.app

import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.UserManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowInsetsControllerCompat
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Locale

/**
 * The kitchen alarm. It is set only by the "Good night" tap, rings at the planned hour or after enough hours in bed, whichever
 * comes later, and stops when the chosen packet in the kitchen is scanned. Kept in storage that can be read before the phone is
 * unlocked, so it also rings after a restart in the night.
 *   plan: { on, up: "09:00", min: 450, code: "8901…", what: "the dal packet" }     now: { at, snoozed, test }     log: [{ due, rang, off, how }]
 */
object Wake {
    const val CHANNEL = "wake"; const val NOTE = 77
    /** Rings this long, rests, and comes back, three times in all. */
    const val RING = 15 * 60_000L; const val REST = 5 * 60_000L; const val ROUNDS = 3; const val SUM_AFTER = 10 * 60_000L; const val SUM_TEST = 20_000L
    fun prefs(c: Context) = c.createDeviceProtectedStorageContext().getSharedPreferences("wake", Context.MODE_PRIVATE)
    private fun obj(c: Context, k: String) = try { JSONObject(prefs(c).getString(k, "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
    fun plan(c: Context) = obj(c, "plan")
    fun now(c: Context) = obj(c, "now")
    fun log(c: Context): JSONArray = try { JSONArray(prefs(c).getString("log", "[]")) } catch (e: Exception) { JSONArray() }
    private fun alarms(c: Context) = c.getSystemService(AlarmManager::class.java)
    private fun pending(c: Context) = PendingIntent.getBroadcast(c, 71, Intent(c, WakeReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    fun clock(ms: Long): String = SimpleDateFormat("h:mm a", Locale.ENGLISH).format(java.util.Date(ms)).lowercase(Locale.ENGLISH)

    fun save(c: Context, json: String) { val p = try { JSONObject(json) } catch (e: Exception) { return }; prefs(c).edit().putString("plan", p.toString()).commit(); if (!p.optBoolean("on") && !rings(c)) off(c) }   // switching it off in bed does not stop a ringing alarm
    /** Ringing, resting or snoozing. Old news does not count: if the phone killed the app in the middle, the next Good night must work. */
    fun rings(c: Context): Boolean { val n = now(c); return n.optLong("rang") > 0 && System.currentTimeMillis() - n.optLong("at") < (RING + REST) * ROUNDS + 5 * 60_000L }

    /** The next planned hour, and never before `min` minutes in bed. */
    fun next(up: String, min: Int, from: ZonedDateTime): ZonedDateTime? {
        val t = try { LocalTime.parse(up) } catch (e: Exception) { return null }
        var at = from.with(t).withSecond(0).withNano(0); if (!at.isAfter(from)) at = from.toLocalDate().plusDays(1).atTime(t).atZone(from.zone)
        val least = from.plusMinutes(min.toLong()).withSecond(0).withNano(0); return if (at.isBefore(least)) least else at
    }

    /** "Good night": sets the alarm and returns when it will ring. Null when it is switched off or not allowed. */
    fun night(c: Context): Long? { val p = plan(c); if (!p.optBoolean("on") || rings(c)) return null; val at = next(p.optString("up"), p.optInt("min", 450), ZonedDateTime.now(ZoneId.systemDefault())) ?: return null; val ms = at.toInstant().toEpochMilli(); return if (set(c, JSONObject().put("at", ms).put("due", ms))) ms else null }
    /** The try-out keeps tonight's alarm in "then" and sets it again afterwards. */
    fun test(c: Context): Boolean { if (rings(c)) return false; val n = now(c); val ms = System.currentTimeMillis() + 15_000; return set(c, JSONObject().put("at", ms).put("due", ms).put("test", true).put("then", n.optLong("then", if (n.optBoolean("test")) 0L else n.optLong("at")))) }

    private fun set(c: Context, n: JSONObject): Boolean {
        if (Build.VERSION.SDK_INT >= 31 && !alarms(c).canScheduleExactAlarms()) return false
        prefs(c).edit().putString("now", n.toString()).commit(); channel(c)
        val show = PendingIntent.getActivity(c, 72, Intent(c, WebActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)
        alarms(c).setAlarmClock(AlarmManager.AlarmClockInfo(n.optLong("at"), show), pending(c)); return true
    }
    fun off(c: Context) { alarms(c).cancel(pending(c)); prefs(c).edit().remove("now").commit(); c.stopService(Intent(c, WakeService::class.java)) }

    /** After a restart or a new time. An alarm that was ringing rings again, and one that rings right now is left alone. */
    fun again(c: Context) { val n = now(c); val at = n.optLong("at"); if (at == 0L || WakeService.live != null) return; val t = System.currentTimeMillis(); if (at > t) set(c, n) else if (rings(c) || t - at < 30 * 60_000L) ring(c) else { note(c, n, "off", 0); end(c, n) } }

    fun ring(c: Context) {
        val n = now(c); if (n.optLong("at") == 0L) return; if (n.optLong("rang") == 0L) prefs(c).edit().putString("now", n.put("rang", System.currentTimeMillis()).toString()).commit()
        channel(c)
        try { c.startForegroundService(Intent(c, WakeService::class.java)) } catch (e: Exception) { if (System.currentTimeMillis() - n.optLong("due") < 30 * 60_000L) set(c, n.put("at", System.currentTimeMillis() + 60_000L)) }   // refused for once: again in a minute
    }
    /** Five minutes more, one time only. */
    fun snooze(c: Context) { val n = now(c); c.stopService(Intent(c, WakeService::class.java)); set(c, n.put("snoozed", true).put("at", System.currentTimeMillis() + 5 * 60_000L)) }
    fun stop(c: Context, how: String) { val n = now(c); note(c, n, how, System.currentTimeMillis()); end(c, n) }
    private fun end(c: Context, n: JSONObject) { off(c); val then = n.optLong("then"); if (then > System.currentTimeMillis()) set(c, JSONObject().put("at", then).put("due", then)) }
    private fun note(c: Context, n: JSONObject, how: String, t: Long) {
        if (n.optBoolean("test")) return; val a = log(c); val out = JSONArray(); val from = maxOf(0, a.length() - 29); for (i in from until a.length()) out.put(a.get(i))
        out.put(JSONObject().put("due", n.optLong("due")).put("rang", n.optLong("rang")).put("off", t).put("how", how).put("snoozed", n.optBoolean("snoozed"))); prefs(c).edit().putString("log", out.toString()).commit()
    }

    fun state(c: Context): JSONObject = JSONObject().put("plan", plan(c)).put("at", now(c).optLong("at")).put("log", log(c))
        .put("exact", Build.VERSION.SDK_INT < 31 || alarms(c).canScheduleExactAlarms()).put("full", Build.VERSION.SDK_INT < 34 || notes(c).canUseFullScreenIntent())
        .put("notify", notes(c).areNotificationsEnabled()).put("volume", c.getSystemService(AudioManager::class.java).getStreamVolume(AudioManager.STREAM_ALARM))

    fun notes(c: Context): NotificationManager = c.getSystemService(NotificationManager::class.java)
    private fun channel(c: Context) = notes(c).createNotificationChannel(NotificationChannel(CHANNEL, "Kitchen alarm", NotificationManager.IMPORTANCE_HIGH).apply { description = "The morning alarm you set with Good night"; setSound(null, null); lockscreenVisibility = Notification.VISIBILITY_PUBLIC })
}

class WakeReceiver : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { Wake.ring(c) } }
/** Also before the first unlock after a restart. */
class WakeBoot : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { Wake.again(c) } }

/** Makes the sound. It starts soft, grows for a minute, and uses the alarm loudness of the phone, also when the phone is on silent. */
class WakeService : Service() {
    companion object { var live: WakeService? = null }
    private val h = Handler(Looper.getMainLooper()); private var player: MediaPlayer? = null; private var tone: ToneGenerator? = null; private var lock: PowerManager.WakeLock? = null
    private var round = 0; private var began = 0L; private var loudWas = -1; var on = false; private set
    private val am by lazy { getSystemService(AudioManager::class.java) }
    private val buzz by lazy { if (Build.VERSION.SDK_INT >= 31) getSystemService(VibratorManager::class.java).defaultVibrator else @Suppress("DEPRECATION") getSystemService(Vibrator::class.java) }
    override fun onBind(i: Intent?) = null

    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        val open = PendingIntent.getActivity(this, 73, Intent(this, WakeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = Notification.Builder(this, Wake.CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.bar)).setContentTitle("Good morning").setContentText("The alarm stops in the kitchen. Tap here.")
            .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setContentIntent(open).setFullScreenIntent(open, true).build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(Wake.NOTE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED) else startForeground(Wake.NOTE, n)
        if (live == null) { live = this; lock = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "halfstep:wake").apply { acquire((Wake.RING + Wake.REST) * Wake.ROUNDS) }; loud() }
        return START_STICKY
    }

    private fun loud() {
        on = true; round++; began = System.currentTimeMillis(); val max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM); val now = am.getStreamVolume(AudioManager.STREAM_ALARM)
        if (now < max * .6) try { if (loudWas < 0) loudWas = now; am.setStreamVolume(AudioManager.STREAM_ALARM, Math.ceil(max * .6).toInt(), 0) } catch (e: Exception) { }
        val a = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
        val uri = try { RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) } catch (e: Exception) { null }
        player = try { MediaPlayer().apply { setAudioAttributes(a); setDataSource(this@WakeService, uri!!); isLooping = true; setVolume(.12f, .12f); prepare(); start() } } catch (e: Exception) { null }   // no sound of its own can be opened: the phone's built-in tone
        if (player == null) tone = try { ToneGenerator(AudioManager.STREAM_ALARM, 90) } catch (e: Exception) { null }
        val pattern = longArrayOf(0, 500, 400, 500, 1400); @Suppress("DEPRECATION") try { buzz.vibrate(VibrationEffect.createWaveform(pattern, 0), a) } catch (e: Exception) { }
        h.post(grow)
    }
    /** Every second: a little louder, and quiet while a call is on. */
    private val grow = object : Runnable { override fun run() {
        if (!on) return; val t = System.currentTimeMillis() - began; val call = am.mode != AudioManager.MODE_NORMAL; val v = if (call) 0f else (.12f + .88f * (t / 60_000f)).coerceAtMost(1f)
        try { player?.setVolume(v, v) } catch (e: Exception) { }; if (!call && t / 1000 % 2 == 0L) tone?.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 700)
        if (t > Wake.RING) { hush(); if (round >= Wake.ROUNDS) Wake.stop(this@WakeService, "slept") else h.postDelayed({ loud() }, Wake.REST) } else h.postDelayed(this, 1000)
    } }
    private fun hush() { on = false; h.removeCallbacks(grow); try { player?.release() } catch (e: Exception) { }; player = null; tone?.release(); tone = null; buzz.cancel() }
    override fun onDestroy() { hush(); h.removeCallbacksAndMessages(null); if (loudWas >= 0) try { am.setStreamVolume(AudioManager.STREAM_ALARM, loudWas, 0) } catch (e: Exception) { }; try { lock?.release() } catch (e: Exception) { }; live = null; super.onDestroy() }
}

/** The screen over the lock screen. Three ways out: the packet, five minutes more (once), and after ten minutes three small sums. */
class WakeActivity : ComponentActivity() {
    private val h = Handler(Looper.getMainLooper()); private lateinit var time: TextView; private lateinit var say: TextView; private lateinit var box: LinearLayout; private lateinit var scan: Button; private lateinit var more: Button; private lateinit var sums: LinearLayout
    private var left = 3; private var want = 0; private var easy = false; private var over = false; private var away = false; private var ask = ""
    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    override fun onCreate(b: Bundle?) {
        super.onCreate(b); if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) } else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); @Suppress("DEPRECATION") run { window.statusBarColor = Color.parseColor("#1B2A5B"); window.navigationBarColor = Color.parseColor("#F59B5B") }
        WindowInsetsControllerCompat(window, window.decorView).apply { isAppearanceLightStatusBars = false; isAppearanceLightNavigationBars = true }
        val w = Wake.now(this); if (w.optLong("at") == 0L) { finish(); return }
        val what = Wake.plan(this).optString("what").ifEmpty { "the packet" }; val code = Wake.plan(this).optString("code")
        fun text(s: String, sp: Float, bold: Boolean = false) = TextView(this).apply { text = s; gravity = Gravity.CENTER; setTextColor(Color.WHITE); setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); if (bold) paint.isFakeBoldText = true }
        fun button(s: String, fill: String, ink: String, f: () -> Unit) = Button(this).apply { text = s; isAllCaps = false; setTextColor(Color.parseColor(ink)); setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f); stateListAnimator = null; background = GradientDrawable().apply { cornerRadius = dp(30).toFloat(); setColor(Color.parseColor(fill)) }; setOnClickListener { f() } }
        time = text("", 72f, true); ask = "The alarm stops in the kitchen. Scan $what."; say = text(ask, 19f); scan = button("Scan $what", "#FFD34E", "#3A2700") { look(code) }; more = button("5 more minutes, once", "#731B2A5B", "#FFFFFF") { Wake.snooze(this); finish() }
        val sumText = text("", 30f, true); val inp = EditText(this).apply { inputType = InputType.TYPE_CLASS_NUMBER; gravity = Gravity.CENTER; setTextColor(Color.WHITE); setTextSize(TypedValue.COMPLEX_UNIT_SP, 30f); imeOptions = EditorInfo.IME_ACTION_DONE }
        fun sum() { val x = (12..48).random(); val y = (13..49).random(); want = x + y; sumText.text = "$x + $y ="; inp.setText(""); inp.hint = if (left == 3) "three sums" else "$left more" }
        val ok = button("Next", "#FFD34E", "#3A2700") { if (inp.text.toString().toIntOrNull() == want) { if (--left == 0) up("sum") else sum() } else { inp.setText(""); inp.hint = "not quite" } }
        sums = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; visibility = View.GONE; addView(text("Or wake the head up first:", 16f)); addView(sumText); addView(inp); addView(ok, LinearLayout.LayoutParams(MATCH_PARENT, dp(58))) }; sum()
        if (code.isEmpty()) scan.visibility = View.GONE; if (w.optBoolean("snoozed")) more.visibility = View.GONE
        easy = code.isEmpty() || !getSystemService(UserManager::class.java).isUserUnlocked
        box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(28), dp(40), dp(28), dp(40)); addView(text("Good morning", 24f)); addView(time); addView(say); val gap = { LinearLayout.LayoutParams(MATCH_PARENT, dp(62)).apply { topMargin = dp(18) } }; addView(scan, gap()); addView(more, gap()); addView(sums, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(24) }) }
        setContentView(ScrollView(this).apply { isFillViewport = true; fitsSystemWindows = true; background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(Color.parseColor("#1B2A5B"), Color.parseColor("#7A5CA8"), Color.parseColor("#F59B5B"))); addView(box) })
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() { if (over) finish() } }); tick.run()
    }
    private val tick = object : Runnable { override fun run() {
        time.text = SimpleDateFormat("h:mm", Locale.ENGLISH).format(java.util.Date()); val w = Wake.now(this@WakeActivity)
        if (!over) { if (w.optLong("at") == 0L) { finish(); return }; if (sums.visibility != View.VISIBLE && (easy || System.currentTimeMillis() - w.optLong("rang") > (if (w.optBoolean("test")) Wake.SUM_TEST else Wake.SUM_AFTER))) sums.visibility = View.VISIBLE }; h.postDelayed(this, 1000)
    } }
    override fun onPause() { away = true; super.onPause() }
    override fun onDestroy() { h.removeCallbacksAndMessages(null); super.onDestroy() }

    /** Google's scanner opens only on an unlocked phone. If it cannot open, the sums appear at once, so the alarm can always be stopped. */
    private fun look(code: String) {
        val k = getSystemService(KeyguardManager::class.java); if (k.isKeyguardLocked) { k.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() { override fun onDismissSucceeded() { camera(code) }; override fun onDismissError() { camera(code) } }); return }; camera(code)
    }
    private fun camera(code: String) {
        if (sums.visibility != View.VISIBLE) say.text = "Opening the scanner…"; away = false
        fun fail() { easy = true; say.text = "The scanner does not open right now. Three small sums do it too." }
        h.postDelayed({ if (!away && !over) fail() }, 8000)   // it may also never answer, for example while the phone updates its Google services
        try { GmsBarcodeScanning.getClient(this, GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A).enableAutoZoom().build()).startScan()
            .addOnSuccessListener { if (same(it.rawValue ?: "", code)) up("scan") else say.text = "That was another packet. Look for ${Wake.plan(this).optString("what")}." }.addOnCanceledListener { say.text = ask }.addOnFailureListener { fail() } } catch (e: Exception) { fail() }
    }
    /** The same packet is read as 12 or as 13 digits, depending on the phone. */
    private fun same(a: String, b: String) = a.trimStart('0') == b.trimStart('0') && a.isNotEmpty()

    private fun up(how: String) {
        over = true; Wake.stop(this, how); say.text = "You are up. Drink one glass of water, then open the window."; scan.visibility = View.GONE; more.visibility = View.GONE; sums.visibility = View.GONE
        box.addView(Button(this).apply { text = "Open Halfstep"; isAllCaps = false; setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f); setTextColor(Color.parseColor("#3A2700")); stateListAnimator = null; background = GradientDrawable().apply { cornerRadius = dp(30).toFloat(); setColor(Color.parseColor("#FFD34E")) }; setOnClickListener { startActivity(Intent(context, WebActivity::class.java).putExtra("open", "today").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish() } }, LinearLayout.LayoutParams(MATCH_PARENT, dp(62)).apply { topMargin = dp(26) })
        h.postDelayed({ finish() }, 120_000)
    }
}
