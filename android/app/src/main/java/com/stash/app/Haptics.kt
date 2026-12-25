package com.stash.app

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/** Distinct, short patterns per intent: tap, snap, delete, full charge. */
object Haptics {
    private fun vibrator(ctx: Context): Vibrator? = runCatching {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val mgr = ctx.getSystemService(VibratorManager::class.java)
            mgr?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }.getOrNull()

    fun play(ctx: Context, kind: String, enabled: Boolean = true) {
        if (!enabled) return
        val v = vibrator(ctx) ?: return
        if (!v.hasVibrator()) return
        val (pattern, amps) = when (kind) {
            "snap" -> longArrayOf(0, 8, 26, 12) to intArrayOf(0, 110, 0, 200)
            "delete" -> longArrayOf(0, 16, 36, 10, 24, 22) to intArrayOf(0, 150, 0, 90, 0, 220)
            "full" -> longArrayOf(0, 22, 50, 16, 44, 34, 60, 40) to intArrayOf(0, 120, 0, 200, 0, 160, 0, 255)
            "open" -> longArrayOf(0, 10, 30, 8) to intArrayOf(0, 90, 0, 140)
            else -> longArrayOf(0, 12) to intArrayOf(0, 140)
        }
        runCatching {
            v.vibrate(VibrationEffect.createWaveform(pattern, amps, -1))
        }
    }
}
