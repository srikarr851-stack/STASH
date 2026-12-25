# Credits

## Fonts (SIL Open Font License 1.1)

- **Space Grotesk** — Florian Karsten, © 2018 Florian Karsten Type Foundry.
  Bundled through `@fontsource-variable/space-grotesk` for the web UI and converted to
  `SpaceGrotesk-Variable.ttf` in `android/app/src/main/assets/fonts` for the native overlays.
- **IBM Plex Mono** — © 2017 IBM Corp.
  Bundled through `@fontsource/ibm-plex-mono` and converted to
  `IBMPlexMono-Regular/Medium/SemiBold.ttf` for the native overlays.

Both fonts are licensed under the SIL Open Font License, which permits bundling and
redistribution inside an application.

## Art

Every visual in this repo is drawn in code: SVG/Canvas in the web UI, `Canvas` +
`Path` in Kotlin for the overlays, adaptive-icon vector drawables for the launcher and
splash. The pixel creature "Pip" is defined by a 14×14 character grid authored for this
project (`PET` in `JuiceDropView.kt` and `PET_MAP` in `src/previews.js`). No third-party
characters, sprites or stock art are used.

## Libraries

Capacitor 9 (MIT), Vite (MIT), androidx.dynamicanimation (Apache-2.0), Fontsource (MIT).
