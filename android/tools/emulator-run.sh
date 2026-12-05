#!/bin/bash
# What the GitHub build runs inside each emulator (see .github/workflows/android.yml).
#
#   android/tools/emulator-run.sh play      the full play-through, the credits page, then the release build
#   android/tools/emulator-run.sh outdated  a device whose WebView is too old for the game
#
# Expects artifacts/app-debug.apk and artifacts/release-universal.apk, and writes screenshots to shots/.
set -uo pipefail
MODE=${1:-play}
PKG=com.hamzav.sunnybarnfarm
SHOTS=shots
mkdir -p "$SHOTS"
fail=0

# The first time any app goes full screen, Android covers it with a "Viewing full screen" tip that
# swallows touches until "Got it" is pressed. Record it as already seen, the way a used phone has it.
# Android 12 picks the setting up at once; newer versions only read it when they start, so restart those.
adb shell settings put secure immersive_mode_confirmations confirmed
if [ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -ge 33 ]; then
  echo "Restarting the emulator so it knows the full-screen tip has been seen…"
  adb reboot
  adb wait-for-device
  for _ in $(seq 1 90); do
    [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break
    sleep 2
  done
  sleep 15
  adb shell input keyevent 82 >/dev/null 2>&1      # past the lock screen, if there is one
  adb shell settings get secure immersive_mode_confirmations
fi

adb install -r artifacts/app-debug.apk
node android/tools/emulator-check.mjs "$MODE" "$SHOTS" || fail=1

if [ "$MODE" = play ]; then
  echo; echo "Privacy and credits page (press and hold the app icon > Privacy)"
  adb shell am start -W -n "$PKG/.CreditsActivity"
  sleep 4
  adb exec-out screencap -p > "$SHOTS/8-privacy-and-credits.png"
  adb shell uiautomator dump /sdcard/credits.xml >/dev/null
  if adb shell cat /sdcard/credits.xml | grep -q "does not collect, store or share"; then echo "  ok   the privacy policy is shown"; else echo "  FAIL the privacy policy text is missing"; fail=1; fi
  if adb shell cat /sdcard/credits.xml | grep -q "Orpheus"; then echo "  ok   the credits are shown"; else echo "  FAIL the credits text is missing"; fail=1; fi
  adb shell input keyevent 4

  echo; echo "The release build, as Google Play would install it"
  adb uninstall "$PKG" >/dev/null
  adb install artifacts/release-universal.apk
  adb shell am start -W -n "$PKG/.MainActivity"
  sleep 25
  adb exec-out screencap -p > "$SHOTS/9-release-start.png"
  if [ -f "$SHOTS/start-button.txt" ]; then
    # where "Let's Play!" was on this screen during the play-through above
    adb shell input tap $(cat "$SHOTS/start-button.txt")
    sleep 15
    adb exec-out screencap -p > "$SHOTS/10-release-playing.png"
  fi
  if adb shell pidof "$PKG" >/dev/null; then echo "  ok   the release build is running"; else echo "  FAIL the release build is not running"; fail=1; fi
  if adb shell dumpsys package "$PKG" | grep -E "^\s+(flags|pkgFlags)=" | grep -q DEBUGGABLE; then echo "  FAIL the release build is debuggable"; fail=1; else echo "  ok   the release build is not debuggable"; fi
  if adb shell dumpsys package "$PKG" | grep -q "android.permission\.[A-Z_]*: granted=true"; then
    adb shell dumpsys package "$PKG" | grep "granted=true"
    echo "  FAIL the release build holds a permission"; fail=1
  else echo "  ok   the release build holds no permissions"; fi
  if [ ! -s "$SHOTS/9-release-start.png" ] || [ ! -f "$SHOTS/start-button.txt" ]; then
    echo "  FAIL the release build could not be started and tapped"; fail=1
  fi
fi

adb logcat -d > "$SHOTS/logcat.txt" 2>/dev/null
if grep -A3 "FATAL EXCEPTION" "$SHOTS/logcat.txt" | grep -q "Process: $PKG"; then
  echo "  FAIL the app crashed:"; grep -A14 "FATAL EXCEPTION" "$SHOTS/logcat.txt" | head -60; fail=1
else
  echo "  ok   no crashes in the device log"
fi
# keep the log small: the lines about the app and its web view only
grep -E "$PKG|chromium|AndroidRuntime|WebView" "$SHOTS/logcat.txt" | tail -300 > "$SHOTS/log.txt"; rm -f "$SHOTS/logcat.txt"

exit $fail
