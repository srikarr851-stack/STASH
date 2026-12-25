package com.stash.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Settings

/** Re-arms the service after a reboot, but only if the user had features on. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action != Intent.ACTION_BOOT_COMPLETED &&
            intent?.action != Intent.ACTION_MY_PACKAGE_REPLACED &&
            intent?.action != "android.intent.action.QUICKBOOT_POWERON"
        ) return
        val prefs = StashPrefs(context)
        if (!prefs.anyEnabled) return
        if (!Settings.canDrawOverlays(context)) return
        runCatching { StashService.start(context) }
    }
}
