package com.stash.app.overlays

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RectF
import android.os.Build
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.Toast
import kotlin.math.abs

class EdgeShelfOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var handleView: EdgeHandleView? = null
    private var shelfView: ShelfPanelView? = null
    private var isOpen = false

    init { createHandle() }

    private fun getType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_SYSTEM_ALERT

    private fun createHandle() {
        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"
        val handleHeight = prefs.getInt("edgeHandleHeight", 50)
        val dpHeight = (handleHeight * context.resources.displayMetrics.density).toInt()
        handleView = EdgeHandleView(context)
        val params = WindowManager.LayoutParams(16, dpHeight, getType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT).apply {
                gravity = if (side == "right") Gravity.TOP or Gravity.END else Gravity.TOP or Gravity.START
                y = (context.resources.displayMetrics.heightPixels / 2) - (dpHeight / 2)
            }
        try { windowManager.addView(handleView, params) } catch (e: Exception) { e.printStackTrace() }
    }

    fun toggleShelf() { if (isOpen) closeShelf() else openShelf() }

    private fun openShelf() {
        if (isOpen) return; isOpen = true
        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"
        shelfView = ShelfPanelView(context)
        val params = WindowManager.LayoutParams((context.resources.displayMetrics.widthPixels * 0.8).toInt(),
            WindowManager.LayoutParams.MATCH_PARENT, getType(), WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT).apply {
                gravity = if (side == "right") Gravity.TOP or Gravity.END else Gravity.TOP or Gravity.START
            }
        try {
            windowManager.addView(shelfView, params)
            shelfView?.let { v -> v.translationX = if (side == "right") v.width.toFloat() else -v.width.toFloat()
                v.animate().translationX(0f).setDuration(350).setInterpolator(OvershootInterpolator(1.2f)).start() }
        } catch (e: Exception) { e.printStackTrace() }
    }

    private fun closeShelf() {
        if (!isOpen) return; isOpen = false
        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"
        shelfView?.let { v -> v.animate().translationX(if (side == "right") v.width.toFloat() else -v.width.toFloat())
            .setDuration(250).withEndAction { try { windowManager.removeView(v) } catch (e: Exception) {}; shelfView = null }.start() }
    }

    fun destroy() {
        handleView?.let { try { windowManager.removeView(it) } catch (e: Exception) {} }
        shelfView?.let { try { windowManager.removeView(it) } catch (e: Exception) {} }
        handleView = null; shelfView = null; isOpen = false
    }

    private inner class EdgeHandleView(ctx: Context) : View(ctx) {
        private val paint = Paint().apply { color = Color.argb(180, 198, 255, 61); style = Paint.Style.FILL; isAntiAlias = true }
        private var startY = 0f; private var startYPos = 0f
        init {
            setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> { startY = event.rawY; startYPos = (layoutParams as WindowManager.LayoutParams).y.toFloat(); true }
                    MotionEvent.ACTION_MOVE -> { val p = layoutParams as WindowManager.LayoutParams; p.y = (startYPos + event.rawY - startY).toInt()
                        try { windowManager.updateViewLayout(this, p) } catch (e: Exception) {}; true }
                    MotionEvent.ACTION_UP -> { if (abs(event.rawY - startY) < 20) toggleShelf(); true }
                    else -> false
                }
            }
        }
        override fun onDraw(canvas: Canvas) { super.onDraw(canvas); canvas.drawRoundRect(RectF(2f, 4f, width - 2f, height - 4f), 8f, 8f, paint) }
    }

    private inner class ShelfPanelView(ctx: Context) : FrameLayout(ctx) {
        private val bgPaint = Paint().apply { color = Color.argb(240, 24, 24, 28); style = Paint.Style.FILL; isAntiAlias = true }
        private val textPaint = Paint().apply { color = Color.WHITE; textSize = 36f; isAntiAlias = true }
        init {
            setWillNotDraw(false)
            setOnTouchListener { _, event ->
                if (event.action == MotionEvent.ACTION_UP) { if (event.y < 120) closeShelf() }; true
            }
        }
        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bgPaint)
            textPaint.textSize = 36f; canvas.drawText("Stash", 24f, 75f, textPaint)
        }
    }
}
