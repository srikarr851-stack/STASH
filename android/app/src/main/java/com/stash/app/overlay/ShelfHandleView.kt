package com.stash.app.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.view.MotionEvent
import android.view.View
import com.stash.app.Skin
import com.stash.app.StashPrefs
import com.stash.app.ui.SpringValue
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.sin

/**
 * The slim edge handle. It is a jelly tab: drag it inward and it stretches like
 * warm plastic, then snaps the shelf open past the threshold. Releases before
 * the threshold spring it back with overshoot.
 */
@SuppressLint("ViewConstructor")
class ShelfHandleView(
    context: Context,
    private val prefs: StashPrefs,
    private val side: String,
    private val onOpen: () -> Unit,
    private val onHaptic: (String) -> Unit
) : View(context) {

    private val density = resources.displayMetrics.density
    private val stretch = SpringValue(0f, stiffness = 380f, damping = 0.62f, onChange = { invalidate() })
    private val glow = SpringValue(0f, stiffness = 300f, damping = 0.9f, onChange = { invalidate() })
    private val body = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val notch = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        color = Skin.withAlpha(Skin.BG, 0.55f)
    }
    private val label = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.mono(context)
        textSize = 8.5f * density
        color = Skin.withAlpha(Skin.BG, 0.8f)
        letterSpacing = 0.22f
    }
    private val tongue = Path()
    private val rect = RectF()

    private var dragging = false
    private var downX = 0f
    private var started = 0L
    private var pulse = 0f

    private val ticker = object : Runnable {
        override fun run() {
            if (!isAttachedToWindow) return
            pulse += 0.02f
            invalidate()
            postOnAnimation(this)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        glow.animateTo(1f, stiffness = 240f, damping = 0.8f)
        postOnAnimation(ticker)
    }

    override fun onDetachedFromWindow() {
        removeCallbacks(ticker)
        stretch.stop()
        glow.stop()
        super.onDetachedFromWindow()
    }

    private fun sign(): Float = if (side == "right") -1f else 1f

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        val s = stretch.value
        val inward = s * sign()
        val maxStretch = 64f * density
        val amount = min(abs(inward), maxStretch)
        val tabW = 9f * density
        val breathe = 1f + sin(pulse * 1.6f) * 0.06f * glow.value * prefs.intensity
        val idleOffset = (4f * density * (1f - glow.value)) + (sin(pulse * 1.2f) * 1.4f * density)

        val edgeX = if (side == "right") w - 1f else 1f
        val dir = if (side == "right") -1f else 1f
        val tabX = edgeX + dir * (idleOffset + amount * 0.55f)

        // jelly tongue when stretched
        if (amount > 1f) {
            tongue.reset()
            val top = h * 0.22f
            val bottom = h * 0.78f
            val tipX = tabX + dir * amount * 0.9f
            tongue.moveTo(edgeX, top)
            tongue.cubicTo(
                edgeX + dir * amount * 0.35f, top,
                tipX - dir * 8f * density, h * 0.5f - amount * 0.35f,
                tipX, h * 0.5f
            )
            tongue.cubicTo(
                tipX - dir * 8f * density, h * 0.5f + amount * 0.35f,
                edgeX + dir * amount * 0.35f, bottom,
                edgeX, bottom
            )
            tongue.close()
            body.shader = LinearGradient(
                edgeX, 0f, tipX, 0f,
                intArrayOf(Skin.withAlpha(Skin.LIME, 0.9f), Skin.withAlpha(Skin.CYAN, 0.65f)),
                null, Shader.TileMode.CLAMP
            )
            canvas.drawPath(tongue, body)
            body.shader = null
        }

        // the tab itself
        val tw = tabW * breathe
        rect.set(
            if (side == "right") tabX - tw else tabX,
            h * 0.18f,
            if (side == "right") tabX else tabX + tw,
            h * 0.82f
        )
        body.shader = LinearGradient(
            rect.left, rect.top, rect.right, rect.bottom,
            intArrayOf(Skin.withAlpha(Skin.LIME, 0.95f), Skin.withAlpha(Skin.CYAN, 0.85f)),
            null, Shader.TileMode.CLAMP
        )
        canvas.drawRoundRect(rect, tw / 2f, tw / 2f, body)
        body.shader = null

        edge.strokeWidth = 1f * density
        edge.color = Skin.withAlpha(Skin.BG, 0.35f)
        canvas.drawRoundRect(rect, tw / 2f, tw / 2f, edge)

        // three grip notches
        val cx = rect.centerX()
        val cy = rect.centerY()
        notch.strokeWidth = 1.4f * density
        for (i in -1..1) {
            canvas.drawLine(cx - tw * 0.18f, cy + i * 5f * density, cx + tw * 0.18f, cy + i * 5f * density, notch)
        }

        // hint while dragging
        if (amount > 6f * density) {
            canvas.save()
            canvas.rotate(if (side == "right") 90f else -90f, rect.centerX(), h * 0.5f)
            val text = if (amount > 30f * density) "RELEASE" else "PULL"
            canvas.drawText(text, rect.centerX() - label.measureText(text) / 2f, h * 0.5f + (if (side == "right") -12f else 12f) * density, label)
            canvas.restore()
        }
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                dragging = true
                downX = event.rawX
                started = System.currentTimeMillis()
                glow.animateTo(1.6f, stiffness = 500f, damping = 0.6f)
                return true
            }
            MotionEvent.ACTION_MOVE -> {
                if (!dragging) return false
                val inward = (event.rawX - downX) * sign()
                val v = (inward / density).coerceIn(-20f, 140f) * density
                stretch.snapTo(v)
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                dragging = false
                val travelled = (event.rawX - downX) * sign()
                val quick = System.currentTimeMillis() - started < 220
                glow.animateTo(1f, stiffness = 260f, damping = 0.85f)
                if (travelled > 26f * density || (quick && travelled > 14f * density)) {
                    onHaptic("open")
                    stretch.animateTo(48f * density, stiffness = 420f, damping = 0.7f)
                    postDelayed({
                        onOpen()
                        stretch.snapTo(0f)
                    }, 90)
                } else {
                    stretch.animateTo(0f, stiffness = 520f, damping = 0.42f)
                }
                return true
            }
        }
        return super.onTouchEvent(event)
    }
}
