package com.stash.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(com.stash.app.plugins.StashPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
