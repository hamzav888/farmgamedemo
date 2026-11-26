# Sunny Barn Farm for Android

A small native app that runs the game from inside the app. There is one copy of the game: the build
copies the web files from the repository root into the app's assets, so whatever is in the repo is
what ships.

```
android/
  app/                        the app: three Java files, the manifest, icons
  build.gradle, settings.gradle, gradlew   the Gradle project (open the android folder in Android Studio)
  store/listing.md            every field for the Play Console, ready to paste
  store/                      Play icon, feature graphic and screenshots at the required sizes
  tools/                      draws the launcher icon and the feature graphic from the game's own art
```

## How it works

`MainActivity` shows one full-screen `WebView`. `GameAssets` answers every request the page makes from
the app's assets under `https://appassets.androidplatform.net/…`, a real origin, so the game's `fetch()`
calls and its saved stars (`localStorage`) work exactly as on the web. Anything that is not one of the
game's own files gets a refusal, and the app asks for **no permissions at all**, not even internet
access, so nothing can leave the app. It is landscape only and hides the system bars.

No libraries: no AndroidX, no Kotlin, no npm.

| Setting | Value |
| --- | --- |
| Package name | `com.hamzav.sunnybarnfarm` |
| Version | 1.0 (version code 1) |
| Minimum Android | 7.0 (API 24) |
| Target | Android 16 (API 36), which Google Play requires for new apps |

## What you need

1. **Android Studio** (free). It brings the Android SDK and the Java it needs.
2. **A Google Play developer account** (a one-time registration fee to Google).

## Run it

Open the `android` folder in Android Studio, wait for the first sync, pick an emulator or plug in a
phone, press Run.

## Make the bundle for Google Play

Google Play takes a signed `.aab` file. The signature comes from an **upload key** that you create once
and keep safe; if it is lost, Google can reset it, but that takes a support request.

**In Android Studio:** *Build > Generate Signed App Bundle or APK > Android App Bundle*, choose
*Create new…* for the key store, fill in the passwords, pick the `release` variant. The bundle lands in
`android/app/release/app-release.aab`.

**Or from a terminal**, once, to create the key (it asks you to choose a password):

```bash
keytool -genkeypair -v -keystore android/upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties` with your own values (this file and the key are in
`.gitignore` and must never be committed):

```
storeFile=upload-key.jks
storePassword=<your password>
keyAlias=upload
keyPassword=<your password>
```

and build:

```bash
cd android && ./gradlew bundleRelease
```

The signed bundle is `android/app/build/outputs/bundle/release/app-release.aab`.

## Put it on Google Play

1. In the [Play Console](https://play.google.com/console) choose *Create app* and fill it in from `store/listing.md`.
2. *Testing > Internal testing > Create new release*, upload the `.aab`, accept Play App Signing, roll out.
3. Add your own Google account as a tester and install it from the link Play gives you.
4. Fill in the store listing and the *App content* declarations from `store/listing.md`.
5. Run the closed test Google requires for new accounts (12 testers, 14 days), then apply for production.

Every upload needs a higher `versionCode` in `app/build.gradle`.

## Changing things

| To change | Do this |
| --- | --- |
| The game | Edit the web files in the repository root as usual. The next build picks them up. |
| Package name, version, minimum Android | `app/build.gradle`. |
| The credits page | Edit `CREDITS.md` in the repository root. The build copies it into the app. |
| Launcher icon, feature graphic | `tools/art.html`, then `node android/tools/make-art.mjs` with the dev server running. |
| Screenshots | `node ios/tools/store-screenshots.mjs --play` with the dev server running. |

## Checks

**GitHub Actions** (`.github/workflows/android.yml`) builds the debug APK and the release bundle on every
push that touches `android/`, checks what went into them and that the app asks for no permissions, and
runs it once in an emulator. The APK, the (unsigned) bundle and the emulator screenshots are attached to
the run.

## Decisions worth knowing

* **Credits are an app shortcut.** Press and hold the app icon and choose *Credits*. The Creative Commons
  recordings must be credited inside the app, and this keeps small print out of the game itself.
* **No internet permission.** The page's requests never reach the network, so the app cannot load
  anything from outside. If a future version needs the network, add the permission to the manifest.
* **Landscape only.** The app is declared as a game, which is what lets it keep landscape on tablets
  and foldables under Android 16.
