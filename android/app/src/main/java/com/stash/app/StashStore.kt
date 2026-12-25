package com.stash.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.math.max

/**
 * Stash items live in one private JSON file plus an image folder, both inside
 * the app sandbox. Nothing is uploaded anywhere: the app has no INTERNET
 * permission at all.
 */
class StashStore(context: Context) {
    private val ctx: Context = context.applicationContext
    private val file = File(ctx.filesDir, "stash_items.json")
    private val imgDir = File(ctx.filesDir, "stash_images").also { it.mkdirs() }

    @Synchronized
    fun all(): MutableList<JSONObject> {
        if (!file.exists()) return mutableListOf()
        return runCatching {
            val arr = JSONArray(file.readText())
            MutableList(arr.length()) { arr.getJSONObject(it) }
        }.getOrElse { mutableListOf() }
    }

    private fun write(items: List<JSONObject>) {
        runCatching {
            val arr = JSONArray()
            items.forEach { arr.put(it) }
            file.writeText(arr.toString())
        }
    }

    @Synchronized
    fun add(type: String, text: String, url: String, image: String? = null): JSONObject {
        val items = all()
        val item = JSONObject().apply {
            put("id", "s" + System.currentTimeMillis().toString(36) + (1000..9999).random())
            put("type", type)
            put("text", text)
            put("url", url)
            put("image", image ?: "")
            put("pinned", false)
            put("createdAt", System.currentTimeMillis())
        }
        items.add(0, item)
        write(items)
        return item
    }

    @Synchronized
    fun delete(id: String) {
        val items = all()
        val target = items.firstOrNull { it.optString("id") == id } ?: return
        val img = target.optString("image")
        if (img.isNotEmpty()) imageFile(img)?.delete()
        items.removeAll { it.optString("id") == id }
        write(items)
    }

    @Synchronized
    fun setPinned(id: String, pinned: Boolean) {
        val items = all()
        items.firstOrNull { it.optString("id") == id }?.put("pinned", pinned)
        write(items)
    }

    @Synchronized
    fun find(id: String): JSONObject? = all().firstOrNull { it.optString("id") == id }

    fun imageFile(name: String): File? {
        if (name.isEmpty()) return null
        val f = File(imgDir, name)
        return if (f.exists()) f else null
    }

    /** Copy an inbound content:// image into the sandbox, downscaled. */
    fun importImage(uri: Uri): String? = runCatching {
        val resolver = ctx.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0) return@runCatching null

        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / sample > 1600) sample *= 2
        val opts = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val bitmap = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
            ?: return@runCatching null

        val name = "img_" + System.currentTimeMillis() + ".jpg"
        val out = File(imgDir, name)
        out.outputStream().use { os ->
            bitmap.compress(Bitmap.CompressFormat.JPEG, 86, os)
        }
        bitmap.recycle()
        name
    }.getOrNull()

    /** Small base64 thumbnail the WebView can render without file:// access. */
    fun thumb(name: String, maxPx: Int = 220): String? = runCatching {
        val f = imageFile(name) ?: return@runCatching null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.absolutePath, bounds)
        if (bounds.outWidth <= 0) return@runCatching null
        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / sample > maxPx) sample *= 2
        val bmp = BitmapFactory.decodeFile(f.absolutePath, BitmapFactory.Options().apply { inSampleSize = sample })
            ?: return@runCatching null
        val out = ByteArrayOutputStream()
        bmp.compress(Bitmap.CompressFormat.JPEG, 72, out)
        bmp.recycle()
        "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }.getOrNull()

    fun bitmapFor(name: String, maxPx: Int = 720): Bitmap? = runCatching {
        val f = imageFile(name) ?: return@runCatching null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.absolutePath, bounds)
        if (bounds.outWidth <= 0) return@runCatching null
        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / sample > maxPx) sample *= 2
        BitmapFactory.decodeFile(f.absolutePath, BitmapFactory.Options().apply { inSampleSize = sample })
    }.getOrNull()
}
