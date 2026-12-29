package com.halfstep.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Build
import android.view.View
import android.widget.RemoteViews
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject
import java.text.NumberFormat
import java.time.LocalDateTime
import java.util.Locale

/**
 * The numbers behind the home-screen widget. The page sends them after every change:
 *   { day, hide, target, ate, water, waterGoal, steps, stepGoal, look: { card: "#0B3B2A", … }, took: { "2026-12-29": 2 } }
 * A glass added on the widget waits in "glasses" until the page has saved it, and says so in "took".
 */
object Today {
    private fun prefs(c: Context) = c.getSharedPreferences("halfstep", Context.MODE_PRIVATE)
    private fun json(c: Context, k: String) = try { JSONObject(prefs(c).getString(k, "{}") ?: "{}") } catch (e: Exception) { JSONObject() }

    /** Like the page, a day runs from 3 am to 3 am. */
    fun day(now: LocalDateTime = LocalDateTime.now()): String = now.minusHours(3).toLocalDate().toString()

    fun page(c: Context, text: String) {
        val now = try { JSONObject(text) } catch (e: Exception) { return }
        synchronized(this) {
            prefs(c).edit().putString("today", now.toString()).putString("glasses", if (now.optBoolean("clear")) "{}" else minus(json(c, "glasses"), now.optJSONObject("took") ?: JSONObject()).toString()).commit()
        }
        Widget.draw(c)
    }

    fun minus(have: JSONObject, took: JSONObject): JSONObject {
        val out = JSONObject(); have.keys().forEach { d -> val n = have.optInt(d) - took.optInt(d); if (n > 0) out.put(d, n) }; return out
    }

    fun glass(c: Context) { synchronized(this) { val g = json(c, "glasses"); val d = day(); g.put(d, g.optInt(d) + 1); prefs(c).edit().putString("glasses", g.toString()).commit() } }
    fun glasses(c: Context) = json(c, "glasses")

    /** Steps read while the app was closed. Never lowers what the page already knows for the same day. */
    fun steps(c: Context, day: String, n: Int) { prefs(c).edit().putString("walked", JSONObject().put("day", day).put("n", n).toString()).commit() }

    fun look(c: Context): JSONObject? = json(c, "today").optJSONObject("look")

    data class View(val known: Boolean, val hide: Boolean, val target: Int, val ate: Int, val water: Int, val waterGoal: Int, val steps: Int, val stepGoal: Int)

    fun view(c: Context) = view(json(c, "today"), json(c, "glasses"), json(c, "walked"), day())
    fun view(t: JSONObject, g: JSONObject, w: JSONObject, day: String): View {
        val same = t.optString("day") == day   // a new day starts empty, with the same goals
        fun now(k: String) = if (same) t.optInt(k) else 0
        return View(t.has("day"), t.optBoolean("hide"), t.optInt("target"), now("ate"), now("water") + g.optInt(day), t.optInt("waterGoal"),
            maxOf(now("steps"), if (w.optString("day") == day) w.optInt("n") else 0), t.optInt("stepGoal"))
    }
}

class Widget : AppWidgetProvider() {
    /** Every half hour, and when it is placed. */
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        draw(c)
        val wait = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try { withTimeoutOrNull(8000) {
                val s = Steps(c); if (s.backgroundState() == "on" && s.state() == "on") { val d = Today.day(); val a = s.read(2)
                    (0 until a.length()).map { a.getJSONObject(it) }.firstOrNull { it.optString("date") == d }?.let { Today.steps(c, d, it.optInt("value")); draw(c) } }
            } } catch (e: Exception) { } finally { wait.finish() }
        }
    }

    companion object {
        private fun me(c: Context) = ComponentName(c, Widget::class.java)
        fun count(c: Context) = AppWidgetManager.getInstance(c).getAppWidgetIds(me(c)).size
        /** False when the launcher cannot place it for you; then it is added by hand. */
        fun place(c: Context): Boolean { val m = AppWidgetManager.getInstance(c); return try { m.isRequestPinAppWidgetSupported && m.requestPinAppWidget(me(c), null, null) } catch (e: Exception) { false } }

        fun draw(c: Context) { if (count(c) > 0) AppWidgetManager.getInstance(c).updateAppWidget(me(c), views(c)) }

        private fun open(c: Context, id: String, n: Int): PendingIntent = PendingIntent.getActivity(c, n, Intent(c, WebActivity::class.java).setAction("widget.$id").putExtra("open", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        /** The page sends its colours as { card, ink, soft, track, go, goInk }. Without them the built-in ones stay. */
        private fun paint(v: RemoteViews, p: JSONObject?) {
            fun col(k: String): Int? = try { p?.optString(k)?.takeIf { it.isNotEmpty() }?.let { Color.parseColor(it) } } catch (e: Exception) { null }
            col("card")?.let { v.setInt(R.id.w_card, "setColorFilter", it) }
            col("ink")?.let { x -> listOf(R.id.w_big, R.id.w_water, R.id.w_steps).forEach { v.setTextColor(it, x) } }
            col("soft")?.let { x -> listOf(R.id.w_small, R.id.w_l1, R.id.w_l2).forEach { v.setTextColor(it, x) } }
            col("go")?.let { v.setInt(R.id.w_dot, "setColorFilter", it); if (Build.VERSION.SDK_INT >= 31) v.setColorStateList(R.id.w_bar, "setProgressTintList", ColorStateList.valueOf(it)) }
            col("goInk")?.let { v.setInt(R.id.w_plus, "setColorFilter", it) }
            col("track")?.let { if (Build.VERSION.SDK_INT >= 31) v.setColorStateList(R.id.w_bar, "setProgressBackgroundTintList", ColorStateList.valueOf(it)) }
        }

        private fun views(c: Context): RemoteViews {
            val t = Today.view(c); val n = NumberFormat.getIntegerInstance(Locale("en", "IN")); val v = RemoteViews(c.packageName, R.layout.widget)
            val left = t.target - t.ate
            when {
                !t.known -> { v.setTextViewText(R.id.w_big, "Halfstep"); v.setTextViewText(R.id.w_small, "Open the app once to start") }
                t.hide || t.target <= 0 -> { v.setTextViewText(R.id.w_big, "Food"); v.setTextViewText(R.id.w_small, "Tap to log a meal") }
                left >= 0 -> { v.setTextViewText(R.id.w_big, n.format(left)); v.setTextViewText(R.id.w_small, "kcal left of ${n.format(t.target)}") }
                else -> { v.setTextViewText(R.id.w_big, n.format(t.ate)); v.setTextViewText(R.id.w_small, "kcal eaten today") }
            }
            val bar = t.known && !t.hide && t.target > 0
            v.setViewVisibility(R.id.w_bar, if (bar) View.VISIBLE else View.INVISIBLE); if (bar) v.setProgressBar(R.id.w_bar, t.target, t.ate.coerceAtMost(t.target), false)
            v.setTextViewText(R.id.w_water, if (t.waterGoal > 0) "${t.water} of ${t.waterGoal}" else "${t.water}")
            v.setTextViewText(R.id.w_steps, n.format(t.steps))
            v.setContentDescription(R.id.w_add, "Add one glass of water. ${t.water} so far")
            paint(v, Today.look(c))
            v.setOnClickPendingIntent(R.id.w_food, open(c, "food", 21)); v.setOnClickPendingIntent(R.id.w_root, open(c, "today", 22))
            v.setOnClickPendingIntent(R.id.w_add, PendingIntent.getBroadcast(c, 23, Intent(c, WaterReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            return v
        }
    }
}

/** "+" on the widget: one more glass, without opening the app. */
class WaterReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { Today.glass(c); Widget.draw(c) }
}
