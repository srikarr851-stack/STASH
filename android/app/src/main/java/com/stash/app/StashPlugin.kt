package com.stash.app

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.WindowInsets
import androidx.core.app.ActivityCompat
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject
import java.util.concurrent.Executors

/**
 * The bridge between the WebView UI and the native world.
 * No INTERNET, no analytics — every call is local.
 */
@CapacitorPlugin(name = "StashNative")
class StashPlugin : Plugin() {

    private val prefs: StashPrefs by lazy { StashPrefs(context) }
    private val store: StashStore by lazy { StashStore(context) }
    private val io = Executors.newSingleThreadExecutor()

    override fun load() {
        StashBus.listener = { event ->
            notifyListeners("stashChanged", JSObject().put("event", event))
        }
    }

    /* ------------------------------- status ------------------------------ */
    @PluginMethod
    fun status(call: PluginCall) {
        val ctx: Context = context
        detectCutout()
        val res = JSObject()
        res.put("platform", "android")
        res.put("sdk", Build.VERSION.SDK_INT)
        res.put("overlay", Settings.canDrawOverlays(ctx))
        res.put("notifications", notificationsAllowed())
        res.put("batteryOpt", isIgnoringBattery())
        res.put("serviceRunning", StashService.running)
        res.put("hasCutout", prefs.hasCutout)
        res.put(
            "cutout",
            JSObject()
                .put("x", prefs.cutoutX.toDouble())
                .put("y", prefs.cutoutY.toDouble())
                .put("w", prefs.cutoutW.toDouble())
                .put("h", prefs.cutoutH.toDouble())
        )
        val dm = ctx.resources.displayMetrics
        res.put("screenW", dm.widthPixels)
        res.put("screenH", dm.heightPixels)
        res.put("config", configJson())
        res.put("itemCount", runCatching { store.all().size }.getOrDefault(0))
        call.resolve(res)
    }

    private fun configJson(): JSObject = JSObject().apply {
        put("juice", prefs.juiceEnabled)
        put("aura", prefs.auraEnabled)
        put("shelf", prefs.shelfEnabled)
        put("theme", prefs.theme)
        put("haptics", prefs.haptics)
        put("intensity", prefs.intensity.toDouble())
        put("reduced", prefs.reducedMotion)
        put("auraX", prefs.auraX)
        put("auraY", prefs.auraY)
        put("auraSize", prefs.auraRadius)
        put("auraThickness", prefs.auraThickness)
        put("shelfSide", prefs.shelfSide)
        put("shelfHeight", prefs.shelfHeightPct)
        put("auraHideMedia", prefs.auraHideMedia)
        put("onboarded", prefs.onboarded)
    }

    private fun notificationsAllowed(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED &&
            androidx.core.app.NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    private fun isIgnoringBattery(): Boolean = runCatching {
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        pm.isIgnoringBatteryOptimizations(context.packageName)
    }.getOrDefault(false)

    /* ------------------------------ cutout ------------------------------- */
    private fun detectCutout() {
        val act = activity ?: return
        val decor = act.window?.decorView ?: return
        val insets = decor.rootWindowInsets ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val cut = insets.displayCutout
            val rect = cut?.boundingRects?.firstOrNull()
            if (rect != null && rect.width() > 0) {
                val loc = IntArray(2)
                decor.getLocationOnScreen(loc)
                prefs.hasCutout = true
                prefs.cutoutX = loc[0] + rect.exactCenterX()
                prefs.cutoutY = loc[1] + rect.exactCenterY()
                prefs.cutoutW = rect.width().toFloat()
                prefs.cutoutH = rect.height().toFloat()
                return
            }
        }
        prefs.hasCutout = false
    }

    @PluginMethod
    fun getCutout(call: PluginCall) {
        detectCutout()
        val res = JSObject()
        res.put("hasCutout", prefs.hasCutout)
        res.put(
            "cutout",
            JSObject()
                .put("x", prefs.cutoutX.toDouble())
                .put("y", prefs.cutoutY.toDouble())
                .put("w", prefs.cutoutW.toDouble())
                .put("h", prefs.cutoutH.toDouble())
        )
        call.resolve(res)
    }

    /* ------------------------------ config ------------------------------- */
    @PluginMethod
    fun updateConfig(call: PluginCall) {
        applyPatch(call.getString("patch"))
        call.resolve(configJson())
        StashService.refresh(context)
    }

    @PluginMethod
    fun saveCalibration(call: PluginCall) {
        applyPatch(call.getString("patch"))
        call.resolve(JSObject().put("ok", true))
        StashService.refresh(context)
    }

    private fun applyPatch(patch: String?) {
        if (patch.isNullOrBlank()) return
        runCatching {
            val o = JSONObject(patch)
            if (o.has("juice")) prefs.juiceEnabled = o.optBoolean("juice", true)
            if (o.has("aura")) prefs.auraEnabled = o.optBoolean("aura", true)
            if (o.has("shelf")) prefs.shelfEnabled = o.optBoolean("shelf", true)
            if (o.has("theme")) prefs.theme = o.optString("theme", "liquid")
            if (o.has("haptics")) prefs.haptics = o.optBoolean("haptics", true)
            if (o.has("intensity")) prefs.intensity = o.optDouble("intensity", 0.85).toFloat()
            if (o.has("reduced")) prefs.reducedMotion = o.optBoolean("reduced", false)
            if (o.has("auraX")) prefs.auraX = o.optInt("auraX", -1)
            if (o.has("auraY")) prefs.auraY = o.optInt("auraY", -1)
            if (o.has("auraSize")) prefs.auraRadius = o.optInt("auraSize", 38)
            if (o.has("auraThickness")) prefs.auraThickness = o.optInt("auraThickness", 5)
            if (o.has("shelfSide")) prefs.shelfSide = o.optString("shelfSide", "right")
            if (o.has("shelfHeight")) prefs.shelfHeightPct = o.optInt("shelfHeight", 44)
            if (o.has("auraHideMedia")) prefs.auraHideMedia = o.optBoolean("auraHideMedia", true)
            if (o.has("onboarded")) prefs.onboarded = o.optBoolean("onboarded", false)
        }
    }

    @PluginMethod
    fun setFeature(call: PluginCall) {
        val feature = call.getString("feature") ?: return call.reject("feature required")
        val enabled = call.getBoolean("enabled") ?: false
        when (feature) {
            "juice" -> prefs.juiceEnabled = enabled
            "aura" -> prefs.auraEnabled = enabled
            "shelf" -> prefs.shelfEnabled = enabled
            else -> return call.reject("unknown feature")
        }
        if (prefs.anyEnabled) StashService.start(context) else StashService.stop(context)
        val res = JSObject()
        res.put("ok", true)
        res.put("serviceRunning", StashService.running)
        res.put("anyEnabled", prefs.anyEnabled)
        call.resolve(res)
        StashService.refresh(context)
    }

    @PluginMethod
    fun startService(call: PluginCall) {
        StashService.start(context)
        call.resolve(JSObject().put("ok", true).put("started", true))
    }

    @PluginMethod
    fun stopService(call: PluginCall) {
        StashService.stop(context)
        call.resolve(JSObject().put("ok", true).put("started", false))
    }

    @PluginMethod
    fun restartService(call: PluginCall) {
        StashService.stop(context)
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
            StashService.start(context)
            call.resolve(JSObject().put("ok", true))
        }, 300)
    }

    @PluginMethod
    fun notifyServiceUpdate(call: PluginCall) {
        StashService.refresh(context)
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun preview(call: PluginCall) {
        val theme = call.getString("theme") ?: prefs.theme
        prefs.theme = theme
        if (!Settings.canDrawOverlays(context)) {
            call.resolve(JSObject().put("ok", false).put("reason", "overlay"))
            return
        }
        if (!prefs.anyEnabled) {
            prefs.juiceEnabled = true
        }
        StashService.preview(context, theme)
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun openShelf(call: PluginCall) {
        if (!Settings.canDrawOverlays(context)) {
            call.resolve(JSObject().put("ok", false).put("reason", "overlay"))
            return
        }
        if (!prefs.shelfEnabled) {
            call.resolve(JSObject().put("ok", false).put("reason", "disabled"))
            return
        }
        StashService.openShelf(context)
        call.resolve(JSObject().put("ok", true))
    }

    /* ---------------------------- permissions ---------------------------- */
    @PluginMethod
    fun requestOverlay(call: PluginCall) {
        if (!Settings.canDrawOverlays(context)) {
            val i = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            runCatching { context.startActivity(i) }
        }
        call.resolve(JSObject().put("granted", Settings.canDrawOverlays(context)))
    }

    @PluginMethod
    fun requestNotifications(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !notificationsAllowed()) {
            val act = activity
            if (act != null) {
                ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 9101)
            } else {
                val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                runCatching { context.startActivity(i) }
            }
        }
        call.resolve(JSObject().put("granted", notificationsAllowed()))
    }

    @PluginMethod
    fun requestBatteryOpt(call: PluginCall) {
        if (!isIgnoringBattery()) {
            val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            runCatching { context.startActivity(i) }.onFailure {
                runCatching {
                    context.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
            }
        }
        call.resolve(JSObject().put("granted", isIgnoringBattery()))
    }

    /* ------------------------------- battery ----------------------------- */
    @PluginMethod
    fun battery(call: PluginCall) {
        val res = JSObject()
        val sticky = context.registerReceiver(null, android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        if (sticky != null) {
            val raw = sticky.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = sticky.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
            val status = sticky.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val plugged = sticky.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
            val pct = if (raw >= 0 && scale > 0) raw * 100 / scale else 50
            res.put("level", pct)
            res.put(
                "charging",
                status == BatteryManager.BATTERY_STATUS_CHARGING ||
                    status == BatteryManager.BATTERY_STATUS_FULL || plugged != 0
            )
        } else {
            res.put("level", 50)
            res.put("charging", false)
        }
        call.resolve(res)
    }

    /* -------------------------------- items ------------------------------ */
    @PluginMethod
    fun listItems(call: PluginCall) {
        io.execute {
            val arr = com.getcapacitor.JSArray()
            runCatching {
                val items = store.all()
                    .sortedWith(compareByDescending<JSONObject> { it.optBoolean("pinned") }.thenByDescending { it.optLong("createdAt") })
                items.forEach { item ->
                    val o = JSObject()
                    o.put("id", item.optString("id"))
                    o.put("type", item.optString("type"))
                    o.put("text", item.optString("text"))
                    o.put("url", item.optString("url"))
                    o.put("pinned", item.optBoolean("pinned"))
                    o.put("createdAt", item.optLong("createdAt"))
                    val img = item.optString("image")
                    if (img.isNotEmpty()) {
                        store.thumb(img)?.let { o.put("thumb", it) }
                    }
                    arr.put(o)
                }
            }
            call.resolve(JSObject().put("items", arr))
        }
    }

    @PluginMethod
    fun addItem(call: PluginCall) {
        val type = call.getString("type") ?: "text"
        val text = call.getString("text") ?: ""
        val url = call.getString("url") ?: ""
        io.execute {
            val item = store.add(type, text, url)
            StashBus.emit("items")
            call.resolve(JSObject().put("item", JSObject().put("id", item.optString("id"))))
        }
    }

    @PluginMethod
    fun deleteItem(call: PluginCall) {
        val id = call.getString("id") ?: return call.reject("id required")
        io.execute {
            store.delete(id)
            StashBus.emit("items")
            call.resolve(JSObject().put("ok", true))
        }
    }

    @PluginMethod
    fun setPinned(call: PluginCall) {
        val id = call.getString("id") ?: return call.reject("id required")
        val pinned = call.getBoolean("pinned") ?: false
        io.execute {
            store.setPinned(id, pinned)
            StashBus.emit("items")
            call.resolve(JSObject().put("ok", true))
        }
    }

    @PluginMethod
    fun shareItem(call: PluginCall) {
        val id = call.getString("id") ?: return call.reject("id required")
        val item = store.find(id) ?: return call.reject("missing item")
        val image = item.optString("image")
        val intent = if (image.isNotEmpty()) {
            val f = store.imageFile(image)
            if (f == null) {
                call.resolve(JSObject().put("ok", false))
                return
            }
            val uri: Uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", f)
            Intent(Intent.ACTION_SEND).apply {
                type = "image/jpeg"
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        } else {
            Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(
                    Intent.EXTRA_TEXT,
                    if (item.optString("type") == "link") item.optString("url") else item.optString("text")
                )
            }
        }
        runCatching {
            context.startActivity(
                Intent.createChooser(intent, "Share from Stash")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            )
            call.resolve(JSObject().put("ok", true))
        }.onFailure {
            call.resolve(JSObject().put("ok", false))
        }
    }

    @PluginMethod
    fun copyText(call: PluginCall) {
        val text = call.getString("text") ?: ""
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        cm?.setPrimaryClip(ClipData.newPlainText("stash", text))
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun readClipboard(call: PluginCall) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        val clip = cm?.primaryClip
        val text = if (clip != null && clip.itemCount > 0) clip.getItemAt(0).coerceToText(context)?.toString() else ""
        call.resolve(JSObject().put("text", text ?: ""))
    }

    @PluginMethod
    fun haptic(call: PluginCall) {
        val kind = call.getString("kind") ?: "tap"
        Haptics.play(context, kind, prefs.haptics)
        call.resolve(JSObject().put("ok", true))
    }
}
