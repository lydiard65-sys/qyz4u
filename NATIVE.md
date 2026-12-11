# QYZ4U native wrappers (Capacitor 9)

The web app at the repo root is unchanged and is still what GitHub Pages serves. Capacitor wraps the same files.

## How it fits together
- `npm run build:web` copies the static web files into `www/` (build output, not committed).
- `npx cap sync` copies `www/` into `android/app/src/main/assets/public` and `ios/App/App/public` (also not committed).
- Unlock codes use the same `unlock.js` in the web app and in both native projects, so a code that works on the website works in the app.
- No native payment code is included. Apple in-app purchase is not added yet.

## Android (`android/`)
Needs JDK 21 and the Android SDK (platform 37). Then:
```
npm install
npm run cap:sync
cd android && ./gradlew assembleDebug        # debug APK: android/app/build/outputs/apk/debug/
```
A Play Store release also needs a signing key (kept private, never committed) and `./gradlew bundleRelease`.

## iOS (`ios/`)
Generated on Linux with Swift Package Manager (no CocoaPods). Building needs a Mac with Xcode:
```
npm install
npm run cap:sync
npx cap open ios        # opens ios/App/App.xcodeproj in Xcode
```
In Xcode: choose the Apple developer team under Signing & Capabilities, confirm the bundle ID, then build to a device or archive for TestFlight / App Store.

## Still to decide before a store release
- App ID / bundle ID: `capacitor.config.json` uses the placeholder `com.qyz4u.app`. It cannot be changed after the first store upload.
- App icon and splash: the native projects still have the Capacitor default icon and splash. App Store needs a 1024x1024 icon.
- Apple in-app purchase for the couple pass (A$1.39), restore purchases, and App Store review notes (the app honours web-issued unlock codes, which Apple only allows if the same pass is also sold through in-app purchase).
- Privacy labels / Data safety forms, age rating 18+.
