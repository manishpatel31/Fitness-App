package com.halfstep.app

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.time.TimeRangeFilter
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period

/** Steps from Health Connect, one total per day. Read only. Health Connect itself removes doubles from two apps. */
class Steps(private val c: Context) {
    val permission = setOf(HealthPermission.getReadPermission(StepsRecord::class))

    /** Asked separately and only for the widget: without it Android lets the app read steps only while it is open. */
    val background = setOf(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND)

    /** on, ask, or no (this phone's Health Connect does not offer it). */
    suspend fun backgroundState(): String {
        val hc = client() ?: return "no"
        if (hc.features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_IN_BACKGROUND) != HealthConnectFeatures.FEATURE_STATUS_AVAILABLE) return "no"
        return if (hc.permissionController.getGrantedPermissions().containsAll(background)) "on" else "ask"
    }

    private fun client(): HealthConnectClient? = if (HealthConnectClient.getSdkStatus(c) == HealthConnectClient.SDK_AVAILABLE) HealthConnectClient.getOrCreate(c) else null

    /** on: allowed. ask: not allowed yet. update: Health Connect must be installed or updated. off: this phone cannot have it. */
    suspend fun state(): String = when (HealthConnectClient.getSdkStatus(c)) {
        HealthConnectClient.SDK_AVAILABLE -> if (client()!!.permissionController.getGrantedPermissions().containsAll(permission)) "on" else "ask"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update"
        else -> "off"
    }

    suspend fun read(days: Int): JSONArray {
        val out = JSONArray(); val hc = client() ?: return out
        val from = LocalDate.now().minusDays((days.coerceIn(1, 30) - 1).toLong()).atStartOfDay()
        hc.aggregateGroupByPeriod(AggregateGroupByPeriodRequest(setOf(StepsRecord.COUNT_TOTAL), TimeRangeFilter.between(from, LocalDateTime.now().plusMinutes(1)), Period.ofDays(1))).forEach { g ->
            val n = g.result[StepsRecord.COUNT_TOTAL] ?: return@forEach
            out.put(JSONObject().put("type", "steps").put("date", g.startTime.toLocalDate().toString()).put("value", n).put("source", "healthconnect").put("origin", g.result.dataOrigins.firstOrNull()?.packageName ?: ""))
        }
        return out
    }

    /** The steps of the day that runs on the page, or null when they may not be read while the app is closed. */
    suspend fun today(): Pair<String, Int>? {
        if (backgroundState() != "on" || state() != "on") return null; val d = Today.day(); val a = read(2)
        return (0 until a.length()).map { a.getJSONObject(it) }.firstOrNull { it.optString("date") == d }?.let { d to it.optInt("value") }
    }

    fun settings(): List<Intent> = listOfNotNull(
        if (Build.VERSION.SDK_INT >= 34) Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, c.packageName) else null,
        Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))

    fun store(): List<Intent> = listOf(
        Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.healthdata&url=healthconnect%3A%2F%2Fonboarding")).setPackage("com.android.vending").putExtra("overlay", true).putExtra("callerId", c.packageName),
        Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")))
}
