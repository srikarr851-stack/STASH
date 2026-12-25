package com.stash.app.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import com.stash.app.StashService

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            val prefs = context.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)
            val anyEnabled = prefs.getBoolean("juiceDropEnabled", false) ||
                    prefs.getBoolean("auraRingEnabled", false) ||
                    prefs.getBoolean("stashEnabled", false)
            
            if (anyEnabled) {
                val serviceIntent = Intent(context, StashService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(serviceIntent)
                } else {
                    context.startService(serviceIntent)
                }
            }
        }
    }
}
