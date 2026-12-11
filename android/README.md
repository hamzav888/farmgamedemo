# Sunny Barn Farm for Android

A small native app that runs the game from inside the app. There is one copy of the game: the build
copies the web files from the repository root into the app's assets, so whatever is in the repo is
what ships.

```
android/
  app/                        the app: three Java files, the manifest, icons
  release.sh                  makes the signed bundle for Google Play, in one command
  build.gradle, settings.gradle, gradlew   the Gradle project (open the android folder in Android Studio)
  store/listing.md            every field for the Play Console, ready to paste
  store/                      Play icon, feature graphic and screenshots at the required sizes
  tools/                      draws the launcher icon and the feature graphic from the game's own art,
                              and plays the app in an emulator to check it (emulator-check.mjs)
```

## How it works

`MainActivity` shows one full-screen `WebView`. `GameAssets` answers every request the page makes from
the app's assets under `https://appassets.androidplatform.net/…`, a real origin, so the game's `fetch()`
calls and its saved stars (`localStorage`) work exactly as on the web. Anything that is not one of the
game's own files gets a refusal, and the app asks for **no permissions at all**, not even internet
access, so nothing can leave the app. It is landscape only and hides the system bars.

The **back button** goes one step back towards the farm (out of a mini-game, the barn or a menu); on the
farm it puts the app aside without closing it. Leaving the app **stops the sound** at once, and coming
back carries on. A device whose *Android System WebView* is older than version 87 (late 2020, rare,
because Google Play updates it by itself) gets a plain "please update" message instead of a broken game.

No libraries: no AndroidX, no Kotlin, no npm.

| Setting | Value |
| --- | --- |
| Package name | `com.hamzav.sunnybarnfarm` |
| Version | 1.0 (version code 1) |
| Minimum Android | 7.0 (API 24) |
| Target | Android 16 (API 36), which Google Play requires for new apps |

## What you need

1. **Java** (free), to sign the bundle. Either `brew install openjdk@17`, or Android Studio, which brings its own.
2. **A Google Play developer account** (a one-time registration fee to Google, and an identity check).

Android Studio is only needed if you want to run the app on your own computer or change the native code.

## Make the bundle for Google Play

Google Play takes a signed `.aab` file. The signature comes from an **upload key** that you create once
and keep safe; if it is lost, Google can reset it, but that takes a support request.

```bash
android/release.sh
```

The script builds the bundle (on this computer if the Android SDK is installed, otherwise on GitHub, for
free, from the commit that is on `main`), creates your upload key the first time, signs the bundle and
checks the signature. It asks you to choose the key's password and never stores it. The result is
`android/release/SunnyBarnFarm-1.0-1.aab`.

Keep two things safe: the key file `android/upload-key.jks` (git ignores it, so make your own copy
somewhere) and its password.

**Or in Android Studio:** *Build > Generate Signed App Bundle or APK > Android App Bundle*, choose
*Create new…* for the key store, fill in the passwords, pick the `release` variant.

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

**GitHub Actions** (`.github/workflows/android.yml`) runs on every push that touches the app or the game:

* builds the debug APK and the release bundle, and checks what went into them (the game, 506 voice clips,
  no permissions, no native code);
* runs `release.sh` with a throwaway key, checks the signed bundle with Google's `bundletool` and turns
  it into the app Google Play would install;
* plays the game by touch (`tools/emulator-check.mjs`) on Android 16, phone and tablet, and on Android 12:
  start, tap an animal, earn stars, open a mini-game, the barn at night, back button, home button, sound
  stopping and resuming, no network, stars still there after closing the app; then installs the release
  build and starts it;
* on Android 7 with its old WebView, checks for the "please update" message.

The builds and every emulator's screenshots are attached to the run. To run the same play-through on a
phone plugged in with USB debugging: install a debug build, then `node android/tools/emulator-check.mjs play`.

`.github/workflows/android-release.yml` is the build that `release.sh` starts when there is no Android SDK
on your computer.

## Decisions worth knowing

* **The privacy policy and the credits are an app shortcut.** Press and hold the app icon and choose
  *Privacy* (or Settings > Apps > Barn Farm > *Additional settings in the app*). Google Play wants the
  privacy policy inside the app and the Creative Commons recordings must be credited inside it; this
  keeps small print out of the game itself.
* **The WebView reports nothing to Google.** The manifest switches off its usage statistics and its
  Safe Browsing look-ups, to match "no data collected".
* **No internet permission.** The page's requests never reach the network, so the app cannot load
  anything from outside. If a future version needs the network, add the permission to the manifest.
* **Landscape only.** The app is declared as a game, which is what lets it keep landscape on tablets
  and foldables under Android 16.
* **The game fits each screen.** Its world is 1280 x 800; on a phone the picture grows sideways and on
  a squarer tablet up and down, showing more meadow or more barn rather than bars, and the controls
  keep clear of a camera cut-out. This lives in the web game (`StageFit` and `VIEW` in `js/util.js`);
  the emulator check confirms there are no bars on a phone and on a tablet.
