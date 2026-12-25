package com.stash.app.overlays

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

class AuraRingOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var ringView: AuraRingView? = null

    init {
        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val ringSize = prefs.getInt("auraRingSize", 60)
        val offsetX = prefs.getInt("auraRingX", 0)
        val offsetY = prefs.getInt("auraRingY", 0)
        val cx = (context.resources.displayMetrics.widthPixels / 2) + offsetX
        val cy = 40 + offsetY
        val actualSize = ringSize * 2

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_SYSTEM_ALERT

        ringView = AuraRingView(context)
        val params = WindowManager.LayoutParams(actualSize, actualSize, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; x = cx - ringSize; y = cy - ringSize }
        try { windowManager.addView(ringView, params) } catch (e: Exception) { e.printStackTrace() }
    }

    fun update(batteryLevel: Int, isCharging: Boolean) { ringView?.updateState(batteryLevel, isCharging) }

    fun destroy() { ringView?.let { try { windowManager.removeView(it) } catch (e: Exception) {} }; ringView = null }

    private inner class AuraRingView(ctx: Context) : View(ctx) {
        private var batteryLevel = 75; private var isCharging = false; private var breathPhase = 0f; private var sparkleTime = 0f
        private val ringPaint = Paint().apply { isAntiAlias = true; style = Paint.Style.STROKE; strokeWidth = 4f }
        private val glowPaint = Paint().apply { isAntiAlias = true; style = Paint.Style.STROKE; strokeWidth = 8f }
        private val sparklePaint = Paint().apply { isAntiAlias = true; style = Paint.Style.FILL }
        private val animator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 2000; repeatCount = ValueAnimator.INFINITE
            addUpdateListener { breathPhase = it.animatedValue as Float; sparkleTime += 0.02f; invalidate() }; start()
        }
        fun updateState(level: Int, charging: Boolean) { batteryLevel = level; isCharging = charging; invalidate() }
        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val cx = width / 2f; val cy = height / 2f
            val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
            val thickness = prefs.getInt("auraRingThickness", 4).toFloat()
            val radius = min(width, height) / 2f - thickness - 4
            ringPaint.strokeWidth = thickness
            val color = when { batteryLevel > 50 -> Color.rgb(198, 255, 61); batteryLevel > 20 -> Color.rgb(255, 184, 0); else -> Color.rgb(255, 61, 154) }
            val glowAlpha = if (isCharging) (80 + 40 * sin(breathPhase * PI * 2)).toInt() else 60
            glowPaint.color = Color.argb(glowAlpha, Color.red(color), Color.green(color), Color.blue(color))
            glowPaint.strokeWidth = thickness + 6; canvas.drawCircle(cx, cy, radius, glowPaint)
            val mainAlpha = if (isCharging) (200 + 55 * sin(breathPhase * PI * 2)).toInt() else 255
            ringPaint.color = Color.argb(mainAlpha, Color.red(color), Color.green(color), Color.blue(color))
            canvas.drawArc(cx - radius, cy - radius, cx + radius, cy + radius, -90f, (batteryLevel / 100f) * 360f, false, ringPaint)
            if (batteryLevel >= 100) {
                for (i in 0 until 6) {
                    val angle = (i * 60 + sparkleTime * 180) * PI / 180; val dist = radius + 8 + 4 * sin((sparkleTime * 4 + i) * PI).toFloat()
                    sparklePaint.color = Color.rgb(198, 255, 61); canvas.drawCircle(cx + (dist * cos(angle)).toFloat(), cy + (dist * sin(angle)).toFloat(), 2f + sin((sparkleTime * 3 + i) * PI).toFloat(), sparklePaint)
                }
            }
        }
        override fun onDetachedFromWindow() { super.onDetachedFromWindow(); animator.cancel() }
    }
}
