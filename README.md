<div align="center">

![Signal Press animated artwork exhibition](docs/signal-press.gif)

# Signal Press

**Turn a link and an image into artwork people can scan.**

[**Open the live studio**](https://shobhit-pixel.github.io/signal-press/studio/) · [Explore the gallery](https://shobhit-pixel.github.io/signal-press/) · [Download for Android](https://github.com/shobhit-pixel/signal-press/releases/download/v2.2.0/SignalPress.apk)

![Web](https://img.shields.io/badge/Web-Vite-d49dc0?style=flat-square&labelColor=302239)
![Mobile](https://img.shields.io/badge/Mobile-Capacitor-d49dc0?style=flat-square&labelColor=302239)
![On-device](https://img.shields.io/badge/Image_processing-On_device-d49dc0?style=flat-square&labelColor=302239)

</div>

## Pick an artwork. Give it a destination.

| Explore | Create | Export |
| :-- | :-- | :-- |
| Browse 24 original QR prints in Spiral or Orbit mode. | Paste a link, add a photo, then fit the entire image behind the QR or drag and zoom the blend. | Check the decoded destination and save a high-resolution PNG. |
| [Open the gallery](https://shobhit-pixel.github.io/signal-press/) | [Open the studio](https://shobhit-pixel.github.io/signal-press/studio/) | [See the artwork credits](https://shobhit-pixel.github.io/signal-press/credits/) |

Use **Customize design** for frames, captions, patterns, color gradients, and logos. Save a style as a preset on your own device. Image processing and QR decoding run in the browser.

## Run it locally

Requires Node.js 22.12 or later.

```sh
npm ci
npm test
npm run dev
```

<details>
<summary><strong>Website builds and GitHub Pages</strong></summary>

Run `npm run build` for a root-hosted website. Run `npm run build:pages` to create `dist/` for the GitHub Pages project URL under `/signal-press/`. The production build includes direct entry pages for the studio and credits, plus offline support.

</details>

<details>
<summary><strong>Build Android or iOS from source</strong></summary>

```sh
npm ci
npm run native:sync
```

- **Android** — Open `android/` in Android Studio, or run `./gradlew assembleDebug` from that directory. The debug APK is in `android/app/build/outputs/apk/debug/`.
- **iOS** — On a Mac with Xcode and CocoaPods, run `npx cap open ios`. Use a simulator or select an Apple development team to run it on a phone.

For an immediately installable Android test build, download [SignalPress.apk](https://github.com/shobhit-pixel/signal-press/releases/download/v2.2.0/SignalPress.apk).

</details>

<details>
<summary><strong>Artwork, fonts, and scan testing</strong></summary>

The gallery illustrations are included. To regenerate them, install Pillow and run `python scripts/make-art.py`. Font licenses are in `public/fonts/`.

The studio decodes the QR rendered for export and checks it against the input URL. For print work, test the final size and material with a phone camera.

</details>
