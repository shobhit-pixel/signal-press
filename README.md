# Signal Press

Signal Press is an animated gallery of 24 original QR prints and a visual QR editor. QR generation, image processing, QR decoding, and PNG export run on-device. The QR directs scanners to the entered URL.

## Website and installable app

Requires Node.js 22.12 or newer. From the project directory:

```sh
npm ci
npm test
npm run dev
```

For production, run `npm run build` and serve `dist/` from the root of an HTTPS origin. Route pages are included as directory index files. Configure the host to serve `404.html` for missing pages. A service worker precaches the editor and gallery after the first online visit. On phones, use **Install app** or the browser's **Add to Home Screen** command.

## Native mobile projects

```sh
npm ci
npm run native:sync
```

- **Android:** Use Android Studio with the SDK listed in `android/variables.gradle` and a compatible JDK. Open `android/` or run `./gradlew assembleDebug` from that directory. The debug APK is in `android/app/build/outputs/apk/debug/`.
- **iOS:** On a Mac with Xcode and CocoaPods, run `npx cap open ios`. Select a simulator or configure an Apple development team to run on a physical device.

The native apps bundle the web assets. Native export opens the platform share sheet so you can save or send the PNG. Production distribution requires signing and a store account for each platform.

## Artwork and tests

The original gallery images are included. To regenerate them, use Python with Pillow and run `python scripts/make-art.py`. Font licenses are in `public/fonts/`.

`npm test` checks URL validation, the gallery destinations, export geometry, and the subject mask. The editor independently decodes a sample of the exact canvas rendered for export. Test any QR intended for printing on physical devices and the final print material.
