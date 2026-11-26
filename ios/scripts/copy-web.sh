#!/bin/sh
# Copies the game (the web files in the repository root) into the app bundle's www folder.
# Xcode runs this on every build, so the app always ships the game as it is in the repo.
# By hand:  ios/scripts/copy-web.sh <repo root> <destination folder>
set -eu

SRC="${1:-${SRCROOT}/..}"
DST="${2:-${TARGET_BUILD_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}/www}"

if [ ! -f "$SRC/index.html" ]; then
  echo "error: the game's index.html was not found in $SRC" >&2
  exit 1
fi

rm -rf "$DST"
mkdir -p "$DST/icons"

cp "$SRC/index.html" "$DST/index.html"
for dir in css js fonts minigames music sfx voice; do
  if [ ! -d "$SRC/$dir" ]; then
    echo "error: the game's $dir folder was not found in $SRC" >&2
    exit 1
  fi
  cp -R "$SRC/$dir" "$DST/$dir"
done
# the page only links its small icons; the big ones are the store and home-screen art
cp "$SRC"/icons/favicon-*.png "$SRC/icons/apple-touch-icon.png" "$DST/icons/"

find "$DST" -name '.DS_Store' -delete
echo "Copied the game into $DST"
