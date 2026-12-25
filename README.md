# STASH

An Android phone enhancer with three superpowers in one thin app. Neon-tactile dark UI,
spring physics everywhere, and **no INTERNET permission at all** — your stash never leaves
the phone.

| Feature | What it does |
| --- | --- |
| **Juice Drop** | Full-screen charge animation the moment the cable goes in (~2.4 s), then it physically shrinks into the Aura Ring. Three themes: **Neon Liquid** (tide that sloshes with the phone's tilt), **Orbit Ring** (34 particles orbiting the %), **Pixel Pet** ("Pip", an original 14×14 pixel creature that eats energy, naps under 20 % and celebrates at 100 %). Tap anywhere to dismiss. |
| **Aura Ring** | Battery arc drawn around the camera cutout, read from `DisplayCutout` with manual X/Y/radius/thickness calibration and a fallback pill when the display has no cutout. Lime above 50 %, amber 21–50 %, hot pink at ≤ 20 %. Breathes while charging, sparkles at 100 %, **never blocks touches**. |
| **Edge Shelf** | Swipe the jelly handle and a native shelf slides out: text, links and images. Add via the Android share sheet, the paste button or drag-and-drop. Tap to copy, long-press to drag into another app (FileProvider), swipe to delete with undo, pin, search. Handle side and length are adjustable. |

![Stash](branding/stash-logo-card.png)

## Screens (WebView UI, Vite + vanilla JS)

- **Onboarding** — live permission status, one CTA, honest copy about what Android allows.
- **Home** — Aura hero with rolling digits, one liquid toggle per feature, quick actions.
- **Theme Studio** — live Canvas previews of all three Juice Drop themes + "play the real overlay".
- **Stash library** — search, filters, pin, copy, share-out, swipe-to-delete with undo.
- **Tune** — cutout calibration map, ring radius/stroke, shelf side/height, effect intensity,
  haptics, reduced motion, live permission list, service restart.

Design: `#0E0E10` / `#18181C` panels, `#2A2A32` hairlines, Space Grotesk + IBM Plex Mono
(bundled locally, OFL — see `CREDITS.md`), accents acid lime `#C6FF3D`, hot pink `#FF3D9A`,
electric cyan `#3DF5FF`.

## Native side (Kotlin, no third-party UI)

Everything that has to draw **over other apps** is native Kotlin + Canvas:

```
android/app/src/main/java/com/stash/app/
├── MainActivity.kt          single activity + share-sheet target + paste
├── StashPlugin.kt           Capacitor bridge (status, config, items, permissions, haptics)
├── StashService.kt          ONE foreground service (specialUse) for all three features
├── BootReceiver.kt          re-arms the service after reboot if enabled
├── StashPrefs.kt            shared settings + palette/type helpers
├── StashStore.kt            private JSON + JPG image store, tiny-file thumbnails
├── Haptics.kt               distinct tap / snap / delete / full-charge patterns
├── ui/Springs.kt            androidx SpringAnimation wrappers
└── overlay/
    ├── JuiceDropView.kt     three themes, accelerometer slosh, shrink-into-ring
    ├── AuraRingView.kt      cutout ring, breathing, sparkles, pill fallback
    ├── ShelfHandleView.kt   jelly-stretch edge handle
    └── ShelfView.kt         canvas shelf: cascade, swipe-delete particles, drag-out, search
```

- `TYPE_APPLICATION_OVERLAY` windows; the ring is `FLAG_NOT_FOCUSABLE | FLAG_NOT_TOUCHABLE`.
- Battery + power receivers registered **at runtime inside the service** (never in the manifest).
- Animation loops only run while something is visible; static states stop the ticker.
- Images leave the app through `FileProvider` (`${applicationId}.fileprovider`).

## Permissions

```
SYSTEM_ALERT_WINDOW            overlays
FOREGROUND_SERVICE(._SPECIAL_USE)
POST_NOTIFICATIONS             one quiet row for the service
VIBRATE                        haptics
RECEIVE_BOOT_COMPLETED         restart after reboot if enabled
REQUEST_IGNORE_BATTERY_OPTIMIZATIONS   optional, user-initiated
```

No Accessibility service. No INTERNET. No analytics. No cloud.

## Build

```bash
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

Requires Node 24 (Capacitor 9 CLI) and Java 21. The APK is produced by
`.github/workflows/build-apk.yml` on every push to `main` or `arena/**` and uploaded as the
`app-debug` artifact.

### Brand assets

`branding/stash-logo-card.png` and `branding/stash-icon.png` are generated from the same
code-drawn geometry as the launcher icon:

```bash
/tmp/fontenv/bin/python tools/make-logo.py   # SVG outlines from the bundled TTFs
npm i --no-save sharp && node tools/render-logo.mjs
```

### Local UI preview

```bash
npm run dev     # http://localhost:5173 — runs the WebView UI with a browser mock bridge
```

`tools/smoke.mjs` boots the built bundle in jsdom and clicks through onboarding, the studio,
the composer and the library (`npm i --no-save jsdom && node tools/smoke.mjs`).

## What Android actually allows (no promises we can't keep)

- **No lock-screen overlays.** Android blocks `TYPE_APPLICATION_OVERLAY` over the keyguard and
  the notification shade — the ring simply isn't drawn there.
- Hiding the ring during fullscreen video/games is **best-effort**: it uses
  `AudioManager.isMusicActive()` while not charging, so it catches media playback, not every game.
- Reading the clipboard is only done while the app is in front (Android has blocked background
  clipboard reads since Android 10); the shelf's "add" button opens the app to paste.
- Dragging an item from an overlay into another app uses a global drag with URI read grants; a
  few launchers refuse overlay drags, in which case Stash falls back to the share sheet.
