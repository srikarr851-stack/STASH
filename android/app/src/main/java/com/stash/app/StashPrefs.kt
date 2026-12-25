package com.stash.app

import android.content.Context
import android.content.SharedPreferences
import android.graphics.Typeface

/**
 * Single source of truth for every persisted setting. The web UI writes through
 * the plugin, the foreground service reads live so overlays follow changes
 * without a restart.
 */
class StashPrefs(context: Context) {
    private val sp: SharedPreferences =
        context.applicationContext.getSharedPreferences("stash_prefs", Context.MODE_PRIVATE)

    // ---- features -------------------------------------------------------
    var juiceEnabled: Boolean
        get() = sp.getBoolean("juice", true)
        set(v) = put("juice", v)

    var auraEnabled: Boolean
        get() = sp.getBoolean("aura", true)
        set(v) = put("aura", v)

    var shelfEnabled: Boolean
        get() = sp.getBoolean("shelf", true)
        set(v) = put("shelf", v)

    val anyEnabled: Boolean get() = juiceEnabled || auraEnabled || shelfEnabled

    // ---- look -----------------------------------------------------------
    var theme: String
        get() = sp.getString("theme", "liquid") ?: "liquid"
        set(v) = sp.edit().putString("theme", v).apply()

    // ---- feel -----------------------------------------------------------
    var haptics: Boolean
        get() = sp.getBoolean("haptics", true)
        set(v) = put("haptics", v)

    var reducedMotion: Boolean
        get() = sp.getBoolean("reduced", false)
        set(v) = put("reduced", v)

    var intensity: Float
        get() = sp.getFloat("intensity", 0.85f)
        set(v) = sp.edit().putFloat("intensity", v.coerceIn(0f, 1f)).apply()

    // ---- onboarding -----------------------------------------------------
    var onboarded: Boolean
        get() = sp.getBoolean("onboarded", false)
        set(v) = put("onboarded", v)

    // ---- aura ring geometry (px, -1 = auto) -----------------------------
    var auraX: Int
        get() = sp.getInt("aura_x", -1)
        set(v) = sp.edit().putInt("aura_x", v).apply()

    var auraY: Int
        get() = sp.getInt("aura_y", -1)
        set(v) = sp.edit().putInt("aura_y", v).apply()

    var auraRadius: Int
        get() = sp.getInt("aura_r", 38)
        set(v) = sp.edit().putInt("aura_r", v.coerceIn(8, 200)).apply()

    var auraThickness: Int
        get() = sp.getInt("aura_t", 5)
        set(v) = sp.edit().putInt("aura_t", v.coerceIn(1, 30)).apply()

    var auraHideMedia: Boolean
        get() = sp.getBoolean("aura_hide_media", true)
        set(v) = put("aura_hide_media", v)

    // ---- cutout snapshot (written by the plugin from the activity window) --
    var hasCutout: Boolean
        get() = sp.getBoolean("cutout_has", false)
        set(v) = put("cutout_has", v)

    var cutoutX: Float
        get() = sp.getFloat("cutout_x", 0f)
        set(v) = sp.edit().putFloat("cutout_x", v).apply()

    var cutoutY: Float
        get() = sp.getFloat("cutout_y", 0f)
        set(v) = sp.edit().putFloat("cutout_y", v).apply()

    var cutoutW: Float
        get() = sp.getFloat("cutout_w", 0f)
        set(v) = sp.edit().putFloat("cutout_w", v).apply()

    var cutoutH: Float
        get() = sp.getFloat("cutout_h", 0f)
        set(v) = sp.edit().putFloat("cutout_h", v).apply()

    // ---- shelf ----------------------------------------------------------
    var shelfSide: String
        get() = sp.getString("shelf_side", "right") ?: "right"
        set(v) = sp.edit().putString("shelf_side", v).apply()

    var shelfHeightPct: Int
        get() = sp.getInt("shelf_h", 44)
        set(v) = sp.edit().putInt("shelf_h", v.coerceIn(10, 90)).apply()

    private fun put(key: String, value: Boolean) {
        sp.edit().putBoolean(key, value).apply()
    }
}

/** Shared palette + type helpers so canvas code everywhere matches the UI. */
object Skin {
    const val BG = 0xFF0E0E10.toInt()
    const val PANEL = 0xFF18181C.toInt()
    const val PANEL_2 = 0xFF1E1E24.toInt()
    const val PANEL_3 = 0xFF232329.toInt()
    const val LINE = 0xFF2A2A32.toInt()
    const val TEXT = 0xFFF4F4F6.toInt()
    const val MUTED = 0xFF8B8B96.toInt()
    const val MUTED_2 = 0xFF5F5F6B.toInt()
    const val LIME = 0xFFC6FF3D.toInt()
    const val PINK = 0xFFFF3D9A.toInt()
    const val CYAN = 0xFF3DF5FF.toInt()
    const val AMBER = 0xFFFFB03D.toInt()

    private var sans: Typeface? = null
    private var mono: Typeface? = null
    private var monoBold: Typeface? = null

    fun sans(ctx: Context): Typeface = sans ?: run {
        val tf = runCatching { Typeface.createFromAsset(ctx.assets, "fonts/SpaceGrotesk-Variable.ttf") }.getOrNull()
            ?: Typeface.create("sans-serif", Typeface.BOLD)
        sans = Typeface.create(tf, Typeface.BOLD)
        sans!!
    }

    fun mono(ctx: Context): Typeface = mono ?: run {
        val tf = runCatching { Typeface.createFromAsset(ctx.assets, "fonts/IBMPlexMono-Medium.ttf") }.getOrNull()
            ?: Typeface.MONOSPACE
        mono = tf
        mono!!
    }

    fun monoBold(ctx: Context): Typeface = monoBold ?: run {
        val tf = runCatching { Typeface.createFromAsset(ctx.assets, "fonts/IBMPlexMono-SemiBold.ttf") }.getOrNull()
            ?: Typeface.MONOSPACE
        monoBold = Typeface.create(tf, Typeface.BOLD)
        monoBold!!
    }

    fun levelColor(pct: Int): Int = when {
        pct <= 20 -> PINK
        pct <= 50 -> AMBER
        else -> LIME
    }

    fun withAlpha(color: Int, alpha: Float): Int {
        val a = (alpha.coerceIn(0f, 1f) * 255).toInt()
        return (color and 0x00FFFFFF) or (a shl 24)
    }
}
