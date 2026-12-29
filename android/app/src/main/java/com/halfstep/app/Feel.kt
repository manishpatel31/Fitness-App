package com.halfstep.app

import android.content.Context
import android.media.AudioManager
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/** Small buzzes for taps on the page. Names come from src/feel.js. The phone's own touch-vibration setting still decides how strong they are. */
object Feel {
    /** Milliseconds: wait, buzz, wait, buzz... and how strong each part is. For phones without ready-made effects, and for longer patterns. */
    fun pattern(kind: String): Pair<LongArray, IntArray>? = when (kind) {
        "tick" -> longArrayOf(0, 8) to intArrayOf(0, 70)
        "click" -> longArrayOf(0, 14) to intArrayOf(0, 130)
        "heavy" -> longArrayOf(0, 26) to intArrayOf(0, 230)
        "double" -> longArrayOf(0, 12, 60, 18) to intArrayOf(0, 110, 0, 170)
        "win" -> longArrayOf(0, 18, 55, 18, 55, 18, 55, 70) to intArrayOf(0, 90, 0, 130, 0, 180, 0, 255)
        "no" -> longArrayOf(0, 32, 60, 32) to intArrayOf(0, 180, 0, 180)
        else -> null
    }

    fun play(c: Context, kind: String) {
        val (times, power) = pattern(kind) ?: return
        val v = if (Build.VERSION.SDK_INT >= 31) c.getSystemService(VibratorManager::class.java).defaultVibrator else @Suppress("DEPRECATION") c.getSystemService(Vibrator::class.java)
        if (v == null || !v.hasVibrator()) return
        val ready = if (Build.VERSION.SDK_INT >= 29) mapOf("tick" to VibrationEffect.EFFECT_TICK, "click" to VibrationEffect.EFFECT_CLICK, "heavy" to VibrationEffect.EFFECT_HEAVY_CLICK, "double" to VibrationEffect.EFFECT_DOUBLE_CLICK)[kind] else null
        val e = if (ready != null) VibrationEffect.createPredefined(ready) else if (v.hasAmplitudeControl()) VibrationEffect.createWaveform(times, power, -1) else VibrationEffect.createWaveform(times, -1)
        if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH)) else v.vibrate(e)
    }

    /** On silent or vibrate the page plays no tones. */
    fun quiet(c: Context) = c.getSystemService(AudioManager::class.java).ringerMode != AudioManager.RINGER_MODE_NORMAL
}
