#!/bin/sh
# Archives the app and uploads it to App Store Connect (where it appears under TestFlight).
# Needs Xcode, an Apple Developer Program membership, and Xcode signed in to that account
# (Xcode > Settings > Accounts). The team id is on developer.apple.com/account under Membership.
#
#   TEAM_ID=ABCDE12345 ios/release.sh
#
# The same thing by hand: open the project in Xcode, choose "Any iOS Device", then
# Product > Archive and Distribute App > App Store Connect.
set -eu

: "${TEAM_ID:?Set TEAM_ID to your 10-character Apple Developer team id}"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/build"
ARCHIVE="$OUT/SunnyBarnFarm.xcarchive"

rm -rf "$OUT"
xcodebuild -project "$HERE/SunnyBarnFarm.xcodeproj" -scheme SunnyBarnFarm -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM_ID" archive

xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportOptionsPlist "$HERE/ExportOptions.plist" \
  -exportPath "$OUT/export" -allowProvisioningUpdates

echo "Uploaded. The build appears in App Store Connect > TestFlight after Apple finishes processing it."
