package com.stash.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Register custom plugin
        registerPlugin(com.stash.app.plugins.StashPlugin::class.java)
    }
}
