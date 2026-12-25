package com.stash.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.graphics.Point
import android.media.AudioManager
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.util.Log
import android.view.Gravity
import android.view.WindowManager
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.stash.app.overlay.AuraRingView
import com.stash.app.overlay.JuiceDropView
import com.stash.app.overlay.ShelfHandleView
import com.stash.app.overlay.ShelfView
import org.json.JSONObject

/**
 * One foreground service drives all three features:
 *  · power/battery receivers registered at runtime (never in the manifest)
 *  · the Juice Drop charge animation
 *  · the Aura Ring overlay around the camera cutout (tap-through)
 *  · the Edge Shelf handle + shelf
 *
 * Sticky so Android restarts it; BootReceiver re-arms it after a reboot when it
 * was enabled.
 */
class StashService : Service() {

    companion object {
        private const val TAG = "StashService"
        private const val CHANNEL_ID = "stash_service"
        private const val NOTIF_ID = 4310

        const val ACTION_REFRESH = "com.stash.app.action.REFRESH"
        const val ACTION_STOP = "com.stash.app.action.STOP"
        const val ACTION_PREVIEW = "com.stash.app.action.PREVIEW"
        const val ACTION_OPEN_SHELF = "com.stash.app.action.OPEN_SHELF"
        const val EXTRA_THEME = "theme"

        @Volatile
        var running: Boolean = false
            private set

        fun start(ctx: Context) {
            val i = Intent(ctx, StashService::class.java).setAction(ACTION_REFRESH)
            ContextCompat.startForegroundService(ctx, i)
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, StashService::class.java))
            running = false
        }

        fun refresh(ctx: Context) {
            if (!running) return
            runCatching { ctx.startService(Intent(ctx, StashService::class.java).setAction(ACTION_REFRESH)) }
        }

        fun preview(ctx: Context, theme: String) {
            val i = Intent(ctx, StashService::class.java)
                .setAction(ACTION_PREVIEW)
                .putExtra(EXTRA_THEME, theme)
            if (running) {
                runCatching { ctx.startService(i) }
            } else {
                runCatching { ContextCompat.startForegroundService(ctx, i) }
            }
        }

        fun openShelf(ctx: Context) {
            val i = Intent(ctx, StashService::class.java).setAction(ACTION_OPEN_SHELF)
            if (running) {
                runCatching { ctx.startService(i) }
            } else {
                runCatching { ContextCompat.startForegroundService(ctx, i) }
            }
        }
    }

    private lateinit var prefs: StashPrefs
    private lateinit var wm: WindowManager
    private val main = Handler(Looper.getMainLooper())
    private val store: StashStore by lazy { StashStore(this) }

    private var juiceView: JuiceDropView? = null
    private var auraView: AuraRingView? = null
    private var auraParams: WindowManager.LayoutParams? = null
    private var handleView: ShelfHandleView? = null
    private var handleParams: WindowManager.LayoutParams? = null
    private var shelfView: ShelfView? = null
    private var shelfParams: WindowManager.LayoutParams? = null

    private var level = 50
    private var charging = false
    private var receiversRegistered = false

    private val batteryReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            intent ?: return
            val raw = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
            val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val plugged = intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
            val pct = if (raw >= 0 && scale > 0) raw * 100 / scale else level
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL || plugged != 0
            val hitFull = pct >= 100 && level < 100
            level = pct
            charging = isCharging
            auraView?.setBattery(level, charging)
            if (hitFull && prefs.juiceEnabled) {
                Haptics.play(this@StashService, "full", prefs.haptics)
            }
            refreshNotification()
        }
    }

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                Intent.ACTION_POWER_CONNECTED -> {
                    charging = true
                    if (prefs.juiceEnabled) showJuiceDrop(prefs.theme, preview = false)
                    auraView?.setBattery(level, true)
                }
                Intent.ACTION_POWER_DISCONNECTED -> {
                    charging = false
                    removeJuice()
                    auraView?.setBattery(level, false)
                }
            }
        }
    }

    private val mediaWatch = object : Runnable {
        override fun run() {
            val view = auraView
            if (view != null) {
                val hide = if (prefs.auraHideMedia && !charging) {
                    val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                    am?.isMusicActive == true
                } else false
                view.visibility = if (hide) android.view.View.INVISIBLE else android.view.View.VISIBLE
            }
            main.postDelayed(this, 3500)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = true
        prefs = StashPrefs(this)
        wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        createChannel()
        startForegroundCompat()
        registerRuntimeReceivers()
        main.post(mediaWatch)
        syncOverlays()
        Log.i(TAG, "service up")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_PREVIEW -> {
                val theme = intent.getStringExtra(EXTRA_THEME) ?: prefs.theme
                showJuiceDrop(theme, preview = true)
            }
            ACTION_OPEN_SHELF -> openShelf()
            else -> {
                if (!prefs.anyEnabled) {
                    stopSelf()
                    return START_NOT_STICKY
                }
                syncOverlays()
            }
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        main.removeCallbacksAndMessages(null)
        runCatching { if (receiversRegistered) unregisterReceiver(batteryReceiver) }
        runCatching { if (receiversRegistered) unregisterReceiver(powerReceiver) }
        receiversRegistered = false
        removeJuice()
        removeAura()
        removeHandle()
        hideShelf(force = true)
        Log.i(TAG, "service down")
        super.onDestroy()
    }

    /* ---------------------------- notifications -------------------------- */
    private fun createChannel() {
        val mgr = getSystemService(NotificationManager::class.java)
        if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
            val ch = NotificationChannel(CHANNEL_ID, "Stash running", NotificationManager.IMPORTANCE_LOW).apply {
                description = "Keeps the Aura Ring, Juice Drop and Edge Shelf ready."
                setShowBadge(false)
                enableVibration(false)
                setSound(null, null)
            }
            mgr.createNotificationChannel(ch)
        }
    }

    private fun startForegroundCompat() {
        val notif = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIF_ID, notif)
        }
    }

    private fun featuresOn(): String {
        val on = mutableListOf<String>()
        if (prefs.juiceEnabled) on.add("Juice Drop")
        if (prefs.auraEnabled) on.add("Aura Ring")
        if (prefs.shelfEnabled) on.add("Edge Shelf")
        return if (on.isEmpty()) "nothing enabled" else on.joinToString(" · ")
    }

    private fun buildNotification(): Notification {
        val open = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val stop = PendingIntent.getService(
            this, 1,
            Intent(this, StashService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_stash)
            .setContentTitle("Stash · $level%${if (charging) " ⚡" else ""}")
            .setContentText(featuresOn())
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(open)
            .addAction(0, "Open", open)
            .addAction(0, "Stop", stop)
            .build()
    }

    private fun refreshNotification() {
        runCatching {
            val mgr = getSystemService(NotificationManager::class.java)
            mgr.notify(NOTIF_ID, buildNotification())
        }
    }

    /* ------------------------------ receivers ---------------------------- */
    private fun registerRuntimeReceivers() {
        if (receiversRegistered) return
        val bat = registerReceiver(batteryReceiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        // sticky broadcast: fill in the current value immediately
        bat?.let {
            val raw = it.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = it.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
            val status = it.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val plugged = it.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
            if (raw >= 0 && scale > 0) level = raw * 100 / scale
            charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL || plugged != 0
        }
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
        }
        registerReceiver(powerReceiver, filter)
        receiversRegistered = true
    }

    /* ------------------------------- windows ----------------------------- */
    private fun screen(): Point {
        val p = Point()
        @Suppress("DEPRECATION")
        wm.defaultDisplay.getRealSize(p)
        return p
    }

    private fun dp(v: Float): Int = (v * resources.displayMetrics.density).toInt()

    private fun overlayParams(
        w: Int,
        h: Int,
        x: Int,
        y: Int,
        gravity: Int,
        touchable: Boolean,
        focusable: Boolean
    ): WindowManager.LayoutParams {
        var flags = WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
            WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
        if (!touchable) flags = flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        if (!focusable) flags = flags or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        return WindowManager.LayoutParams(
            w, h,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            flags,
            PixelFormat.TRANSLUCENT
        ).apply {
            this.gravity = gravity
            this.x = x
            this.y = y
            if (focusable) {
                softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or
                    WindowManager.LayoutParams.SOFT_INPUT_STATE_UNCHANGED
            }
        }
    }

    fun syncOverlays() {
        if (!prefs.anyEnabled) {
            removeAura()
            removeHandle()
            stopSelf()
            return
        }
        if (!Settings.canDrawOverlays(this)) return
        rebuildAura()
        rebuildHandle()
        refreshNotification()
    }

    private fun auraCenterPx(): Point {
        val s = screen()
        val x = prefs.auraX
        val y = prefs.auraY
        if (x >= 0 && y >= 0) return Point(x, y)
        if (prefs.hasCutout && prefs.cutoutX > 0f && prefs.cutoutY > 0f) {
            return Point(prefs.cutoutX.toInt(), prefs.cutoutY.toInt())
        }
        return Point(s.x / 2, dp(30f))
    }

    private fun rebuildAura() {
        removeAura()
        if (!prefs.auraEnabled) {
            auraView?.setBattery(level, charging)
            return
        }
        val view = AuraRingView(this, prefs)
        val usePill = prefs.auraX < 0 && !(prefs.hasCutout && prefs.cutoutX > 0f)
        view.setFallback(usePill)
        view.setBattery(level, charging)
        view.measure(
            android.view.View.MeasureSpec.makeMeasureSpec(0, android.view.View.MeasureSpec.UNSPECIFIED),
            android.view.View.MeasureSpec.makeMeasureSpec(0, android.view.View.MeasureSpec.UNSPECIFIED)
        )
        val vw = view.measuredWidth
        val vh = view.measuredHeight
        val s = screen()
        val params: WindowManager.LayoutParams
        if (usePill) {
            params = overlayParams(vw, vh, -dp(10f), dp(10f), Gravity.TOP or Gravity.END, touchable = false, focusable = false)
        } else {
            val c = auraCenterPx()
            params = overlayParams(
                vw, vh,
                (c.x - vw / 2).coerceIn(-dp(40f), s.x),
                (c.y - vh / 2).coerceIn(-dp(40f), s.y),
                Gravity.TOP or Gravity.START,
                touchable = false, focusable = false
            )
        }
        runCatching {
            wm.addView(view, params)
            auraView = view
            auraParams = params
        }.onFailure { Log.w(TAG, "aura overlay failed", it) }
    }

    private fun removeAura() {
        auraView?.let { v ->
            runCatching { wm.removeViewImmediate(v) }
        }
        auraView = null
        auraParams = null
    }

    private fun rebuildHandle() {
        removeHandle()
        if (!prefs.shelfEnabled) return
        val s = screen()
        val length = (s.y * prefs.shelfHeightPct / 100f).toInt().coerceIn(dp(52f), dp(280f))
        val width = dp(46f)
        val side = prefs.shelfSide
        val view = ShelfHandleView(
            this, prefs, side,
            onOpen = {
                main.post { openShelf() }
            },
            onHaptic = { kind -> Haptics.play(this, kind, prefs.haptics) }
        )
        val x = 0
        val y = (s.y - length) / 2
        val params = overlayParams(width, length, x, y, Gravity.TOP or Gravity.START, touchable = true, focusable = false)
        runCatching {
            wm.addView(view, params)
            handleView = view
            handleParams = params
        }.onFailure { Log.w(TAG, "handle overlay failed", it) }
    }

    private fun removeHandle() {
        handleView?.let { v -> runCatching { wm.removeViewImmediate(v) } }
        handleView = null
        handleParams = null
    }

    /* ----------------------------- juice drop ---------------------------- */
    fun showJuiceDrop(theme: String, preview: Boolean) {
        if (!Settings.canDrawOverlays(this)) {
            if (preview) toast("Overlay permission is off")
            return
        }
        if (juiceView != null) return
        val s = screen()
        val usePill = prefs.auraX < 0 && !(prefs.hasCutout && prefs.cutoutX > 0f)
        val center = if (usePill) Point(s.x - dp(62f), dp(27f)) else auraCenterPx()
        val targetR = if (usePill) dp(18f).toFloat() else prefs.auraRadius.toFloat()

        val view = JuiceDropView(
            this, prefs, theme, level,
            center.x.toFloat(), center.y.toFloat(), targetR,
            onDone = { main.post { removeJuice() } }
        )
        val params = overlayParams(
            s.x, s.y, 0, 0, Gravity.TOP or Gravity.START,
            touchable = true, focusable = false
        )
        runCatching {
            wm.addView(view, params)
            juiceView = view
            view.start()
            Haptics.play(this, "open", prefs.haptics)
        }.onFailure {
            Log.w(TAG, "juice overlay failed", it)
            toast("Overlay was blocked")
            removeJuice()
        }
    }

    private fun removeJuice() {
        juiceView?.let { v ->
            v.setVisibility(android.view.View.GONE)
            runCatching { wm.removeViewImmediate(v) }
        }
        juiceView = null
    }

    /* -------------------------------- shelf ------------------------------ */
    fun openShelf() {
        if (!Settings.canDrawOverlays(this)) {
            toast("Overlay permission is off")
            return
        }
        if (shelfView != null) {
            shelfView?.reload()
            return
        }
        val s = screen()
        val view = ShelfView(
            this, prefs, store, prefs.shelfSide,
            onClose = { main.post { hideShelf() } },
            onHaptic = { kind -> Haptics.play(this, kind, prefs.haptics) },
            onShare = { id -> shareItem(id) },
            onAddViaApp = { launchAddActivity() }
        )
        val params = overlayParams(s.x, s.y, 0, 0, Gravity.TOP or Gravity.START, touchable = true, focusable = true)
        runCatching {
            wm.addView(view, params)
            shelfView = view
            shelfParams = params
            view.open()
            Haptics.play(this, "open", prefs.haptics)
        }.onFailure {
            Log.w(TAG, "shelf overlay failed", it)
            toast("Shelf could not open")
            hideShelf(force = true)
        }
    }

    fun hideShelf(force: Boolean = false) {
        val v = shelfView ?: return
        shelfView = null
        shelfParams = null
        runCatching { wm.removeViewImmediate(v) }
    }

    private fun launchAddActivity() {
        runCatching {
            startActivity(
                Intent(this, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    .putExtra(MainActivity.EXTRA_PASTE, true)
            )
        }.onFailure { toast("Could not open Stash") }
    }

    fun shareItem(id: String) {
        val item: JSONObject = store.find(id) ?: return
        val image = item.optString("image")
        val intent = if (image.isNotEmpty()) {
            val f = store.imageFile(image)
            if (f == null) {
                toast("Image is gone")
                return
            }
            val uri: Uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", f)
            Intent(Intent.ACTION_SEND).apply {
                type = "image/jpeg"
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        } else {
            Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                val label = if (item.optString("type") == "link") item.optString("url") else item.optString("text")
                putExtra(Intent.EXTRA_TEXT, label)
            }
        }
        runCatching {
            startActivity(
                Intent.createChooser(intent, "Share from Stash")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            )
        }.onFailure {
            toast("Android blocked that share from an overlay")
        }
    }

    private fun toast(msg: String) {
        runCatching { Toast.makeText(this, msg, Toast.LENGTH_SHORT).show() }
    }
}
