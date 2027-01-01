package com.halfstep.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalTime
import java.util.UUID

/**
 * What was tapped on a notification while the page was closed: { id, day, t, kcal, data }.
 * "data" belongs to the page, the phone does not look into it. An entry waits here until the page has saved it and says so,
 * and its id never changes, so the same tap is never saved twice.
 */
object Inbox {
    private const val KEY = "inbox"
    /** Set while the page is open, so it can save at once. */
    var tell: (() -> Unit)? = null
    /** The page is on the screen right now. */
    var open = false
    private fun prefs(c: Context) = c.getSharedPreferences("halfstep", Context.MODE_PRIVATE)
    fun list(c: Context): JSONArray = try { JSONArray(prefs(c).getString(KEY, "[]")) } catch (e: Exception) { JSONArray() }

    fun add(c: Context, data: String, kcal: Int) { synchronized(this) {
        val a = list(c); a.put(JSONObject().put("id", UUID.randomUUID().toString().take(8)).put("day", Today.day()).put("t", System.currentTimeMillis()).put("kcal", kcal).put("data", data))
        prefs(c).edit().putString(KEY, a.toString()).commit()
    }; tell?.invoke() }

    fun done(c: Context, ids: JSONArray) { synchronized(this) {
        val gone = (0 until ids.length()).map { ids.optString(it) }.toSet(); val a = list(c); val keep = JSONArray()
        (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("id") !in gone }.forEach { keep.put(it) }
        prefs(c).edit().putString(KEY, keep.toString()).commit()
    } }

    /** Calories tapped today that the page does not know yet, for the widget. */
    fun kcal(c: Context, day: String): Int { val a = list(c); return (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("day") == day }.sumOf { it.optInt("kcal") } }
}

/** A button on a notification. The note then says what was done, and leaves by itself. */
class ActReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val data = i.getStringExtra("data") ?: return; Inbox.add(c, data, i.getIntExtra("kcal", 0))
        var say = i.getStringExtra("say") ?: "Noted"; if (i.getBooleanExtra("arm", false)) Wake.night(c)?.let { say += ". Alarm at ${Wake.clock(it)}" }
        Reminders.said(c, i.getStringExtra("rid") ?: "", say); Widget.draw(c)
    }
}

/**
 * The postman: one ring when enough steps have opened an envelope. The page sends { day, at: steps, title, text } for the days
 * that have no other ring. Steps are read about every half hour, and only if reading in the background is allowed.
 */
object Post {
    private fun prefs(c: Context) = c.getSharedPreferences("halfstep", Context.MODE_PRIVATE)
    private fun list(c: Context): JSONArray = try { JSONObject(prefs(c).getString("plan", "{}") ?: "{}").optJSONArray("post") ?: JSONArray() } catch (e: Exception) { JSONArray() }
    private fun pending(c: Context) = PendingIntent.getBroadcast(c, 31, Intent(c, PostReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    /** Never wakes the phone: it looks when the phone is awake anyway. */
    fun schedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        if (list(c).length() == 0) am.cancel(pending(c)) else am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + 60_000, AlarmManager.INTERVAL_HALF_HOUR, pending(c))
    }

    /** The one for this day, if its steps are reached, the hour is a good one and nothing rang just now. */
    fun due(list: JSONArray, day: String, steps: Int, now: LocalTime, sent: String, quietFor: Long): JSONObject? =
        if (sent == day || now.isBefore(LocalTime.of(9, 0)) || now.isAfter(LocalTime.of(21, 30)) || quietFor < 20 * 60_000L) null
        else (0 until list.length()).mapNotNull { list.optJSONObject(it) }.firstOrNull { it.optString("day") == day && it.optInt("at") > 0 && steps >= it.optInt("at") }

    fun look(c: Context, day: String, steps: Int) {
        if (Inbox.open) return; val p = prefs(c); val x = due(list(c), day, steps, LocalTime.now(), p.getString("posted", "") ?: "", System.currentTimeMillis() - p.getLong("lastRing", 0)) ?: return
        p.edit().putString("posted", day).commit(); Reminders.show(c, "post", x.optString("title"), x.optString("text"))
    }
}

class PostReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val wait = goAsync()
        CoroutineScope(Dispatchers.IO).launch { try { withTimeoutOrNull(8000) { Steps(c).today()?.let { (d, n) -> Today.steps(c, d, n); Widget.draw(c); Post.look(c, d, n) } } } catch (e: Exception) { } finally { wait.finish() } }
    }
}
