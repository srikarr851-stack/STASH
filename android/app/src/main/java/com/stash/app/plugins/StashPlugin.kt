package com.stash.app.plugins

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.stash.app.StashService

@CapacitorPlugin(name = "StashPlugin")
class StashPlugin : Plugin() {
    companion object { private const val PREFS = "stash_prefs" }

    @PluginMethod
    fun getPreferences(call: PluginCall) {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val r = JSObject()
        r.put("onboarded", p.getBoolean("onboarded", false))
        r.put("juiceDropEnabled", p.getBoolean("juiceDropEnabled", false))
        r.put("auraRingEnabled", p.getBoolean("auraRingEnabled", false))
        r.put("stashEnabled", p.getBoolean("stashEnabled", false))
        r.put("juiceDropTheme", p.getString("juiceDropTheme", "neon-liquid"))
        r.put("auraRingX", p.getInt("auraRingX", 0))
        r.put("auraRingY", p.getInt("auraRingY", 0))
        r.put("auraRingSize", p.getInt("auraRingSize", 60))
        r.put("auraRingThickness", p.getInt("auraRingThickness", 4))
        r.put("edgeHandleSide", p.getString("edgeHandleSide", "right"))
        r.put("edgeHandleHeight", p.getInt("edgeHandleHeight", 50))
        r.put("hapticsEnabled", p.getBoolean("hapticsEnabled", true))
        r.put("hapticIntensity", p.getInt("hapticIntensity", 80))
        r.put("effectIntensity", p.getInt("effectIntensity", 100))
        r.put("reducedMotion", p.getBoolean("reducedMotion", false))
        call.resolve(r)
    }

    @PluginMethod
    fun savePreferences(call: PluginCall) {
        val e = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        val d = call.data
        e.putBoolean("onboarded", d.optBoolean("onboarded", false))
        e.putBoolean("juiceDropEnabled", d.optBoolean("juiceDropEnabled", false))
        e.putBoolean("auraRingEnabled", d.optBoolean("auraRingEnabled", false))
        e.putBoolean("stashEnabled", d.optBoolean("stashEnabled", false))
        e.putString("juiceDropTheme", d.optString("juiceDropTheme", "neon-liquid"))
        e.putInt("auraRingX", d.optInt("auraRingX", 0))
        e.putInt("auraRingY", d.optInt("auraRingY", 0))
        e.putInt("auraRingSize", d.optInt("auraRingSize", 60))
        e.putInt("auraRingThickness", d.optInt("auraRingThickness", 4))
        e.putString("edgeHandleSide", d.optString("edgeHandleSide", "right"))
        e.putInt("edgeHandleHeight", d.optInt("edgeHandleHeight", 50))
        e.putBoolean("hapticsEnabled", d.optBoolean("hapticsEnabled", true))
        e.putInt("hapticIntensity", d.optInt("hapticIntensity", 80))
        e.putInt("effectIntensity", d.optInt("effectIntensity", 100))
        e.putBoolean("reducedMotion", d.optBoolean("reducedMotion", false))
        e.apply()
        try { val i = Intent(context, StashService::class.java); i.action = "REFRESH"; context.startService(i) } catch (ex: Exception) {}
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun getStashItems(call: PluginCall) {
        val j = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("stash_items", "[]") ?: "[]"
        call.resolve(JSObject().put("items", org.json.JSONArray(j)))
    }

    @PluginMethod
    fun saveStashItems(call: PluginCall) {
        val items = call.data.optJSONArray("items")
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("stash_items", items?.toString() ?: "[]").apply()
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun startService(call: PluginCall) {
        try {
            val i = Intent(context, StashService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(i) else context.startService(i)
            call.resolve(JSObject().put("success", true))
        } catch (e: Exception) { call.resolve(JSObject().put("success", false).put("error", e.message)) }
    }

    @PluginMethod
    fun stopService(call: PluginCall) {
        val i = Intent(context, StashService::class.java); i.action = "STOP"
        try { context.startService(i) } catch (e: Exception) {}
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) {
        val r = JSObject()
        r.put("alertWindow", Settings.canDrawOverlays(context))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            r.put("notifications", nm.areNotificationsEnabled())
        } else { r.put("notifications", true) }
        r.put("foregroundService", true)
        call.resolve(r)
    }

    @PluginMethod
    fun requestPermission(call: PluginCall) {
        val perm = call.getString("permission")
        when (perm) {
            "alertWindow" -> { val i = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}")); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(i) }
            "notifications" -> { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) activity.requestPermissions(arrayOf("android.permission.POST_NOTIFICATIONS"), 1001) }
        }
        call.resolve(JSObject().put("granted", true))
    }

    @PluginMethod
    fun getBatteryLevel(call: PluginCall) {
        val bs = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = bs?.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) ?: 0
        val scale = bs?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val pct = if (scale > 0) (level * 100) / scale else level
        val charging = bs?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) == BatteryManager.BATTERY_STATUS_CHARGING
        call.resolve(JSObject().put("level", pct).put("isCharging", charging))
    }

    @PluginMethod
    fun previewChargingAnimation(call: PluginCall) {
        val theme = call.getString("theme") ?: "neon-liquid"
        val overlay = com.stash.app.overlays.ChargingAnimationOverlay(context)
        overlay.show(theme, 75)
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun copyToClipboard(call: PluginCall) {
        val text = call.getString("text") ?: ""
        val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
        cb.setPrimaryClip(android.content.ClipData.newPlainText("Stash", text))
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun vibrate(call: PluginCall) {
        val type = call.getString("type") ?: "tap"
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!prefs.getBoolean("hapticsEnabled", true)) { call.resolve(JSObject().put("success", true)); return }
        val intensity = prefs.getInt("hapticIntensity", 80) / 100f
        @Suppress("DEPRECATION")
        val vib = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        val dur = when (type) { "tap" -> (20 * intensity).toLong(); "snap" -> (40 * intensity).toLong(); else -> (30 * intensity).toLong() }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) vib.vibrate(VibrationEffect.createOneShot(dur, (200 * intensity).toInt()))
        else @Suppress("DEPRECATION") vib.vibrate(dur)
        call.resolve(JSObject().put("success", true))
    }
}
