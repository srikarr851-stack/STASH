package com.stash.app.plugins

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.stash.app.StashService
import org.json.JSONArray
import org.json.JSONObject

@CapacitorPlugin(name = "StashPlugin")
class StashPlugin : Plugin() {

    companion object {
        private const val PREFS_NAME = "stash_prefs"
    }

    @PluginMethod
    fun getPreferences(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val result = JSObject()
        
        result.put("onboarded", prefs.getBoolean("onboarded", false))
        result.put("juiceDropEnabled", prefs.getBoolean("juiceDropEnabled", false))
        result.put("auraRingEnabled", prefs.getBoolean("auraRingEnabled", false))
        result.put("stashEnabled", prefs.getBoolean("stashEnabled", false))
        result.put("juiceDropTheme", prefs.getString("juiceDropTheme", "neon-liquid"))
        result.put("auraRingX", prefs.getInt("auraRingX", 0))
        result.put("auraRingY", prefs.getInt("auraRingY", 0))
        result.put("auraRingSize", prefs.getInt("auraRingSize", 60))
        result.put("auraRingThickness", prefs.getInt("auraRingThickness", 4))
        result.put("edgeHandleSide", prefs.getString("edgeHandleSide", "right"))
        result.put("edgeHandleHeight", prefs.getInt("edgeHandleHeight", 50))
        result.put("hapticsEnabled", prefs.getBoolean("hapticsEnabled", true))
        result.put("hapticIntensity", prefs.getInt("hapticIntensity", 80))
        result.put("effectIntensity", prefs.getInt("effectIntensity", 100))
        result.put("reducedMotion", prefs.getBoolean("reducedMotion", false))
        
        call.resolve(result)
    }

    @PluginMethod
    fun savePreferences(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val editor = prefs.edit()
        
        val data = call.data
        editor.putBoolean("onboarded", data.optBoolean("onboarded", false))
        editor.putBoolean("juiceDropEnabled", data.optBoolean("juiceDropEnabled", false))
        editor.putBoolean("auraRingEnabled", data.optBoolean("auraRingEnabled", false))
        editor.putBoolean("stashEnabled", data.optBoolean("stashEnabled", false))
        editor.putString("juiceDropTheme", data.optString("juiceDropTheme", "neon-liquid"))
        editor.putInt("auraRingX", data.optInt("auraRingX", 0))
        editor.putInt("auraRingY", data.optInt("auraRingY", 0))
        editor.putInt("auraRingSize", data.optInt("auraRingSize", 60))
        editor.putInt("auraRingThickness", data.optInt("auraRingThickness", 4))
        editor.putString("edgeHandleSide", data.optString("edgeHandleSide", "right"))
        editor.putInt("edgeHandleHeight", data.optInt("edgeHandleHeight", 50))
        editor.putBoolean("hapticsEnabled", data.optBoolean("hapticsEnabled", true))
        editor.putInt("hapticIntensity", data.optInt("hapticIntensity", 80))
        editor.putInt("effectIntensity", data.optInt("effectIntensity", 100))
        editor.putBoolean("reducedMotion", data.optBoolean("reducedMotion", false))
        
        editor.apply()
        
        // Refresh service if running
        val serviceIntent = Intent(context, StashService::class.java)
        serviceIntent.action = "REFRESH"
        try {
            context.startService(serviceIntent)
        } catch (_: Exception) {}
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun getStashItems(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val itemsJson = prefs.getString("stash_items", "[]") ?: "[]"
        
        val result = JSONArray(itemsJson)
        call.resolve(JSObject().put("items", result))
    }

    @PluginMethod
    fun saveStashItems(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val items = call.data.optJSONArray("items")
        
        val editor = prefs.edit()
        editor.putString("stash_items", items?.toString() ?: "[]")
        editor.apply()
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun startService(call: PluginCall) {
        val serviceIntent = Intent(context, StashService::class.java)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
        } catch (e: Exception) {
            val result = JSObject()
            result.put("success", false)
            result.put("error", e.message)
            call.resolve(result)
            return
        }
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun stopService(call: PluginCall) {
        val serviceIntent = Intent(context, StashService::class.java)
        serviceIntent.action = "STOP"
        try {
            context.startService(serviceIntent)
        } catch (_: Exception) {}
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) {
        val result = JSObject()
        
        // Check overlay permission
        result.put("alertWindow", Settings.canDrawOverlays(context))
        
        // Check notification permission (Android 13+)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val notifManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            result.put("notifications", notifManager.areNotificationsEnabled())
        } else {
            result.put("notifications", true)
        }
        
        result.put("foregroundService", true)
        
        call.resolve(result)
    }

    @PluginMethod
    fun requestPermission(call: PluginCall) {
        val permission = call.getString("permission")
        
        when (permission) {
            "alertWindow" -> {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${context.packageName}")
                )
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            }
            "notifications" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    activity.requestPermissions(
                        arrayOf("android.permission.POST_NOTIFICATIONS"),
                        1001
                    )
                }
            }
        }
        
        val result = JSObject()
        result.put("granted", true)
        call.resolve(result)
    }

    @PluginMethod
    fun getBatteryLevel(call: PluginCall) {
        val ifilter = Intent(Intent.ACTION_BATTERY_CHANGED)
        val batteryStatus = context.registerReceiver(null, ifilter)
        val level = batteryStatus?.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) ?: 0
        val scale = batteryStatus?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val percentage = if (scale > 0) (level * 100) / scale else 0
        val isCharging = batteryStatus?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) == BatteryManager.BATTERY_STATUS_CHARGING
        
        val result = JSObject()
        result.put("level", percentage)
        result.put("isCharging", isCharging)
        call.resolve(result)
    }

    @PluginMethod
    fun previewChargingAnimation(call: PluginCall) {
        val theme = call.getString("theme") ?: "neon-liquid"
        
        val ifilter = Intent(Intent.ACTION_BATTERY_CHANGED)
        val batteryStatus = context.registerReceiver(null, ifilter)
        val level = batteryStatus?.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) ?: 75
        val scale = batteryStatus?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val percentage = if (scale > 0) (level * 100) / scale else level
        
        // Show preview overlay
        val overlay = com.stash.app.overlays.ChargingAnimationOverlay(context)
        overlay.show(theme, percentage)
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun addStashItem(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val itemsJson = prefs.getString("stash_items", "[]") ?: "[]"
        val items = JSONArray(itemsJson)
        
        val item = JSONObject()
        item.put("id", System.currentTimeMillis().toString())
        item.put("type", call.getString("type") ?: "text")
        item.put("content", call.getString("content") ?: "")
        item.put("pinned", false)
        item.put("createdAt", System.currentTimeMillis())
        
        items.put(item)
        
        val editor = prefs.edit()
        editor.putString("stash_items", items.toString())
        editor.apply()
        
        val result = JSObject()
        result.put("success", true)
        result.put("id", item.getString("id"))
        call.resolve(result)
    }

    @PluginMethod
    fun removeStashItem(call: PluginCall) {
        val id = call.getString("id")
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val itemsJson = prefs.getString("stash_items", "[]") ?: "[]"
        val items = JSONArray(itemsJson)
        
        val newItems = JSONArray()
        for (i in 0 until items.length()) {
            val item = items.getJSONObject(i)
            if (item.optString("id") != id) {
                newItems.put(item)
            }
        }
        
        val editor = prefs.edit()
        editor.putString("stash_items", newItems.toString())
        editor.apply()
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun copyToClipboard(call: PluginCall) {
        val text = call.getString("text") ?: ""
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
        clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Stash", text))
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }

    @PluginMethod
    fun vibrate(call: PluginCall) {
        val type = call.getString("type") ?: "tap"
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        
        if (!prefs.getBoolean("hapticsEnabled", true)) {
            call.resolve(JSObject().put("success", true))
            return
        }
        
        val intensity = prefs.getInt("hapticIntensity", 80) / 100f
        
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vibratorManager.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
        
        val duration = when (type) {
            "tap" -> (20 * intensity).toLong()
            "snap" -> (40 * intensity).toLong()
            "delete" -> (60 * intensity).toLong()
            "charge" -> (100 * intensity).toLong()
            else -> (30 * intensity).toLong()
        }
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(duration, (200 * intensity).toInt()))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(duration)
        }
        
        val result = JSObject()
        result.put("success", true)
        call.resolve(result)
    }
}
