package com.stash.app

import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Toast
import androidx.core.view.WindowCompat
import com.getcapacitor.BridgeActivity

/**
 * The only activity. Doubles as the Android share-sheet target so anything can
 * be pushed into the stash, and as the foreground place where reading the
 * clipboard is actually legal.
 */
class MainActivity : BridgeActivity() {

    companion object {
        const val EXTRA_PASTE = "stash_paste"
    }

    private val store by lazy { StashStore(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(StashPlugin::class.java)
        super.onCreate(savedInstanceState)
        // edge-to-edge so the cutout insets are real and the UI can run to the edges
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = android.graphics.Color.TRANSPARENT
        window.navigationBarColor = android.graphics.Color.TRANSPARENT
        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        if (intent?.getBooleanExtra(EXTRA_PASTE, false) == true) {
            intent?.removeExtra(EXTRA_PASTE)
            grabClipboard()
        }
    }

    private fun handleIntent(intent: Intent?) {
        if (intent == null) return
        when (intent.action) {
            Intent.ACTION_SEND -> {
                val type = intent.type ?: "text/plain"
                if (type.startsWith("image/")) {
                    @Suppress("DEPRECATION")
                    val uri: Uri? = intent.getParcelableExtra(Intent.EXTRA_STREAM)
                    if (uri != null) {
                        Thread {
                            val name = store.importImage(uri)
                            runOnUiThread {
                                if (name != null) {
                                    store.add("image", intent.getStringExtra(Intent.EXTRA_TEXT) ?: "image", "", name)
                                    toast("Image stashed")
                                } else {
                                    toast("Couldn't read that image")
                                }
                                StashBus.emit("items")
                            }
                        }.start()
                    }
                    intent.action = null
                    return
                }
                val text = intent.getStringExtra(Intent.EXTRA_TEXT)
                    ?: intent.getStringExtra(Intent.EXTRA_SUBJECT)
                if (!text.isNullOrBlank()) {
                    val isUrl = text.trim().startsWith("http://") || text.trim().startsWith("https://")
                    store.add(if (isUrl) "link" else "text", text.trim(), if (isUrl) text.trim() else "")
                    toast("Stashed")
                    StashBus.emit("items")
                }
                intent.action = null
            }
            Intent.ACTION_PROCESS_TEXT -> {
                val text = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
                if (!text.isNullOrBlank()) {
                    val isUrl = text.trim().startsWith("http")
                    store.add(if (isUrl) "link" else "text", text.trim(), if (isUrl) text.trim() else "")
                    StashBus.emit("items")
                }
                intent.action = null
            }
        }
    }

    private fun grabClipboard() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        val clip = cm?.primaryClip
        val text = if (clip != null && clip.itemCount > 0) clip.getItemAt(0).coerceToText(this)?.toString() else null
        if (text.isNullOrBlank()) {
            toast("Clipboard is empty")
            return
        }
        val trimmed = text.trim()
        val isUrl = trimmed.startsWith("http://") || trimmed.startsWith("https://")
        store.add(if (isUrl) "link" else "text", trimmed, if (isUrl) trimmed else "")
        toast("Stashed from clipboard")
        StashBus.emit("items")
    }

    private fun toast(msg: String) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
    }
}

/** Tiny in-process bus so the WebView can refresh the moment a share lands. */
object StashBus {
    var listener: ((String) -> Unit)? = null
    fun emit(event: String) {
        listener?.invoke(event)
    }
}
