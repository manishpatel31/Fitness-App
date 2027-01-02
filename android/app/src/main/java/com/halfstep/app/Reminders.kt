package com.halfstep.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/**
 * The dinner and workout reminders. The page sends its settings with every change:
 *   { list: [{ id, time: "21:00", days: [0..6, 0 = Sunday], title, text }], day: "2026-12-28", done: ["dinner"] }
 * A reminder may carry "acts": [{ t: button, say: what was done, data: for the page, kcal, arm }], the buttons on its notification.
 * Each reminder has one alarm for its next time. When it rings, the following one is set.
 */
object Reminders {
    const val CHANNEL = "reminders2"   // a channel keeps its first loudness for ever, so a louder one needs a new name
    const val TEST = "test"
    private const val KEY = "plan"
    private fun prefs(c: Context) = c.getSharedPreferences("halfstep", Context.MODE_PRIVATE)
    private fun plan(c: Context) = try { JSONObject(prefs(c).getString(KEY, "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
    private fun list(p: JSONObject): List<JSONObject> { val a = p.optJSONArray("list") ?: JSONArray(); return (0 until a.length()).mapNotNull { a.optJSONObject(it) } }

    fun save(c: Context, json: String) {
        val now = try { JSONObject(json) } catch (e: Exception) { return }
        val old = list(plan(c)).map { it.optString("id") }
        prefs(c).edit().putString(KEY, now.toString()).apply()
        val keep = list(now).map { it.optString("id") }
        old.filter { it !in keep }.forEach { alarms(c).cancel(pending(c, it)) }
        now.optJSONArray("done")?.let { d -> (0 until d.length()).forEach { notes(c).cancel(noteId(d.optString(it))) } }   // logged: take the note away
        schedule(c); Post.schedule(c)
    }

    fun schedule(c: Context) {
        val now = LocalDateTime.now()
        list(plan(c)).forEach { r -> next(r.optString("time"), days(r), now)?.let { set(c, r.optString("id"), it) } }
    }

    private fun days(r: JSONObject): Set<Int> { val a = r.optJSONArray("days") ?: JSONArray(); return (0 until a.length()).map { a.optInt(it, -1) }.toSet() }

    /** The first chosen day and time that is still ahead. */
    fun next(time: String, days: Set<Int>, now: LocalDateTime): LocalDateTime? {
        val t = try { LocalTime.parse(time) } catch (e: Exception) { return null }
        return (0L..7L).map { now.toLocalDate().plusDays(it).atTime(t) }.firstOrNull { it.isAfter(now) && (it.dayOfWeek.value % 7) in days }
    }

    private fun set(c: Context, id: String, at: LocalDateTime) {
        val am = alarms(c); val ms = at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); val p = pending(c, id)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p) else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p)
    }

    fun ring(c: Context, id: String) {
        if (id == TEST) { show(c, id, "Reminders work", "Halfstep can ring on this phone, even when it is closed."); prefs(c).edit().putLong("testRang", System.currentTimeMillis()).apply(); return }
        val p = plan(c); val r = list(p).firstOrNull { it.optString("id") == id }
        val done = p.optJSONArray("done") ?: JSONArray()
        val logged = p.optString("day") == LocalDate.now().toString() && (0 until done.length()).any { done.optString(it) == id }
        if (r != null && !logged) show(c, id, r.optString("title"), r.optString("text"), r.optJSONArray("acts"))
        schedule(c)
    }

    /** Rings once, a minute from now, whatever has been logged. The page then says whether it really rang. */
    fun test(c: Context) {
        val at = LocalDateTime.now().plusSeconds(60)
        prefs(c).edit().putLong("testDue", at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()).putLong("testRang", 0).commit(); set(c, TEST, at)
    }

    /** What the page needs to explain why something would not ring. */
    fun check(c: Context): JSONObject = JSONObject()
        .put("notify", notes(c).areNotificationsEnabled() && notes(c).getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE)
        .put("battery", c.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(c.packageName))
        .put("exact", Build.VERSION.SDK_INT < 31 || alarms(c).canScheduleExactAlarms())
        .put("maker", Build.MANUFACTURER.lowercase()).put("testDue", prefs(c).getLong("testDue", 0)).put("testRang", prefs(c).getLong("testRang", 0))

    fun show(c: Context, id: String, title: String, text: String, acts: JSONArray? = null) {
        channel(c); prefs(c).edit().putLong("lastRing", System.currentTimeMillis()).apply()
        val open = PendingIntent.getActivity(c, noteId(id), Intent(c, WebActivity::class.java).setAction("open.$id").putExtra("open", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(c.getColor(R.color.bar)).setContentTitle(title).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true)
        for (i in 0 until minOf(3, acts?.length() ?: 0)) acts!!.optJSONObject(i)?.let { a ->
            val tap = Intent(c, ActReceiver::class.java).setAction("act.$id.$i").putExtra("rid", id).putExtra("data", a.optString("data")).putExtra("say", a.optString("say")).putExtra("kcal", a.optInt("kcal")).putExtra("arm", a.optBoolean("arm"))
            n.addAction(Notification.Action.Builder(null, a.optString("t"), PendingIntent.getBroadcast(c, noteId(id) * 4 + i, tap, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build())
        }
        try { notes(c).notify(noteId(id), n.build()) } catch (e: SecurityException) { }
    }

    /** In place of the note whose button was tapped: what was done, without a sound, for six seconds. */
    fun said(c: Context, id: String, text: String) {
        val open = PendingIntent.getActivity(c, noteId(id), Intent(c, WebActivity::class.java).setAction("open.today").putExtra("open", "today").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        try { notes(c).notify(noteId(id), Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(c.getColor(R.color.bar)).setContentTitle(text).setContentText("Tap to look at it").setContentIntent(open).setOnlyAlertOnce(true).setAutoCancel(true).setTimeoutAfter(6000).build()) } catch (e: SecurityException) { }
    }

    fun channel(c: Context) {
        notes(c).deleteNotificationChannel("reminders")
        notes(c).createNotificationChannel(NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH).apply { description = "The dinner and workout reminders you turned on in Halfstep"; enableVibration(true) })
    }
    private fun noteId(id: String) = 100 + (id.hashCode() and 0xFFF)
    private fun notes(c: Context) = c.getSystemService(NotificationManager::class.java)
    private fun alarms(c: Context) = c.getSystemService(AlarmManager::class.java)
    private fun pending(c: Context, id: String) = PendingIntent.getBroadcast(c, noteId(id), Intent(c, ReminderReceiver::class.java).setAction("ring.$id").putExtra("id", id), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { i.getStringExtra("id")?.let { Reminders.ring(c, it) } }
}

/** Alarms are lost when the phone restarts or its clock changes, so they are set again. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { Reminders.schedule(c); Post.schedule(c) }
}
