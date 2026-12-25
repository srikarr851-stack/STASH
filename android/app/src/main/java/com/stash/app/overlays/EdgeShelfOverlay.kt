package com.stash.app.overlays

import android.animation.ValueAnimator
import android.content.ClipData
import android.content.ClipboardManager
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
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import kotlin.math.abs
import kotlin.math.min

class EdgeShelfOverlay(private val context: Context) {

    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var handleView: EdgeHandleView? = null
    private var shelfView: ShelfPanelView? = null
    private var isOpen = false

    init {
        createHandle()
    }

    private fun createHandle() {
        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"
        val handleHeight = prefs.getInt("edgeHandleHeight", 50)

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_SYSTEM_ALERT
        }

        val handleWidth = 16
        val dpHeight = (handleHeight * context.resources.displayMetrics.density).toInt()

        handleView = EdgeHandleView(context, side)
        val params = WindowManager.LayoutParams(
            handleWidth,
            dpHeight,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = if (side == "right") {
                Gravity.TOP or Gravity.END
            } else {
                Gravity.TOP or Gravity.START
            }
            y = (context.resources.displayMetrics.heightPixels / 2) - (dpHeight / 2)
        }

        try {
            windowManager.addView(handleView, params)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    fun toggleShelf() {
        if (isOpen) {
            closeShelf()
        } else {
            openShelf()
        }
    }

    private fun openShelf() {
        if (isOpen) return
        isOpen = true

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_SYSTEM_ALERT
        }

        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"

        shelfView = ShelfPanelView(context)
        val params = WindowManager.LayoutParams(
            (context.resources.displayMetrics.widthPixels * 0.8).toInt(),
            WindowManager.LayoutParams.MATCH_PARENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = if (side == "right") {
                Gravity.TOP or Gravity.END
            } else {
                Gravity.TOP or Gravity.START
            }
        }

        try {
            windowManager.addView(shelfView, params)

            // Animate in
            shelfView?.let { view ->
                view.translationX = if (side == "right") view.width.toFloat() else -view.width.toFloat()
                view.animate()
                    .translationX(0f)
                    .setDuration(350)
                    .setInterpolator(OvershootInterpolator(1.2f))
                    .start()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun closeShelf() {
        if (!isOpen) return
        isOpen = false

        val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
        val side = prefs.getString("edgeHandleSide", "right") ?: "right"

        shelfView?.let { view ->
            view.animate()
                .translationX(if (side == "right") view.width.toFloat() else -view.width.toFloat())
                .setDuration(250)
                .withEndAction {
                    try {
                        windowManager.removeView(view)
                    } catch (_: Exception) {}
                    shelfView = null
                }
                .start()
        }
    }

    fun destroy() {
        handleView?.let {
            try {
                windowManager.removeView(it)
            } catch (_: Exception) {}
        }
        shelfView?.let {
            try {
                windowManager.removeView(it)
            } catch (_: Exception) {}
        }
        handleView = null
        shelfView = null
        isOpen = false
    }

    private inner class EdgeHandleView(ctx: Context, private val side: String) : View(ctx) {
        private val paint = Paint().apply {
            color = Color.argb(180, 198, 255, 61)
            style = Paint.Style.FILL
            isAntiAlias = true
        }

        private var startY = 0f
        private var startYPos = 0f

        init {
            setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        startY = event.rawY
                        val params = layoutParams as WindowManager.LayoutParams
                        startYPos = params.y.toFloat()
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val params = layoutParams as WindowManager.LayoutParams
                        val dy = event.rawY - startY
                        params.y = (startYPos + dy).toInt()
                        try {
                            windowManager.updateViewLayout(this, params)
                        } catch (_: Exception) {}
                        true
                    }
                    MotionEvent.ACTION_UP -> {
                        val dy = abs(event.rawY - startY)
                        if (dy < 20) {
                            toggleShelf()
                        }
                        true
                    }
                    else -> false
                }
            }
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val rect = RectF(2f, 4f, width - 2f, height - 4f)
            canvas.drawRoundRect(rect, 8f, 8f, paint)
        }
    }

    private inner class ShelfPanelView(ctx: Context) : FrameLayout(ctx) {
        private val bgPaint = Paint().apply {
            color = Color.argb(240, 24, 24, 28)
            style = Paint.Style.FILL
            isAntiAlias = true
        }

        private val headerPaint = Paint().apply {
            color = Color.argb(255, 42, 42, 50)
            style = Paint.Style.FILL
        }

        private val textPaint = Paint().apply {
            color = Color.WHITE
            textSize = 40f
            isAntiAlias = true
        }

        private val closeTextPaint = Paint().apply {
            color = Color.rgb(255, 61, 154)
            textSize = 32f
            isAntiAlias = true
            textAlign = Paint.Align.CENTER
        }

        private val itemPaint = Paint().apply {
            color = Color.argb(255, 30, 30, 34)
            style = Paint.Style.FILL
            isAntiAlias = true
        }

        private val itemBorderPaint = Paint().apply {
            color = Color.argb(255, 42, 42, 50)
            style = Paint.Style.STROKE
            strokeWidth = 1f
            isAntiAlias = true
        }

        private val itemTextPaint = Paint().apply {
            color = Color.WHITE
            textSize = 28f
            isAntiAlias = true
        }

        private val itemMetaPaint = Paint().apply {
            color = Color.argb(180, 160, 160, 168)
            textSize = 22f
            isAntiAlias = true
        }

        private val items = loadItems()

        private fun loadItems(): List<Map<String, String>> {
            val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
            val itemsJson = prefs.getString("stash_items", "[]") ?: "[]"
            // Parse simple JSON manually
            val result = mutableListOf<Map<String, String>>()
            try {
                val cleaned = itemsJson.trim()
                if (cleaned.length > 2) {
                    // Simple parser for our known format
                    val itemBlocks = cleaned.removePrefix("[").removeSuffix("]").split("},{")
                    for (block in itemBlocks) {
                        val clean = block.removePrefix("{").removeSuffix("}")
                        val map = mutableMapOf<String, String>()
                        val pairs = clean.split(",\"")
                        for (pair in pairs) {
                            val cleanPair = pair.removePrefix("\"")
                            val parts = cleanPair.split("\":")
                            if (parts.size >= 2) {
                                val key = parts[0].removeSuffix("\"")
                                val value = parts.drop(1).joinToString(":").trim().removePrefix("\"").removeSuffix("\"").removeSuffix("}").removePrefix("\"")
                                map[key] = value
                            }
                        }
                        if (map.containsKey("content")) {
                            result.add(map)
                        }
                    }
                }
            } catch (_: Exception) {}
            return result
        }

        init {
            setWillNotDraw(false)
            setOnTouchListener { _, event ->
                if (event.action == MotionEvent.ACTION_UP) {
                    // Check if tapped on close area or item
                    val y = event.y
                    if (y < 120) {
                        closeShelf()
                    } else {
                        // Check which item was tapped
                        val itemIndex = ((y - 140) / 120).toInt()
                        if (itemIndex in items.indices) {
                            val item = items[itemIndex]
                            val content = item["content"] ?: ""
                            val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                            clipboard.setPrimaryClip(ClipData.newPlainText("Stash", content))
                            Toast.makeText(context, "Copied!", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
                true
            }
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)

            // Background
            val bgRect = RectF(0f, 0f, width.toFloat(), height.toFloat())
            canvas.drawRoundRect(bgRect, 0f, 0f, bgPaint)

            // Header
            canvas.drawRect(0f, 0f, width.toFloat(), 120f, headerPaint)
            textPaint.textSize = 36f
            canvas.drawText("📋 Stash", 24f, 75f, textPaint)
            closeTextPaint.textSize = 28f
            canvas.drawText("✕", width - 40f, 75f, closeTextPaint)

            // Items
            var yPos = 140f
            for (item in items) {
                val content = item["content"] ?: "Empty"
                val type = item["type"] ?: "text"

                // Item card
                val itemRect = RectF(16f, yPos, width - 16f, yPos + 100f)
                canvas.drawRoundRect(itemRect, 12f, 12f, itemPaint)
                canvas.drawRoundRect(itemRect, 12f, 12f, itemBorderPaint)

                // Type icon
                val icon = when (type) {
                    "text" -> "📝"
                    "link" -> "🔗"
                    "image" -> "🖼️"
                    else -> "📦"
                }
                itemTextPaint.textSize = 28f
                canvas.drawText(icon, 32f, yPos + 40f, itemTextPaint)

                // Content (truncated)
                itemTextPaint.textSize = 24f
                val displayText = if (content.length > 30) content.substring(0, 30) + "..." else content
                canvas.drawText(displayText, 70f, yPos + 40f, itemTextPaint)

                // Type label
                itemMetaPaint.textSize = 20f
                canvas.drawText(type.uppercase(), 70f, yPos + 70f, itemMetaPaint)

                yPos += 120f
            }

            if (items.isEmpty()) {
                itemTextPaint.textSize = 28f
                itemTextPaint.textAlign = Paint.Align.CENTER
                canvas.drawText("Your stash is empty", width / 2f, height / 2f, itemTextPaint)
                itemTextPaint.textAlign = Paint.Align.LEFT
            }
        }
    }
}
