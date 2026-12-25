package com.stash.app.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.view.MotionEvent
import android.view.View
import com.stash.app.Skin
import com.stash.app.StashPrefs
import com.stash.app.ui.SpringValue
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * JUICE DROP — the full-screen charge animation.
 *
 * Plays for ~2.4 s, then physically shrinks into the Aura Ring (or the top
 * centre when there is no cutout). One tap dismisses it early. Every frame is
 * drawn with Canvas: no bitmaps, no third-party art.
 */
@SuppressLint("ViewConstructor")
class JuiceDropView(
    context: Context,
    private val prefs: StashPrefs,
    private val theme: String,
    private val pct: Int,
    private val targetX: Float,
    private val targetY: Float,
    private val targetR: Float,
    private val onDone: () -> Unit
) : View(context), SensorEventListener {

    private val density = resources.displayMetrics.density
    private var elapsed = 0f
    private var lastFrame = 0L
    private var looping = false
    private var finished = false
    private var shrinking = false
    private var slosh = 0f
    private var sloshTarget = 0f
    private var phase = 0f
    private val shrink = SpringValue(0f, stiffness = 260f, damping = 0.86f, onChange = { invalidate() })
    private val pop = SpringValue(0f, stiffness = 300f, damping = 0.52f, onChange = { invalidate() })
    private val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.monoBold(context)
        textAlign = Paint.Align.CENTER
    }
    private val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.mono(context)
        textAlign = Paint.Align.CENTER
    }
    private val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = Skin.sans(context)
        textAlign = Paint.Align.CENTER
    }
    private val wavePath = Path()
    private val rect = RectF()
    private val accent = when (theme) {
        "orbit" -> Skin.CYAN
        "pet" -> Skin.PINK
        else -> Skin.LIME
    }

    // particle field for orbit + liquid bubbles + pet pellets
    private class Mote(var x: Float, var y: Float, var vx: Float, var vy: Float, var r: Float, var a: Float, var spin: Float, var hue: Float)

    private val motes = ArrayList<Mote>()
    private val pellets = ArrayList<Mote>()
    private var hop = 0f
    private var hopV = 0f
    private var blinkAt = 2.2f

    private val ticker = object : Runnable {
        override fun run() {
            if (!isAttachedToWindow || finished) {
                looping = false
                return
            }
            val now = System.nanoTime()
            val dt = if (lastFrame == 0L) 0.016f else ((now - lastFrame) / 1_000_000_000.0).toFloat().coerceAtMost(0.05f)
            lastFrame = now
            phase += dt
            if (!shrinking) elapsed += dt
            slosh += (sloshTarget - slosh) * min(1f, dt * 6f)
            stepParticles(dt)
            invalidate()
            if (!shrinking && elapsed > holdSeconds()) beginShrink()
            postOnAnimation(this)
        }
    }

    private fun holdSeconds(): Float = if (prefs.reducedMotion) 1.2f else 2.4f

    fun start() {
        if (looping) return
        looping = true
        lastFrame = 0L
        pop.animateTo(1f, stiffness = 320f, damping = 0.55f)
        postOnAnimation(ticker)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let {
            sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
        }
        seedParticles()
        start()
    }

    override fun onDetachedFromWindow() {
        looping = false
        removeCallbacks(ticker)
        sensorManager?.unregisterListener(this)
        pop.stop()
        shrink.stop()
        super.onDetachedFromWindow()
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type != Sensor.TYPE_ACCELEROMETER) return
        val tilt = (-event.values[0] / 9.81f).coerceIn(-1f, 1f)
        sloshTarget = tilt * (0.35f + prefs.intensity * 0.65f)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    private fun seedParticles() {
        motes.clear()
        for (i in 0 until 42) {
            motes.add(
                Mote(
                    x = 0.5f, y = 0.5f,
                    vx = 0f, vy = 0f,
                    r = (1.2f + (i % 7) * 0.55f) * density,
                    a = 0.25f + (i % 5) * 0.12f,
                    spin = 0.2f + (i % 11) * 0.09f,
                    hue = (i % 10) / 10f
                )
            )
        }
    }

    private fun stepParticles(dt: Float) {
        if (theme == "orbit") {
            motes.forEachIndexed { i, m ->
                m.spin = 0.24f + (i % 11) * 0.08f
            }
            if (!prefs.reducedMotion && phase % 0.12f < dt) {
                if (motes.size > 46) motes.removeAt(0)
            }
        }
        if (theme == "pet" && !prefs.reducedMotion) {
            if (phase % 0.34f < dt && pellets.size < 16) {
                val fromLeft = (phase.toInt() % 2 == 0)
                pellets.add(
                    Mote(
                        x = if (fromLeft) -20f else width + 20f,
                        y = height * (0.55f + 0.25f * ((phase * 7f) % 1f)),
                        vx = 0f, vy = 0f,
                        r = 5f * density, a = 1f, spin = 0f, hue = 0.5f
                    )
                )
            }
            pellets.forEach { p ->
                val tx = width / 2f + sin(phase * 2f) * 6f * density
                val ty = height * 0.56f + hop * 20f
                p.x += (tx - p.x) * min(1f, dt * 2.6f)
                p.y += (ty - p.y) * min(1f, dt * 2.6f)
            }
            pellets.removeAll { abs(it.x - width / 2f) < 22f * density && abs(it.y - height * 0.56f) < 26f * density }
            hop += hopV * dt * 60f
            hopV += 7.6f * dt
            if (hop > 0f) {
                hop = 0f
                hopV = 0f
            }
        }
    }

    private fun beginShrink() {
        if (shrinking) return
        shrinking = true
        shrink.animateTo(1f, stiffness = 230f, damping = 0.82f)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (event.actionMasked == MotionEvent.ACTION_DOWN) {
            if (elapsed > 0.35f) beginShrink()
            return true
        }
        return true
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        val s = shrink.value
        val appear = pop.value

        // scrim
        bgPaint.shader = null
        bgPaint.color = Skin.withAlpha(0xFF07070A.toInt(), 0.82f + 0.18f * appear)
        canvas.drawRect(0f, 0f, w, h, bgPaint)

        canvas.save()
        val pivotX = if (targetX > 0) targetX else w / 2f
        val pivotY = if (targetY > 0) targetY else 24f * density
        val scale = 1f - 0.93f * s
        canvas.scale(scale, scale, pivotX, pivotY)
        canvas.translate((pivotX - pivotX), 0f)
        val overallAlpha = (1f - s * 1.02f).coerceIn(0f, 1f)

        canvas.saveLayerAlpha(0f, 0f, w, h, (overallAlpha * 255).toInt())
        when (theme) {
            "orbit" -> drawOrbit(canvas, w, h, appear)
            "pet" -> drawPet(canvas, w, h, appear)
            else -> drawLiquid(canvas, w, h, appear)
        }
        canvas.restore()
        canvas.restore()

        // the ring we are shrinking into, popping under the drop
        if (s > 0.05f) {
            linePaint.strokeWidth = 2.5f * density
            linePaint.color = Skin.withAlpha(accent, (1f - s) * 0.9f)
            canvas.drawCircle(pivotX, pivotY, targetR * (0.6f + s * 1.6f), linePaint)
        }

        if (!shrinking) {
            labelPaint.textSize = 9.5f * density
            labelPaint.color = Skin.withAlpha(Skin.MUTED, 0.65f * appear)
            labelPaint.letterSpacing = 0.18f
            canvas.drawText("TAP TO DISMISS", w / 2f, h - 42f * density, labelPaint)
            labelPaint.letterSpacing = 0.04f
        }
    }

    /* ---------------------------- NEON LIQUID ---------------------------- */
    private fun drawLiquid(canvas: Canvas, w: Float, h: Float, appear: Float) {
        val level = (0.18f + 0.72f * (pct / 100f)) * appear
        val surf = h * (1f - level)
        val amp = (10f + 16f * prefs.intensity) * density * (if (prefs.reducedMotion) 0.3f else 1f)

        // ambient glow behind the tide
        bgPaint.shader = RadialGradient(
            w / 2f, surf, max(w, h) * 0.8f,
            intArrayOf(Skin.withAlpha(Skin.LIME, 0.20f * appear), Skin.withAlpha(Skin.CYAN, 0.05f), 0x00000000),
            floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP
        )
        canvas.drawRect(0f, 0f, w, h, bgPaint)
        bgPaint.shader = null

        wavePath.reset()
        wavePath.moveTo(0f, h)
        wavePath.lineTo(0f, surf + sin(phase * 2.1f + slosh * 6f) * amp)
        var x = 0f
        while (x <= w) {
            val k = x / w
            val y = surf +
                sin(phase * 2.1f + k * 4.4f + slosh * 9f) * amp +
                sin(phase * 3.4f - k * 7.1f) * amp * 0.32f
            wavePath.lineTo(x, y)
            x += 6f
        }
        wavePath.lineTo(w, h)
        wavePath.close()

        fillPaint.shader = LinearGradient(
            0f, surf, 0f, h,
            intArrayOf(Skin.withAlpha(Skin.LIME, 0.95f * appear), Skin.withAlpha(Skin.CYAN, 0.55f * appear), Skin.withAlpha(Skin.CYAN, 0.10f * appear)),
            floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP
        )
        canvas.drawPath(wavePath, fillPaint)
        fillPaint.shader = null

        // surface hairline
        linePaint.strokeWidth = 2f * density
        linePaint.color = Skin.withAlpha(0xFFF3FFD8.toInt(), 0.9f * appear)
        var px = 0f
        var first = true
        val p = Path()
        while (px <= w) {
            val k = px / w
            val y = surf + sin(phase * 2.1f + k * 4.4f + slosh * 9f) * amp
            if (first) {
                p.moveTo(px, y); first = false
            } else p.lineTo(px, y)
            px += 6f
        }
        canvas.drawPath(p, linePaint)

        // bubbles rising
        motes.forEachIndexed { i, m ->
            val bx = w * ((i * 0.137f + 0.05f) % 1f) + sin(phase * 1.6f + i) * 8f * density + slosh * 26f * density
            val speed = 30f + (i % 5) * 22f
            val by = h - ((phase * speed + i * 90f) % (h - surf + 1f))
            if (by > surf + 6f) {
                dotPaint.color = Skin.withAlpha(0xFFF3FFD8.toInt(), m.a * 0.5f * appear)
                canvas.drawCircle(bx, by, m.r, dotPaint)
            }
        }

        // big % and microcopy
        val pulse = 1f + sin(phase * 2.6f) * 0.015f * prefs.intensity
        textPaint.textSize = min(w, h) * 0.26f * pulse
        textPaint.color = Skin.TEXT
        canvas.drawText("$pct", w / 2f, h * 0.46f, textPaint)
        labelPaint.textSize = min(w, h) * 0.045f
        labelPaint.color = Skin.LIME
        labelPaint.letterSpacing = 0.2f
        canvas.drawText("% JUICE", w / 2f, h * 0.46f + min(w, h) * 0.085f, labelPaint)
        titlePaint.textSize = min(w, h) * 0.058f
        titlePaint.color = Skin.withAlpha(Skin.TEXT, 0.86f)
        canvas.drawText("pouring in", w / 2f, h * 0.30f, titlePaint)
        labelPaint.letterSpacing = 0.04f
    }

    /* ----------------------------- ORBIT RING ---------------------------- */
    private fun drawOrbit(canvas: Canvas, w: Float, h: Float, appear: Float) {
        val cx = w / 2f
        val cy = h * 0.45f
        val r = min(w, h) * 0.26f
        val color = Skin.levelColor(pct)

        bgPaint.shader = RadialGradient(
            cx, cy, r * 2.6f,
            intArrayOf(Skin.withAlpha(color, 0.18f * appear), 0x00000000),
            floatArrayOf(0f, 1f), Shader.TileMode.CLAMP
        )
        canvas.drawRect(0f, 0f, w, h, bgPaint)
        bgPaint.shader = null

        linePaint.strokeWidth = 10f * density
        linePaint.color = Skin.withAlpha(Skin.LINE, appear)
        canvas.drawCircle(cx, cy, r, linePaint)

        val sweep = 360f * (pct / 100f)
        linePaint.strokeWidth = 10f * density
        linePaint.color = Skin.withAlpha(color, 0.16f * appear)
        canvas.drawArc(rect.apply { set(cx - r, cy - r, cx + r, cy + r) }, -90f, sweep, false, linePaint)
        linePaint.strokeWidth = 7f * density
        linePaint.color = Skin.withAlpha(color, appear)
        canvas.drawArc(rect.apply { set(cx - r, cy - r, cx + r, cy + r) }, -90f, sweep, false, linePaint)

        // particles orbiting
        motes.forEachIndexed { i, m ->
            val a = phase * (0.4f + (i % 9) * 0.11f) + i * 0.61f
            val rr = r * (1.06f + ((i % 6) * 0.075f)) + sin(phase * 1.7f + i) * 4f * density
            val x = cx + cos(a) * rr
            val y = cy + sin(a) * rr * 0.98f
            val c = when {
                m.hue > 0.66f -> Skin.CYAN
                m.hue > 0.33f -> Skin.LIME
                else -> Skin.TEXT
            }
            dotPaint.color = Skin.withAlpha(c, m.a * appear * (0.5f + 0.5f * abs(sin(a))))
            canvas.drawCircle(x, y, m.r, dotPaint)
        }

        textPaint.textSize = r * 0.62f
        textPaint.color = Skin.TEXT
        canvas.drawText("$pct", cx, cy + r * 0.20f, textPaint)
        labelPaint.textSize = 11f * density
        labelPaint.color = color
        labelPaint.letterSpacing = 0.2f
        canvas.drawText("CHARGE", cx, cy + r * 0.52f, labelPaint)
        titlePaint.textSize = min(w, h) * 0.05f
        titlePaint.color = Skin.withAlpha(Skin.TEXT, 0.8f)
        canvas.drawText("orbit locked", cx, cy - r * 2.2f, titlePaint)
        labelPaint.letterSpacing = 0.04f

        // 100% sparkle burst
        if (pct >= 100) {
            dotPaint.color = Skin.withAlpha(Skin.LIME, appear)
            for (i in 0 until 8) {
                val a = phase * 1.2f + i * 0.785f
                starAt(canvas, cx + cos(a) * r * 1.35f, cy + sin(a) * r * 1.35f, (3f + 3f * abs(sin(phase * 3f + i))) * density, dotPaint)
            }
        }
    }

    /* ------------------------------ PIXEL PET ---------------------------- */
    private fun drawPet(canvas: Canvas, w: Float, h: Float, appear: Float) {
        val cx = w / 2f
        val baseY = h * 0.56f
        val cell = min(w, h) * 0.034f
        val grid = PET.size
        val petW = grid * cell
        val ox = cx - petW / 2f
        val oy = baseY - (grid * cell) / 2f + hop * 22f * density + sin(phase * 3.1f) * 2f * density
        val color = Skin.levelColor(pct)
        val celebrating = pct >= 100

        bgPaint.shader = RadialGradient(
            cx, baseY + cell * 8f, w * 0.62f,
            intArrayOf(Skin.withAlpha(Skin.PINK, 0.16f * appear), 0x00000000),
            floatArrayOf(0f, 1f), Shader.TileMode.CLAMP
        )
        canvas.drawRect(0f, 0f, w, h, bgPaint)
        bgPaint.shader = null

        // floor shadow
        dotPaint.color = Skin.withAlpha(0xFF000000.toInt(), 0.55f * appear)
        canvas.drawOval(rect.apply { set(cx - petW * 0.34f, baseY + (grid * cell) / 2f + 6f, cx + petW * 0.34f, baseY + (grid * cell) / 2f + 6f + cell * 2.2f) }, dotPaint)

        val blink = phase % 3.4f > 3.22f
        for (ry in 0 until grid) {
            val row = PET[ry]
            for (rx in row.indices) {
                val ch = row[rx]
                if (ch == '.') continue
                val fill = when (ch) {
                    '#' -> if (celebrating && sin(phase * 16f + rx * 0.6f + ry * 0.4f) > 0f) Skin.LIME else Skin.TEXT
                    ':' -> Skin.LIME
                    '+' -> Skin.withAlpha(Skin.PINK, 0.55f)
                    'v' -> if (celebrating) Skin.PINK else Skin.BG
                    '*' -> Skin.LIME
                    'o' -> if (blink) Skin.LINE else Skin.BG
                    'p' -> if (blink) Skin.LINE else color
                    else -> Skin.LINE
                }
                dotPaint.color = Skin.withAlpha(fill, appear)
                canvas.drawRect(
                    ox + rx * cell + 0.5f, oy + ry * cell + 0.5f,
                    ox + (rx + 1) * cell - 0.5f, oy + (ry + 1) * cell - 0.5f, dotPaint
                )
            }
        }

        // pellets
        pellets.forEach { p ->
            dotPaint.color = Skin.withAlpha(Skin.CYAN, appear)
            starAt(canvas, p.x, p.y, 5f * density, dotPaint)
        }

        // energy meter
        val barW = w * 0.5f
        val barX = cx - barW / 2f
        val barY = h * 0.78f
        dotPaint.color = Skin.withAlpha(Skin.LINE, appear)
        canvas.drawRoundRect(rect.apply { set(barX, barY, barX + barW, barY + 6f * density) }, 3f * density, 3f * density, dotPaint)
        dotPaint.color = Skin.withAlpha(color, appear)
        canvas.drawRoundRect(rect.apply { set(barX, barY, barX + barW * (pct / 100f), barY + 6f * density) }, 3f * density, 3f * density, dotPaint)
        labelPaint.textSize = 10f * density
        labelPaint.color = Skin.withAlpha(Skin.MUTED, appear)
        canvas.drawText("${pct}% FED", cx, barY + 26f * density, labelPaint)

        titlePaint.textSize = min(w, h) * 0.052f
        titlePaint.color = Skin.withAlpha(Skin.TEXT, 0.86f)
        val msg = if (celebrating) "PIP IS FULL" else "pip says nom"
        canvas.drawText(msg, cx, h * 0.34f, titlePaint)
    }

    private fun starAt(canvas: Canvas, x: Float, y: Float, s: Float, paint: Paint) {
        val path = Path()
        for (i in 0 until 8) {
            val a = (i / 8f) * Math.PI.toFloat() * 2f
            val rr = if (i % 2 == 0) s else s * 0.32f
            val px = x + cos(a) * rr
            val py = y + sin(a) * rr
            if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
        }
        path.close()
        canvas.drawPath(path, paint)
    }

    companion object {
        /** Original 14x14 creature grid: '#' body, 'o' eye, 'p' pupil, '*' bulb, 'v' mouth, '+' cheek. */
        val PET = arrayOf(
            "..............",
            "......*.......",
            "......#.......",
            "......#.......",
            "...#########..",
            "..#o##...##o#.",
            "..#op#...#op#.",
            "..#o##...##o#.",
            "..####vvv####.",
            "..##+#####+##.",
            "..###########.",
            "...###...###..",
            "..##.......##.",
            ".............."
        )
    }
}
