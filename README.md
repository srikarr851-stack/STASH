# Stash - Android Phone Enhancer

An Android app with three power features in one package:

## Features

### ⚡ Juice Drop (Charging Animations)
When you plug in your charger, a beautiful 2-3 second animation plays, then shrinks into the Aura Ring. Choose from three themes:
- **Neon Liquid**: Wavy fill that sloshes with phone tilt
- **Orbit Ring**: Glowing particles circling your battery percentage
- **Pixel Pet**: An adorable pixel creature that eats energy and celebrates at 100%

### 💫 Aura Ring (Battery Level Indicator)
A ring around your camera cutout that shows battery level:
- Lime green above 50%
- Amber 21-50%
- Hot pink at 20% and below
- Breathes while charging, sparkles at 100%
- Manual calibration for X/Y/size/thickness
- Fallback pill if no cutout detected

### 📋 Stash (Edge Shelf)
Swipe from the edge to open a shelf for text, links, and images:
- Add via Android share sheet, paste button, or drag and drop
- Tap to copy, long-press to drag into another app
- Swipe to delete with undo
- Pin important items
- Search your stash
- Stored only on your device

## Design

Gen Z "neon tactile" dark mode:
- Background: #0E0E10
- Panels: #18181C
- Hairlines: #2A2A32
- Text: #F4F4F6
- Accents: Acid lime #C6FF3D, Hot pink #FF3D9A, Electric cyan #3DF5FF

Typography: Space Grotesk + IBM Plex Mono

## Technical Stack

- **Web UI**: Vite + Vanilla JavaScript
- **Native Android**: Kotlin with Canvas and SpringAnimation
- **Bridge**: Capacitor 9
- **Build**: GitHub Actions

## Permissions

- `SYSTEM_ALERT_WINDOW` - For overlays
- `FOREGROUND_SERVICE` - Background service
- `FOREGROUND_SERVICE_SPECIAL_USE` - Special use foreground service
- `POST_NOTIFICATIONS` - Persistent notification
- `VIBRATE` - Haptic feedback
- `RECEIVE_BOOT_COMPLETED` - Restart service after reboot
- `BATTERY_STATS` - Read battery level

**No internet permission. No analytics. Your data stays on your phone.**

## Building

### Prerequisites
- Node.js 24+
- Java 21
- Android SDK with API 37

### Local Build
```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

### CI/CD
Push to `main` or `arena/**` branches to trigger automatic builds via GitHub Actions.

## Installation

Download the `app-debug.apk` from GitHub Actions artifacts and install on your Android device.

## License

MIT
