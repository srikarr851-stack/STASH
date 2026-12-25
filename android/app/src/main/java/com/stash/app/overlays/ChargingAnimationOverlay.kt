package com.stash.app.overlays

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.os.Build
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

class ChargingAnimationOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var overlayView: ChargingView? = null
    private var isShowing = false

    private fun createLayoutParams(): WindowManager.LayoutParams {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_SYSTEM_ALERT
        }
        return WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
    }

    fun show(theme: String, batteryLevel: Int) {
        if (isShowing) return
        isShowing = true
        overlayView = ChargingView(context, theme, batteryLevel)
        try {
            windowManager.addView(overlayView, createLayoutParams())
            overlayView?.postDelayed({ hide() }, 3000)
        } catch (e: Exception) { e.printStackTrace() }
    }

    fun hide() {
        if (!isShowing) return
        isShowing = false
        overlayView?.let { view ->
            view.animate().alpha(0f).scaleX(0.1f).scaleY(0.1f).setDuration(400)
                .setInterpolator(DecelerateInterpolator())
                .setListener(object : AnimatorListenerAdapter() {
                    override fun onAnimationEnd(animation: Animator) {
                        try { windowManager.removeView(view) } catch (e: Exception) {}
                        overlayView = null
                    }
                }).start()
        }
    }

    fun destroy() {
        overlayView?.let { try { windowManager.removeView(it) } catch (e: Exception) {} }
        overlayView = null; isShowing = false
    }

    private inner class ChargingView(ctx: Context, private val theme: String, private val batteryLevel: Int) : View(ctx) {
        private val bgPaint = Paint().apply { color = Color.argb(220, 14, 14, 16); style = Paint.Style.FILL }
        private val textPaint = Paint().apply { color = Color.WHITE; textSize = 80f; isAntiAlias = true; textAlign = Paint.Align.CENTER; typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.BOLD) }
        private val wavePaint = Paint().apply { isAntiAlias = true; style = Paint.Style.FILL }
        private val ringPaint = Paint().apply { isAntiAlias = true; style = Paint.Style.STROKE; strokeWidth = 6f }
        private val particlePaint = Paint().apply { isAntiAlias = true; style = Paint.Style.FILL }
        private var animProgress = 0f; private var time = 0f; private val path = Path()
        private val animator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 3000; repeatCount = ValueAnimator.INFINITE
            addUpdateListener { time = it.animatedValue as Float; animProgress = minOf(animProgress + 0.02f, 1f); invalidate() }
            start()
        }
        init { setOnTouchListener { _, event -> if (event.action == MotionEvent.ACTION_DOWN) { hide(); true } else false } }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bgPaint)
            when (theme) {
                "neon-liquid" -> drawNeonLiquid(canvas)
                "orbit-ring" -> drawOrbitRing(canvas)
                "pixel-pet" -> drawPixelPet(canvas)
            }
            textPaint.color = Color.WHITE
            canvas.drawText("${batteryLevel}%", width / 2f, height / 2f + 30f, textPaint)
        }

        private fun drawNeonLiquid(canvas: Canvas) {
            val fillLevel = animProgress * (height * 0.6f); val centerY = height - fillLevel
            path.reset(); path.moveTo(0f, height.toFloat())
            for (x in 0..width step 4) { val w = sin((x / 80.0) + time * PI * 2 * 3) * 20 * animProgress; path.lineTo(x.toFloat(), centerY.toFloat() + w.toFloat()) }
            path.lineTo(width.toFloat(), height.toFloat()); path.close()
            wavePaint.color = Color.argb(180, 198, 255, 61); canvas.drawPath(path, wavePaint)
            path.reset(); path.moveTo(0f, height.toFloat())
            for (x in 0..width step 4) { val w = sin((x / 60.0) + time * PI * 2 * 2 + 1.0) * 15 * animProgress; path.lineTo(x.toFloat(), (centerY + 10).toFloat() + w.toFloat()) }
            path.lineTo(width.toFloat(), height.toFloat()); path.close()
            wavePaint.color = Color.argb(120, 61, 245, 255); canvas.drawPath(path, wavePaint)
        }

        private fun drawOrbitRing(canvas: Canvas) {
            val cx = width / 2f; val cy = height / 2f; val radius = 150f
            ringPaint.color = Color.argb(80, 61, 245, 255); ringPaint.strokeWidth = 4f; canvas.drawCircle(cx, cy, radius, ringPaint)
            for (i in 0 until 8) {
                val angle = (time * 360 + i * 45) * PI / 180
                val px = cx + (radius * cos(angle)).toFloat(); val py = cy + (radius * sin(angle)).toFloat()
                particlePaint.color = if (i % 2 == 0) Color.argb(220, 61, 245, 255) else Color.argb(220, 198, 255, 61)
                canvas.drawCircle(px, py, 8f + 4f * sin((i + time * 4) * PI).toFloat(), particlePaint)
            }
        }

        private fun drawPixelPet(canvas: Canvas) {
            val cx = width / 2f; val bounce = sin(time * PI * 2 * 2) * 20 * animProgress; val petY = height / 2f - 50 + bounce.toFloat()
            val bodyPaint = Paint().apply { color = Color.rgb(255, 61, 154); isAntiAlias = true }
            canvas.drawRoundRect(RectF(cx - 40, petY - 40, cx + 40, petY + 40), 12f, 12f, bodyPaint)
            val eyePaint = Paint().apply { color = Color.WHITE; isAntiAlias = true }
            val pupilPaint = Paint().apply { color = Color.BLACK; isAntiAlias = true }
            canvas.drawCircle(cx - 15, petY - 5, 8f, eyePaint); canvas.drawCircle(cx + 15, petY - 5, 8f, eyePaint)
            canvas.drawCircle(cx - 15, petY - 5, 4f, pupilPaint); canvas.drawCircle(cx + 15, petY - 5, 4f, pupilPaint)
            if (batteryLevel >= 100) {
                for (i in 0 until 12) {
                    val angle = (i * 30 + time * 360) * PI / 180; val dist = 80f + 30f * sin((time * 4 + i) * PI).toFloat()
                    particlePaint.color = when (i % 3) { 0 -> Color.rgb(198, 255, 61); 1 -> Color.rgb(255, 61, 154); else -> Color.rgb(61, 245, 255) }
                    canvas.drawCircle(cx + (dist * cos(angle)).toFloat(), petY + (dist * sin(angle)).toFloat(), 5f, particlePaint)
                }
            }
        }

        override fun onDetachedFromWindow() { super.onDetachedFromWindow(); animator.cancel() }
    }
}
