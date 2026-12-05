#!/bin/bash
# Makes the signed app bundle (.aab) that Google Play asks for.
#
#     android/release.sh
#
# 1. Builds the bundle: on this computer if the Android SDK is installed, otherwise on GitHub
#    (free), from exactly the commit that is on main.
# 2. The first time, creates your upload key, android/upload-key.jks. You choose its password;
#    this script never sees or stores it (Java's own tools ask for it).
# 3. Signs the bundle with that key and checks the signature.
#
# The result is android/release/SunnyBarnFarm-<version>-<code>.aab: that is the file to upload
# in the Play Console. Needs Java 17 or newer (Android Studio brings one; or `brew install openjdk@17`).
set -euo pipefail
cd "$(dirname "$0")"

KEY=upload-key.jks
ALIAS=upload
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
die() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }

# A Mac with Xcode installed but its licence not yet accepted breaks git; the command line tools still work.
if ! git --version >/dev/null 2>&1 && [ -d /Library/Developer/CommandLineTools ]; then
  export DEVELOPER_DIR=/Library/Developer/CommandLineTools
fi

# ---------- Java ----------
find_java() {
  local c
  for c in "${JAVA_HOME:-}" \
           "/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
           /opt/homebrew/opt/openjdk@17 /opt/homebrew/opt/openjdk@21 /opt/homebrew/opt/openjdk \
           /usr/local/opt/openjdk@17 /usr/local/opt/openjdk@21 /usr/local/opt/openjdk; do
    [ -n "$c" ] || continue
    [ -x "$c/libexec/openjdk.jdk/Contents/Home/bin/jarsigner" ] && c="$c/libexec/openjdk.jdk/Contents/Home"
    if [ -x "$c/bin/jarsigner" ] && [ -x "$c/bin/keytool" ]; then echo "$c"; return 0; fi
  done
  if [ -x /usr/libexec/java_home ] && c=$(/usr/libexec/java_home 2>/dev/null) && [ -x "$c/bin/jarsigner" ]; then echo "$c"; return 0; fi
  return 1
}
JAVA=$(find_java) || die "Java was not found. Install Android Studio, or run:  brew install openjdk@17
Then run this script again."
export JAVA_HOME="$JAVA"

VERSION=$(sed -n "s/.*versionName '\(.*\)'.*/\1/p" app/build.gradle | head -1)
CODE=$(sed -n 's/.*versionCode \([0-9][0-9]*\).*/\1/p' app/build.gradle | head -1)
[ -n "$VERSION" ] && [ -n "$CODE" ] || die "Could not read the version from app/build.gradle."
mkdir -p release
OUT="release/SunnyBarnFarm-$VERSION-$CODE.aab"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
UNSIGNED="$WORK/unsigned.aab"

# ---------- 1. the bundle ----------
find_sdk() {
  local c
  for c in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" "$HOME/Library/Android/sdk" "$HOME/Android/Sdk"; do
    if [ -n "$c" ] && [ -d "$c/platforms" ]; then echo "$c"; return 0; fi
  done
  return 1
}
if [ -f keystore.properties ]; then
  die "android/keystore.properties exists, so Gradle signs the bundle by itself:
    cd android && ./gradlew bundleRelease
Remove that file to let this script do the signing instead."
fi

if SDK=$(find_sdk); then
  say "Building version $VERSION ($CODE) on this computer…"
  ANDROID_HOME="$SDK" ./gradlew --console=plain -q bundleRelease
  cp app/build/outputs/bundle/release/app-release.aab "$UNSIGNED"
else
  command -v gh >/dev/null || die "There is no Android SDK on this computer, and the GitHub command line tool (gh) is missing too.
Install Android Studio, or install gh (brew install gh) so the bundle can be built on GitHub."
  gh auth status >/dev/null 2>&1 || die "GitHub is not signed in on this computer. Run:  gh auth login"
  git fetch -q origin main
  HEAD_SHA=$(git rev-parse HEAD)
  [ "$HEAD_SHA" = "$(git rev-parse origin/main)" ] || die "This folder is not the same as main on GitHub. Commit and push (or pull) first, so the app is built from what you see here."
  [ -z "$(git status --porcelain -- .. ':!release')" ] || die "There are changes here that are not committed. Commit and push them first, or the app would be built without them."
  say "Building version $VERSION ($CODE) on GitHub (about three minutes)…"
  STARTED=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  gh workflow run android-release.yml --ref main
  RUN=""
  for _ in $(seq 1 30); do
    sleep 4
    RUN=$(gh run list --workflow android-release.yml --event workflow_dispatch --limit 5 \
            --json databaseId,headSha,createdAt \
            --jq "[.[] | select(.headSha == \"$HEAD_SHA\" and .createdAt >= \"$STARTED\")][0].databaseId // empty")
    [ -n "$RUN" ] && break
  done
  [ -n "$RUN" ] || die "The build did not start on GitHub. Look at the Actions tab of the repository."
  gh run watch "$RUN" --exit-status >/dev/null || die "The build failed on GitHub:  gh run view $RUN --log-failed"
  gh run download "$RUN" -n play-bundle -D "$WORK/dl"
  grep -q "$HEAD_SHA" "$WORK/dl/build-info.txt" || die "The downloaded bundle is not from this commit."
  cp "$WORK/dl/app-release.aab" "$UNSIGNED"
fi

# ---------- 2. the upload key ----------
# Only automated tests set SBF_TEST_STOREPASS (a throwaway key). Left unset, Java asks you for the password.
PASS=()
[ -n "${SBF_TEST_STOREPASS:-}" ] && PASS=(-storepass:env SBF_TEST_STOREPASS)

if [ ! -f "$KEY" ]; then
  say "Creating your upload key (this happens once)"
  cat <<'EOF'
Google Play checks every version you upload against this key.
Choose a password of at least 6 characters and type it twice. Nothing shows while you type.
Keep the password somewhere safe (a password manager): nobody can recover it for you.
EOF
  "$JAVA/bin/keytool" -genkeypair -keystore "$KEY" -storetype PKCS12 -alias "$ALIAS" \
      -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Sunny Barn Farm" ${PASS[@]+"${PASS[@]}"}
  [ -f "$KEY" ] || die "The key was not created."
  chmod 600 "$KEY"
fi

# ---------- 3. sign and check ----------
say "Signing the bundle (type your key's password)"
rm -f "$OUT"
"$JAVA/bin/jarsigner" -keystore "$KEY" ${PASS[@]+"${PASS[@]}"} -sigalg SHA256withRSA -digestalg SHA-256 \
    -signedjar "$OUT" "$UNSIGNED" "$ALIAS" >"$WORK/sign.log" 2>&1 || { rm -f "$OUT"; cat "$WORK/sign.log" >&2; die "Signing failed (a wrong password?)."; }
"$JAVA/bin/jarsigner" -verify "$OUT" 2>&1 | grep -q "jar verified" || { rm -f "$OUT"; die "The signature could not be verified."; }

say "Ready for Google Play"
echo "  $(cd release && pwd)/$(basename "$OUT")   ($(du -h "$OUT" | cut -f1 | tr -d ' '), version $VERSION, version code $CODE)"
cat <<EOF

Upload it in the Play Console: Testing > Internal testing > Create new release.

Look after two things, or you will need Google's help to publish updates:
  • the key file    $(pwd)/$KEY   (copy it somewhere safe; it is never put on GitHub)
  • its password
Every later upload needs a higher versionCode in android/app/build.gradle.
EOF
