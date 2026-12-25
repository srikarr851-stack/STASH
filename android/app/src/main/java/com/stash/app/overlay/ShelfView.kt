package com.stash.app.overlay

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.os.SystemClock
import android.text.Editable
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import android.text.TextWatcher
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.content.FileProvider
import com.stash.app.Skin
import com.stash.app.StashPrefs
import com.stash.app.StashStore
import com.stash.app.ui.SpringValue
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * STASH — the native edge shelf.
 *
 * Everything is a Canvas: scrim, panel, cards, cascade springs, swipe-to-delete
 * and the particle crumple. A single EditText is overlaid on the canvas for
 * search (a canvas cannot summon the IME on its own).
 */
/** Panel geometry in screen pixels. */
class ShelfGeometry(val w: Float, val h: Float, val searchRect: RectF)

@SuppressLint("ViewConstructor")
class ShelfView(
    context: Context,
    private val prefs: StashPrefs,
    private val store: StashStore,
    private val side: String,
    private val onClose: () -> Unit,
    private val onHaptic: (String) -> Unit,
    private val onShare: (String) -> Unit,
    private val onAddViaApp: () -> Unit
) : FrameLayout(context) {

    private val density = resources.displayMetrics.density
    private fun dp(v: Float) = v * density

    private val board = Board(context)
    private val search: EditText = EditText(context)

    private var items: MutableList<JSONObject> = mutableListOf()
    private var query = ""
    private var scroll = 0f
    private var scrollVel = 0f
    private var cardSprings = ArrayList<SpringValue>()
    private var swipe = SpringValue(0f, stiffness = 420f, damping = 0.8f) { board.invalidate() }
    private var swipeId: String? = null
    private var swipeDx = 0f
    private val slide = SpringValue(0f, stiffness = 280f, damping = 0.82f) { board.invalidate() }
    private var closing = false

    private class Crumple(var x: Float, var y: Float, var vx: Float, var vy: Float, var life: Float, var size: Float, var color: Int)

    private val crumbles = ArrayList<Crumple>()
    private var pendingUndo: JSONObject? = null
    private var undoUntil = 0L

    init {
        setWillNotDraw(false)
        addView(board, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        search.apply {
            setBackgroundColor(0x00000000)
            setTextColor(Skin.TEXT)
            setHintTextColor(Skin.MUTED_2)
            hint = "search the shelf"
            typeface = Skin.mono(context)
            textSize = 12.5f
            isSingleLine = true
            setPadding(dp(10f).toInt(), 0, dp(8f).toInt(), 0)
            imeOptions = EditorInfo.IME_ACTION_SEARCH or EditorInfo.IME_FLAG_NO_EXTRACT_UI
            visibility = GONE
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) = Unit
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) = Unit
                override fun afterTextChanged(s: Editable?) {
                    query = s?.toString().orEmpty()
                    board.rebuild()
                }
            })
            setOnEditorActionListener { _, actionId, _ ->
                if (actionId == EditorInfo.IME_ACTION_SEARCH) hideKeyboard()
                true
            }
        }
        addView(search, LayoutParams(dp(180f).toInt(), dp(32f).toInt()))
        isFocusableInTouchMode = true
        requestFocus()
    }

    fun open() {
        reload()
        slide.snapTo(0f)
        slide.animateTo(1f, stiffness = 300f, damping = 0.78f)
        board.invalidate()
        isFocusableInTouchMode = true
        requestFocus()
    }

    fun close() {
        if (closing) return
        closing = true
        hideKeyboard()
        search.visibility = GONE
        slide.animateTo(0f, stiffness = 360f, damping = 0.92f)
        postDelayed({
            if (isAttachedToWindow) onClose()
        }, 240)
    }

    fun reload() {
        items = store.all()
        board.rebuild()
    }

    private fun hideKeyboard() {
        val imm = context.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
        imm?.hideSoftInputFromWindow(windowToken, 0)
        search.clearFocus()
    }

    private fun showKeyboard() {
        search.visibility = VISIBLE
        search.requestFocus()
        search.post {
            val imm = context.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
            imm?.showSoftInput(search, InputMethodManager.SHOW_IMPLICIT)
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) {
            if (search.visibility == VISIBLE) {
                search.visibility = GONE
                search.setText("")
                hideKeyboard()
            } else {
                close()
            }
            return true
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onDetachedFromWindow() {
        board.stopLoop()
        cardSprings.forEach { it.stop() }
        slide.stop()
        swipe.stop()
        super.onDetachedFromWindow()
    }

    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
        super.onLayout(changed, l, t, r, b)
        val g = board.geometry()
        val lp = search.layoutParams as LayoutParams
        lp.leftMargin = g.searchRect.left.roundToInt() + 2
        lp.topMargin = g.searchRect.top.roundToInt() + (g.searchRect.height() - dp(32f)).roundToInt() / 2
        lp.width = max(dp(80f), g.searchRect.width() - dp(4f)).roundToInt()
        lp.height = dp(32f).roundToInt()
        search.layoutParams = lp
    }

    fun onBackPressed(): Boolean {
        if (search.visibility == VISIBLE) {
            search.visibility = GONE
            search.setText("")
            hideKeyboard()
            return true
        }
        close()
        return true
    }

    /* ===================================================================== */
    private inner class Board(ctx: Context) : View(ctx) {

        private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
        private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
        private val title = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Skin.sans(context)
            textSize = dp(21f)
            color = Skin.TEXT
        }
        private val mono = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Skin.mono(context)
            textSize = dp(9.5f)
            color = Skin.MUTED_2
            letterSpacing = 0.12f
        }
        private val body = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Skin.sans(context)
            textSize = dp(13.5f)
            color = Skin.TEXT
        }
        private val urlPaint = TextPaint(body).apply {
            typeface = Skin.mono(context)
            textSize = dp(11.5f)
            color = Skin.CYAN
        }
        private val mark = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Skin.monoBold(context)
            textSize = dp(13f)
            textAlign = Paint.Align.CENTER
        }
        private val cardRect = RectF()
        private val panelRect = RectF()
        private val searchRect = RectF()
        private val closeRect = RectF()
        private val addRect = RectF()
        private val undoRect = RectF()
        private val path = Path()
        private val bitmaps = HashMap<String, Bitmap?>()

        private var visible: MutableList<JSONObject> = mutableListOf()
        private var listTop = 0f
        private var listBottom = 0f
        private var cardH = 0f
        private var cardGap = 0f

        private val ticker = object : Runnable {
            override fun run() {
                if (!isAttachedToWindow) return
                var need = false
                if (abs(scrollVel) > 4f) {
                    scroll += scrollVel * 0.016f
                    scrollVel *= 0.90f
                    clampScroll()
                    need = true
                }
                if (crumbles.isNotEmpty()) {
                    crumbles.forEach {
                        it.life -= 0.016f
                        it.vy += 26f * density * 0.016f * 60f
                        it.x += it.vx * 0.016f
                        it.y += it.vy * 0.016f
                    }
                    crumbles.removeAll { it.life <= 0f }
                    need = true
                }
                if (pendingUndo != null && SystemClock.uptimeMillis() > undoUntil) {
                    pendingUndo = null
                    need = true
                }
                if (need) invalidate()
                postOnAnimation(this)
            }
        }

        fun startLoop() {
            removeCallbacks(ticker)
            postOnAnimation(ticker)
        }

        fun stopLoop() {
            removeCallbacks(ticker)
        }

        override fun onAttachedToWindow() {
            super.onAttachedToWindow()
            startLoop()
        }

        override fun onDetachedFromWindow() {
            stopLoop()
            super.onDetachedFromWindow()
        }

        fun rebuild() {
            val q = query.trim().lowercase()
            visible = items
                .filter { it.optString("type") != "image" || true }
                .filter {
                    if (q.isEmpty()) true
                    else (it.optString("text") + " " + it.optString("url")).lowercase().contains(q)
                }
                .sortedWith(compareByDescending<JSONObject> { it.optBoolean("pinned") }.thenByDescending { it.optLong("createdAt") })
                .toMutableList()
            cardSprings.forEach { it.stop() }
            cardSprings = ArrayList()
            visible.forEachIndexed { i, _ ->
                val s = SpringValue(0f, stiffness = 320f, damping = 0.68f) { invalidate() }
                cardSprings.add(s)
                postDelayed({ if (isAttachedToWindow) s.animateTo(1f, stiffness = 320f, damping = 0.68f) }, (i * 42L).coerceAtMost(420L) + 60L)
            }
            scroll = 0f
            scrollVel = 0f
            invalidate()
        }

        override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
            super.onSizeChanged(w, h, ow, oh)
            requestLayout()
        }

        fun geometry(): ShelfGeometry {
            val w = width.toFloat().let { if (it <= 0f) resources.displayMetrics.widthPixels.toFloat() else it }
            val h = height.toFloat().let { if (it <= 0f) resources.displayMetrics.heightPixels.toFloat() else it }
            val panelW = min(w * 0.88f, dp(404f))
            val margin = dp(8f)
            val left = if (side == "right") w - panelW - margin else margin
            panelRect.set(left, dp(10f), left + panelW, h - dp(10f))
            closeRect.set(panelRect.right - dp(46f), panelRect.top + dp(14f), panelRect.right - dp(14f), panelRect.top + dp(46f))
            searchRect.set(panelRect.left + dp(14f), panelRect.top + dp(56f), panelRect.right - dp(104f), panelRect.top + dp(92f))
            addRect.set(panelRect.right - dp(96f), panelRect.top + dp(56f), panelRect.right - dp(14f), panelRect.top + dp(92f))
            listTop = panelRect.top + dp(108f)
            listBottom = panelRect.bottom - dp(18f)
            cardH = dp(74f)
            cardGap = dp(9f)
            undoRect.set(panelRect.left + dp(16f), panelRect.bottom - dp(60f), panelRect.right - dp(16f), panelRect.bottom - dp(18f))
            return ShelfGeometry(w, h, RectF(searchRect))
        }

        private fun contentHeight(): Float = visible.size * (cardH + cardGap)

        private fun clampScroll() {
            val maxScroll = max(0f, contentHeight() - (listBottom - listTop) + cardGap)
            if (scroll < 0f) {
                scroll *= 0.62f
                if (abs(scroll) < 0.5f) scroll = 0f
            } else if (scroll > maxScroll) {
                scroll = maxScroll + (scroll - maxScroll) * 0.62f
            }
        }

        private fun cardTop(index: Int): Float = listTop + index * (cardH + cardGap) - scroll

        private fun indexAt(y: Float): Int {
            if (y < listTop || y > listBottom) return -1
            val raw = (y - listTop + scroll) / (cardH + cardGap)
            val i = raw.toInt()
            if (i !in visible.indices) return -1
            val offsetInCard = (y - listTop + scroll) - i * (cardH + cardGap)
            return if (offsetInCard <= cardH) i else -1
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            if (width == 0 || height == 0) return
            val g = geometry()
            val w = g.w
            val h = g.h
            val slideV = slide.value.coerceIn(0f, 1.15f)
            val alpha = slideV.coerceIn(0f, 1f)
            val dir = if (side == "right") 1f else -1f
            val panelOffset = (1f - slideV) * (panelRect.width() + dp(30f)) * dir

            // scrim
            fill.shader = null
            fill.color = Skin.withAlpha(0xFF000000.toInt(), 0.62f * alpha)
            canvas.drawRect(0f, 0f, w, h, fill)

            canvas.save()
            canvas.translate(panelOffset, 0f)

            // panel
            fill.color = Skin.PANEL
            canvas.drawRoundRect(panelRect, dp(26f), dp(26f), fill)
            fill.shader = LinearGradient(
                panelRect.left, panelRect.top, panelRect.left, panelRect.top + dp(220f),
                Skin.PANEL_2, Skin.PANEL, Shader.TileMode.CLAMP
            )
            canvas.drawRoundRect(panelRect, dp(26f), dp(26f), fill)
            fill.shader = null
            stroke.strokeWidth = 1f
            stroke.color = Skin.withAlpha(Skin.LINE, alpha)
            canvas.drawRoundRect(panelRect, dp(26f), dp(26f), stroke)

            // header
            canvas.drawText("STASH", panelRect.left + dp(18f), panelRect.top + dp(40f), title)
            mono.color = Skin.withAlpha(Skin.MUTED, alpha)
            val countText = "${visible.size} THING${if (visible.size == 1) "" else "S"} · ON DEVICE"
            canvas.drawText(countText, panelRect.left + dp(19f), panelRect.top + dp(48f) + dp(8f), mono)

            // close
            stroke.strokeWidth = 1.4f * density
            stroke.color = Skin.withAlpha(Skin.MUTED, alpha)
            val cx = closeRect.centerX()
            val cy = closeRect.centerY()
            fill.color = Skin.withAlpha(Skin.PANEL_3, 0.8f * alpha)
            canvas.drawCircle(cx, cy, dp(15f), fill)
            canvas.drawLine(cx - dp(4.5f), cy - dp(4.5f), cx + dp(4.5f), cy + dp(4.5f), stroke)
            canvas.drawLine(cx + dp(4.5f), cy - dp(4.5f), cx - dp(4.5f), cy + dp(4.5f), stroke)

            // search field
            fill.color = Skin.withAlpha(0xFF101014.toInt(), 0.95f * alpha)
            canvas.drawRoundRect(searchRect, dp(11f), dp(11f), fill)
            stroke.color = Skin.withAlpha(Skin.LINE, alpha)
            stroke.strokeWidth = 1f
            canvas.drawRoundRect(searchRect, dp(11f), dp(11f), stroke)
            if (search.visibility != VISIBLE) {
                mono.color = Skin.withAlpha(Skin.MUTED_2, alpha)
                canvas.drawText("SEARCH", searchRect.left + dp(12f), searchRect.centerY() + dp(3.5f), mono)
            }

            // add chip
            fill.color = Skin.withAlpha(Skin.LIME, 0.92f * alpha)
            canvas.drawRoundRect(addRect, dp(11f), dp(11f), fill)
            mark.color = Skin.withAlpha(0xFF101008.toInt(), alpha)
            mark.textAlign = Paint.Align.CENTER
            canvas.drawText("+ ADD", addRect.centerX(), addRect.centerY() + dp(4f), mark)

            // cards clipped to list area
            canvas.save()
            canvas.clipRect(panelRect.left, listTop - dp(4f), panelRect.right, listBottom)
            visible.forEachIndexed { i, item ->
                val top = cardTop(i)
                if (top > listBottom + cardH || top + cardH < listTop - cardH) return@forEachIndexed
                drawCard(canvas, item, i, top, alpha)
            }
            canvas.restore()

            // scroll indicator
            val maxScroll = max(0f, contentHeight() - (listBottom - listTop) + cardGap)
            if (maxScroll > dp(4f)) {
                val trackTop = listTop
                val trackH = listBottom - listTop
                val ratio = (listBottom - listTop) / maxOf(contentHeight(), 1f)
                val barH = max(dp(24f), trackH * ratio)
                val barTop = trackTop + (trackH - barH) * (scroll / maxScroll).coerceIn(0f, 1f)
                fill.color = Skin.withAlpha(Skin.LINE, 0.9f * alpha)
                canvas.drawRoundRect(panelRect.right - dp(6f), barTop, panelRect.right - dp(4f), barTop + barH, dp(2f), dp(2f), fill)
            }

            // empty state
            if (visible.isEmpty()) {
                mono.color = Skin.withAlpha(Skin.MUTED_2, alpha)
                mark.color = Skin.withAlpha(Skin.MUTED, alpha)
                mark.textSize = dp(28f)
                canvas.drawText(if (query.isEmpty()) "🗂" else "🔍", panelRect.centerX(), listTop + dp(80f), mark)
                mark.textSize = dp(12f)
                canvas.drawText(if (query.isEmpty()) "nothing stashed yet" else "no matches", panelRect.centerX(), listTop + dp(112f), mark)
                mono.textAlign = Paint.Align.CENTER
                canvas.drawText("share into stash, or tap + ADD", panelRect.centerX(), listTop + dp(132f), mono)
                mono.textAlign = Paint.Align.LEFT
            }

            // undo bar
            pendingUndo?.let {
                fill.color = Skin.withAlpha(0xFF232329.toInt(), 0.98f * alpha)
                canvas.drawRoundRect(undoRect, dp(14f), dp(14f), fill)
                stroke.color = Skin.withAlpha(Skin.PINK, 0.5f * alpha)
                stroke.strokeWidth = 1f
                canvas.drawRoundRect(undoRect, dp(14f), dp(14f), stroke)
                mono.color = Skin.withAlpha(Skin.MUTED, alpha)
                mono.textAlign = Paint.Align.LEFT
                canvas.drawText("DELETED · TAP TO UNDO", undoRect.left + dp(14f), undoRect.centerY() + dp(3.5f), mono)
            }

            // particles
            crumbles.forEach { p ->
                fill.color = Skin.withAlpha(p.color, p.life.coerceIn(0f, 1f))
                canvas.drawRect(p.x, p.y, p.x + p.size, p.y + p.size * 1.4f, fill)
            }

            canvas.restore()
        }

        private fun drawCard(canvas: Canvas, item: JSONObject, index: Int, top: Float, alpha: Float) {
            val s = cardSprings.getOrNull(index)?.value ?: 1f
            val anim = (0.86f + 0.14f * s).coerceIn(0.7f, 1.08f)
            val id = item.optString("id")
            val dragging = swipeId == id
            val dx = if (dragging) swipeDx else 0f
            val a = alpha * ((s - 0.15f) / 0.85f).coerceIn(0f, 1f)

            cardRect.set(
                panelRect.left + dp(14f) + (1f - s) * dp(18f),
                top,
                panelRect.right - dp(14f),
                top + cardH
            )
            cardRect.offset(dx, 0f)

            canvas.save()
            canvas.translate((1f - s) * dp(-26f) * (if (side == "right") -1f else 1f), 0f)

            // delete affordance underneath
            if (dragging && dx < 0) {
                fill.color = Skin.withAlpha(Skin.PINK, (min(1f, -dx / dp(120f))) * 0.22f * alpha)
                canvas.drawRoundRect(cardRect, dp(18f), dp(18f), fill)
                if (-dx > dp(88f)) {
                    mono.color = Skin.withAlpha(Skin.PINK, alpha)
                    mono.textAlign = Paint.Align.RIGHT
                    canvas.drawText("RELEASE", cardRect.right - dp(14f), cardRect.centerY() + dp(3.5f), mono)
                    mono.textAlign = Paint.Align.LEFT
                }
            }

            fill.color = Skin.withAlpha(Skin.PANEL_2, 0.98f * a)
            canvas.drawRoundRect(cardRect, dp(18f), dp(18f), fill)
            stroke.strokeWidth = 1f
            stroke.color = Skin.withAlpha(if (item.optBoolean("pinned")) 0xFF3B3B46.toInt() else Skin.LINE, a)
            canvas.drawRoundRect(cardRect, dp(18f), dp(18f), stroke)

            val type = item.optString("type")
            val accent = when (type) {
                "link" -> Skin.CYAN
                "image" -> Skin.PINK
                else -> Skin.LIME
            }

            // type mark or thumbnail
            val thumbName = item.optString("image")
            if (type == "image" && thumbName.isNotEmpty()) {
                val bmp = bitmaps.getOrPut(thumbName) { store.bitmapFor(thumbName, 240) }
                if (bmp != null) {
                    val r = RectF(cardRect.left + dp(12f), cardRect.top + dp(13f), cardRect.left + dp(60f), cardRect.top + dp(61f))
                    path.reset()
                    path.addRoundRect(r, dp(10f), dp(10f), Path.Direction.CW)
                    canvas.save()
                    canvas.clipPath(path)
                    fill.setAlpha((a * 255).toInt().coerceIn(0, 255))
                    canvas.drawBitmap(bmp, null, r, fill)
                    fill.setAlpha(255)
                    canvas.restore()
                    stroke.color = Skin.withAlpha(Skin.LINE, a)
                    canvas.drawRoundRect(r, dp(10f), dp(10f), stroke)
                }
            } else {
                val r = RectF(cardRect.left + dp(12f), cardRect.top + dp(13f), cardRect.left + dp(60f), cardRect.top + dp(61f))
                fill.color = Skin.withAlpha(0xFF121217.toInt(), a)
                canvas.drawRoundRect(r, dp(10f), dp(10f), fill)
                stroke.color = Skin.withAlpha(accent, 0.42f * a)
                stroke.strokeWidth = 1f
                canvas.drawRoundRect(r, dp(10f), dp(10f), stroke)
                mark.color = Skin.withAlpha(accent, a)
                mark.textSize = dp(14f)
                canvas.drawText(
                    when (type) { "link" -> "↗"; "image" -> "▣"; else -> "T" },
                    r.centerX(), r.centerY() + dp(5f), mark
                )
            }

            // text block
            val textLeft = cardRect.left + dp(72f)
            val textRight = cardRect.right - dp(46f)
            val label = if (type == "link") item.optString("url").ifEmpty { item.optString("text") } else item.optString("text")
            val paint = if (type == "link") urlPaint else body
            paint.color = Skin.withAlpha(if (type == "link") Skin.CYAN else Skin.TEXT, a)
            val layout = StaticLayout.Builder
                .obtain(label.ifEmpty { "(empty)" }, 0, label.ifEmpty { "(empty)" }.length, paint, max(1, (textRight - textLeft).toInt()))
                .setMaxLines(if (type == "link") 1 else 2)
                .setEllipsize(TextUtils.TruncateAt.END)
                .setLineSpacing(0f, 1.06f)
                .build()
            canvas.save()
            canvas.translate(textLeft, cardRect.top + dp(15f))
            layout.draw(canvas)
            canvas.restore()

            // meta line
            val metaY = cardRect.top + dp(15f) + layout.height + dp(9f)
            mono.color = Skin.withAlpha(Skin.MUTED_2, a)
            mono.textAlign = Paint.Align.LEFT
            val age = ageLabel(item.optLong("createdAt"))
            canvas.drawText("${type.uppercase()} · $age${if (item.optBoolean("pinned")) " · PINNED" else ""}", textLeft, metaY, mono)

            // pin chip
            val pinX = cardRect.right - dp(26f)
            val pinY = cardRect.top + dp(26f)
            if (item.optBoolean("pinned")) {
                fill.color = Skin.withAlpha(Skin.LIME, 0.14f * a)
                canvas.drawCircle(pinX, pinY, dp(12f), fill)
                mark.color = Skin.withAlpha(Skin.LIME, a)
            } else {
                mark.color = Skin.withAlpha(Skin.MUTED_2, a)
            }
            drawStar(canvas, pinX, pinY, dp(6.5f), mark)

            canvas.restore()
        }

        private fun drawStar(canvas: Canvas, x: Float, y: Float, r: Float, paint: Paint) {
            val p = Path()
            for (i in 0 until 10) {
                val ang = (-90f + i * 36f) * Math.PI.toFloat() / 180f
                val rad = if (i % 2 == 0) r else r * 0.44f
                val px = x + kotlin.math.cos(ang) * rad
                val py = y + kotlin.math.sin(ang) * rad
                if (i == 0) p.moveTo(px, py) else p.lineTo(px, py)
            }
            p.close()
            canvas.drawPath(p, paint)
        }

        private fun ageLabel(ts: Long): String {
            val d = max(1L, (System.currentTimeMillis() - ts) / 1000)
            return when {
                d < 60 -> "${d}S AGO"
                d < 3600 -> "${d / 60}M AGO"
                d < 86400 -> "${d / 3600}H AGO"
                else -> "${d / 86400}D AGO"
            }
        }

        /* ----------------------------- gestures ---------------------------- */
        private var downX = 0f
        private var downY = 0f
        private var lastY = 0f
        private var downTime = 0L
        private var axis: Int = 0 // 0 none, 1 vertical, 2 horizontal
        private var pressedIndex = -1
        private var longPressPosted = false
        private val longPress = Runnable {
            longPressPosted = false
            val item = visible.getOrNull(pressedIndex) ?: return@Runnable
            startDrag(item)
        }

        private fun startDrag(item: JSONObject) {
            onHaptic("snap")
            val name = item.optString("image")
            val text = item.optString("text").ifEmpty { item.optString("url") }
            runCatching {
                if (name.isNotEmpty()) {
                    val f = store.imageFile(name) ?: return@runCatching
                    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", f)
                    val data = ClipData.newUri(context.contentResolver, "stash image", uri)
                    startDragAndDrop(data, DragShadowBuilder(this), null, DRAG_FLAG_GLOBAL or DRAG_FLAG_GLOBAL_URI_READ)
                } else {
                    val data = ClipData.newPlainText("stash text", text)
                    startDragAndDrop(data, DragShadowBuilder(this), null, DRAG_FLAG_GLOBAL)
                }
                Toast.makeText(context, "Drop it into another app", Toast.LENGTH_SHORT).show()
            }.onFailure {
                onShare(item.optString("id"))
            }
        }

        private fun copyItem(item: JSONObject) {
            val label = if (item.optString("type") == "link") item.optString("url") else item.optString("text")
            if (item.optString("type") == "image") {
                onShare(item.optString("id"))
                return
            }
            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
            cm?.setPrimaryClip(ClipData.newPlainText("stash", label))
            onHaptic("snap")
            Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
            invalidate()
        }

        private fun togglePin(item: JSONObject) {
            val id = item.optString("id")
            val pinned = !item.optBoolean("pinned")
            store.setPinned(id, pinned)
            onHaptic("snap")
            reload()
            Toast.makeText(context, if (pinned) "Pinned" else "Unpinned", Toast.LENGTH_SHORT).show()
        }

        private fun deleteItem(item: JSONObject) {
            val id = item.optString("id")
            onHaptic("delete")
            val idx = visible.indexOfFirst { it.optString("id") == id }
            val top = if (idx >= 0) cardTop(idx) else listTop
            val cy = (top + cardH / 2f).coerceIn(listTop, listBottom)
            for (i in 0 until 26) {
                crumbles.add(
                    Crumple(
                        panelRect.left + dp(20f) + (Math.random() * (panelRect.width() - dp(40f))).toFloat(),
                        cy + ((Math.random() - 0.5) * cardH).toFloat(),
                        ((Math.random() - 0.5) * 120f * density).toFloat(),
                        ((Math.random() - 0.8) * 140f * density).toFloat(),
                        0.35f + (Math.random() * 0.4f).toFloat(),
                        dp(3f) + (Math.random() * dp(3f)).toFloat(),
                        Skin.PINK
                    )
                )
            }
            pendingUndo = item
            undoUntil = SystemClock.uptimeMillis() + 5000
            store.delete(id)
            reload()
            invalidate()
        }

        private fun undo() {
            pendingUndo?.let { item ->
                store.add(item.optString("type"), item.optString("text"), item.optString("url"))
                pendingUndo = null
                onHaptic("snap")
                reload()
                invalidate()
            }
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = event.x
                    downY = event.y
                    lastY = event.y
                    downTime = SystemClock.uptimeMillis()
                    axis = 0
                    pressedIndex = -1
                    swipeDx = 0f
                    val inPanel = panelRect.contains(event.x, event.y)
                    if (!inPanel) {
                        pressedIndex = -2 // scrim
                        return true
                    }
                    if (undoRect.contains(event.x, event.y) && pendingUndo != null) {
                        pressedIndex = -3
                        return true
                    }
                    if (closeRect.contains(event.x, event.y)) {
                        pressedIndex = -4
                        return true
                    }
                    if (addRect.contains(event.x, event.y)) {
                        pressedIndex = -5
                        return true
                    }
                    if (searchRect.contains(event.x, event.y)) {
                        pressedIndex = -6
                        return true
                    }
                    val idx = indexAt(event.y)
                    pressedIndex = idx
                    if (idx >= 0) {
                        val item = visible[idx]
                        val pinX = panelRect.right - dp(40f)
                        if (event.x > pinX && event.y < cardTop(idx) + dp(46f)) {
                            pressedIndex = -7
                            pendingPin = item
                            return true
                        }
                        swipeId = item.optString("id")
                        longPressPosted = true
                        postDelayed(longPress, 430)
                    }
                    return true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = event.x - downX
                    val dy = event.y - downY
                    if (axis == 0 && (abs(dx) > dp(7f) || abs(dy) > dp(7f))) {
                        axis = if (abs(dx) > abs(dy) * 1.2f && pressedIndex >= 0) 2 else 1
                        if (axis != 1 && longPressPosted) {
                            removeCallbacks(longPress)
                            longPressPosted = false
                        }
                    }
                    if (axis == 1 && pressedIndex >= 0) {
                        removeCallbacks(longPress)
                        longPressPosted = false
                        scrollVel = 0f
                        scroll -= (event.y - lastY)
                        clampScroll()
                        invalidate()
                    } else if (axis == 2) {
                        swipeDx = min(0f, dx)
                        invalidate()
                    }
                    lastY = event.y
                    return true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    if (longPressPosted) {
                        removeCallbacks(longPress)
                        longPressPosted = false
                    }
                    when (pressedIndex) {
                        -2 -> { close(); return true }
                        -3 -> { undo(); return true }
                        -4 -> { close(); return true }
                        -5 -> { onAddViaApp(); close(); return true }
                        -6 -> { showKeyboard(); return true }
                        -7 -> {
                            val p = pendingPin
                            if (p != null) {
                                togglePin(p)
                                pendingPin = null
                            }
                            return true
                        }
                        else -> Unit
                    }
                    if (pressedIndex >= 0) {
                        val item = visible.getOrNull(pressedIndex)
                        if (item != null) {
                            if (axis == 2 && swipeDx < -dp(90f)) {
                                swipeDx = 0f
                                swipeId = null
                                deleteItem(item)
                            } else if (axis == 0) {
                                copyItem(item)
                                swipeId = null
                                swipeDx = 0f
                            } else {
                                val dt = max(1L, SystemClock.uptimeMillis() - downTime)
                                scrollVel = -(lastY - downY) / dt * 260f
                                swipeDx = 0f
                                swipeId = null
                                invalidate()
                            }
                        }
                    }
                    axis = 0
                    invalidate()
                    return true
                }
            }
            return true
        }

        private var pendingPin: JSONObject? = null
    }
}
