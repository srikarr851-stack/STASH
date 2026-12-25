package com.stash.app.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View
import com.stash.app.Skin
import com.stash.app.StashPrefs
import com.stash.app.ui.SpringValue
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * The Aura Ring: a battery arc drawn around the camera cutout. The window that
 * hosts this view is flagged NOT_TOUCHABLE, so it never eats a tap.
 *
 * Fallback mode draws a compact pill (no cutout on this display).
 */
@SuppressLint("ViewConstructor")
class AuraRingView(context: Context, private val prefs: StashPrefs) : View(context) {

    var level: Int = 50
        private set
    var charging: Boolean = false
        private set
    var fallback: Boolean = false

    private val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        color = Skin.LINE
    }
    private val arcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val sparkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.monoBold(context)
        textAlign = Paint.Align.CENTER
    }
    private val smallPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.mono(context)
        textAlign = Paint.Align.LEFT
    }
    private val pillBg = Paint(Paint.ANTI_ALIAS_FLAG)
    private val pillFill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val bolt = Path()
    private val rect = RectF()

    private var phase = 0f
    private var visibleLoop = false
    private var reveal = SpringValue(0f, onChange = { invalidate() })

    private val ticker = object : Runnable {
        override fun run() {
            if (!isAttachedToWindow) {
                visibleLoop = false
                return
            }
            phase += 0.016f
            invalidate()
            if (shouldAnimate()) postOnAnimation(this) else visibleLoop = false
        }
    }

    private fun shouldAnimate(): Boolean {
        val pct = level
        return charging || pct >= 100
    }

    private fun ensureLoop() {
        if (!shouldAnimate()) return
        if (!visibleLoop) {
            visibleLoop = true
            postOnAnimation(ticker)
        }
    }

    fun setBattery(pct: Int, isCharging: Boolean) {
        val changed = pct != level || isCharging != charging
        level = pct.coerceIn(0, 100)
        charging = isCharging
        if (changed) {
            reveal.animateTo(1f, stiffness = 260f, damping = 0.8f)
            ensureLoop()
            invalidate()
        }
    }

    fun setFallback(isFallback: Boolean) {
        fallback = isFallback
        requestLayout()
        invalidate()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        reveal.snapTo(0f)
        reveal.animateTo(1f, stiffness = 320f, damping = 0.62f)
        ensureLoop()
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        reveal.stop()
        visibleLoop = false
        removeCallbacks(ticker)
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        if (fallback) {
            val w = (104 * resources.displayMetrics.density).toInt()
            val h = (34 * resources.displayMetrics.density).toInt()
            setMeasuredDimension(w, h)
            return
        }
        val density = resources.displayMetrics.density
        val r = prefs.auraRadius
        val t = prefs.auraThickness
        val size = ((r + t + 14 * density)).toInt() * 2
        setMeasuredDimension(size, size)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        if (fallback) drawPill(canvas) else drawRing(canvas)
    }

    private fun drawRing(canvas: Canvas) {
        val cx = width / 2f
        val cy = height / 2f
        val density = resources.displayMetrics.density
        val thickness = prefs.auraThickness.toFloat().coerceAtLeast(2f)
        val radius = maxOf(prefs.auraRadius.toFloat(), thickness)
        val color = Skin.levelColor(level)
        val breath = if (charging) 1f + sin(phase * 2.2f) * 0.045f * prefs.intensity else 1f
        val r = radius * (0.86f + 0.14f * reveal.value) * breath
        val alpha = reveal.value.coerceIn(0f, 1f)

        // idle track
        trackPaint.strokeWidth = thickness
        trackPaint.color = Skin.withAlpha(Skin.LINE, 0.85f * alpha)
        canvas.drawCircle(cx, cy, r, trackPaint)

        // soft glow: layered arcs, no mask filters needed
        val sweep = (360f * level / 100f).coerceAtLeast(3f)
        val start = -90f
        val layers = if (prefs.intensity > 0.25f) 3 else 1
        for (i in layers downTo 1) {
            glowPaint.strokeWidth = thickness + i * 3.2f * density
            glowPaint.color = Skin.withAlpha(color, (0.05f + 0.035f * (layers - i + 1)) * alpha * (0.5f + prefs.intensity * 0.7f))
            canvas.drawArc(rect.apply { set(cx - r, cy - r, cx + r, cy + r) }, start, sweep, false, glowPaint)
        }

        arcPaint.strokeWidth = thickness
        arcPaint.color = Skin.withAlpha(color, alpha)
        canvas.drawArc(rect.apply { set(cx - r, cy - r, cx + r, cy + r) }, start, sweep, false, arcPaint)

        // charging breathes: a faint counter-rotating ghost arc
        if (charging) {
            val ghost = Skin.withAlpha(color, 0.22f * alpha)
            arcPaint.color = ghost
            arcPaint.strokeWidth = thickness * 0.6f
            canvas.drawArc(
                rect.apply { set(cx - r * 1.22f, cy - r * 1.22f, cx + r * 1.22f, cy + r * 1.22f) },
                start + (phase * 40f) % 360f,
                90f,
                false,
                arcPaint
            )
        }

        // full charge sparkles
        if (level >= 100) {
            sparkPaint.color = Skin.withAlpha(Skin.LIME, alpha)
            for (i in 0 until 5) {
                val a = phase * 1.1f + i * 1.256f
                val rr = r * 1.34f
                val x = cx + cos(a) * rr
                val y = cy + sin(a) * rr
                val s = (2.2f + 2.4f * kotlin.math.abs(sin(phase * 3f + i))) * density
                star(canvas, x, y, s, sparkPaint)
            }
        }

        // percentage tucked under the ring when charging, so the lens stays clear
        if (charging) {
            textPaint.textSize = 11f * density
            textPaint.color = Skin.withAlpha(color, 0.8f * alpha)
            smallPaint.textSize = 10f * density
            canvas.drawText("$level", cx, cy + r + 13f * density, textPaint.apply { textAlign = Paint.Align.CENTER })
        }
    }

    private fun drawPill(canvas: Canvas) {
        val density = resources.displayMetrics.density
        val h = height.toFloat()
        val w = width.toFloat()
        val color = Skin.levelColor(level)
        val alpha = reveal.value.coerceIn(0f, 1f)
        val breath = if (charging) 1f + sin(phase * 2.4f) * 0.02f * prefs.intensity else 1f
        val radius = h / 2f

        pillBg.color = Skin.withAlpha(Skin.PANEL, 0.94f * alpha)
        canvas.drawRoundRect(0f, 0f, w, h, radius, radius, pillBg)

        pillFill.color = Skin.withAlpha(color, 0.10f * alpha)
        canvas.drawRoundRect(0f, 0f, w * (level / 100f), h, radius, radius, pillFill)

        pillFill.color = Skin.withAlpha(color, 0.16f * alpha)
        canvas.drawRoundRect(0f, 0f, w, h, radius, radius, pillFill)

        // hairline
        trackPaint.strokeWidth = 1f * density
        trackPaint.color = Skin.withAlpha(color, 0.45f * alpha)
        rect.set(0.5f, 0.5f, w - 0.5f, h - 0.5f)
        canvas.drawRoundRect(rect, radius, radius, trackPaint)

        val cy = h / 2f
        val s = 11f * density * breath
        val bx = 12f * density
        bolt.reset()
        bolt.moveTo(bx + s * 0.58f, cy - s * 0.55f)
        bolt.lineTo(bx + s * 0.12f, cy + s * 0.06f)
        bolt.lineTo(bx + s * 0.44f, cy + s * 0.06f)
        bolt.lineTo(bx + s * 0.34f, cy + s * 0.58f)
        bolt.lineTo(bx + s * 0.88f, cy - s * 0.04f)
        bolt.lineTo(bx + s * 0.52f, cy - s * 0.04f)
        bolt.close()
        sparkPaint.color = Skin.withAlpha(color, alpha * (if (charging) 1f else 0.55f))
        canvas.drawPath(bolt, sparkPaint)

        textPaint.textSize = 14f * density
        textPaint.color = Skin.withAlpha(Skin.TEXT, alpha)
        textPaint.textAlign = Paint.Align.RIGHT
        canvas.drawText("$level", w - 13f * density, cy + 5f * density, textPaint)
        textPaint.textSize = 8f * density
        textPaint.color = Skin.withAlpha(color, alpha)
        canvas.drawText("%", w - 5f * density, cy + 3f * density, textPaint)
    }

    private fun star(canvas: Canvas, x: Float, y: Float, s: Float, paint: Paint) {
        val path = Path()
        for (i in 0 until 8) {
            val a = (i / 8f) * Math.PI.toFloat() * 2f
            val r = if (i % 2 == 0) s else s * 0.32f
            val px = x + cos(a) * r
            val py = y + sin(a) * r
            if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
        }
        path.close()
        canvas.drawPath(path, paint)
    }

    companion object {
        fun pillWidth(ctx: Context): Int = (104 * ctx.resources.displayMetrics.density).toInt()
        fun pillHeight(ctx: Context): Int = (34 * ctx.resources.displayMetrics.density).toInt()
        val UNUSED: Typeface = Typeface.DEFAULT
    }
}
