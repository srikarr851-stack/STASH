package com.stash.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.stash.app.overlays.AuraRingOverlay
import com.stash.app.overlays.ChargingAnimationOverlay
import com.stash.app.overlays.EdgeShelfOverlay

class StashService : Service() {

    companion object {
        const val CHANNEL_ID = "stash_service_channel"
        const val NOTIFICATION_ID = 1
        const val PREFS_NAME = "stash_prefs"
    }

    private var chargingAnimationOverlay: ChargingAnimationOverlay? = null
    private var auraRingOverlay: AuraRingOverlay? = null
    private var edgeShelfOverlay: EdgeShelfOverlay? = null

    private var currentBatteryLevel = 0
    private var isCharging = false

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            when (intent.action) {
                Intent.ACTION_POWER_CONNECTED -> {
                    isCharging = true
                    updateBatteryLevel(context)
                    if (isJuiceDropEnabled()) {
                        showChargingAnimation()
                    }
                }
                Intent.ACTION_POWER_DISCONNECTED -> {
                    isCharging = false
                    chargingAnimationOverlay?.hide()
                    updateAuraRing()
                }
                Intent.ACTION_BATTERY_CHANGED -> {
                    updateBatteryLevel(context)
                    updateAuraRing()
                }
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, createNotification())

        // Register receivers
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
            addAction(Intent.ACTION_BATTERY_CHANGED)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(powerReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(powerReceiver, filter)
        }

        // Initialize overlays based on enabled features
        initializeOverlays()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            "REFRESH" -> {
                destroyOverlays()
                initializeOverlays()
            }
            "STOP" -> {
                destroyOverlays()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
        }
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        super.onDestroy()
        try {
            unregisterReceiver(powerReceiver)
        } catch (_: Exception) {}
        destroyOverlays()
    }

    private fun initializeOverlays() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

        if (prefs.getBoolean("juiceDropEnabled", false)) {
            chargingAnimationOverlay = ChargingAnimationOverlay(this)
        }

        if (prefs.getBoolean("auraRingEnabled", false)) {
            auraRingOverlay = AuraRingOverlay(this)
            auraRingOverlay?.update(currentBatteryLevel, isCharging)
        }

        if (prefs.getBoolean("stashEnabled", false)) {
            edgeShelfOverlay = EdgeShelfOverlay(this)
        }
    }

    private fun destroyOverlays() {
        chargingAnimationOverlay?.destroy()
        chargingAnimationOverlay = null
        auraRingOverlay?.destroy()
        auraRingOverlay = null
        edgeShelfOverlay?.destroy()
        edgeShelfOverlay = null
    }

    private fun isJuiceDropEnabled(): Boolean {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean("juiceDropEnabled", false)
    }

    private fun showChargingAnimation() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val theme = prefs.getString("juiceDropTheme", "neon-liquid") ?: "neon-liquid"
        chargingAnimationOverlay?.show(theme, currentBatteryLevel)
    }

    private fun updateBatteryLevel(context: Context) {
        val ifilter = IntentFilter(Intent.ACTION_BATTERY_CHANGED)
        val batteryStatus = context.registerReceiver(null, ifilter)
        currentBatteryLevel = batteryStatus?.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) ?: 0
        val scale = batteryStatus?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        currentBatteryLevel = if (scale > 0) (currentBatteryLevel * 100) / scale else currentBatteryLevel
        isCharging = batteryStatus?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) == BatteryManager.BATTERY_STATUS_CHARGING
    }

    private fun updateAuraRing() {
        auraRingOverlay?.update(currentBatteryLevel, isCharging)
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.notification_channel_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = getString(R.string.notification_channel_description)
                setShowBadge(false)
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun createNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Stash Active")
            .setContentText("Enhancing your phone experience")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .build()
    }
}
