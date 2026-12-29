#!/usr/bin/env bash
# Builds the Release app and installs it. This is also how the app is updated:
#   git pull && scripts/install-app.sh
#
#   scripts/install-app.sh --build-only    build and check, install nothing
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

fail() { echo "FAIL  $*" >&2; exit 1; }
build_only=0
case ${1:-} in
  "") ;;
  --build-only) build_only=1 ;;
  *) fail "unknown option: $1" ;;
esac

# Odd codes are Release builds: the tag's code, plus 2 for each commit after it.
settings=()
if tag=$(git describe --tags --abbrev=0 --match '[0-9][0-9][0-9][0-9][0-9][0-9]01' 2>/dev/null); then
  commits=$(git rev-list --count "$tag..HEAD")
  [ "$commits" -le 49 ] || fail "$commits commits since $tag; run scripts/release.sh first"
  settings=(CURRENT_PROJECT_VERSION=$((tag + 2 * commits)))
fi

out=.build/release
app=$out/Build/Products/Release/Daybreak.app
mkdir -p "$out"
rm -rf "$app"
echo "build Release at $(git rev-parse --short HEAD)"
xcodebuild -project apps/mac/Daybreak.xcodeproj -scheme Daybreak -configuration Release \
  -derivedDataPath "$out" ${settings[@]+"${settings[@]}"} build >"$out/build.log" 2>&1 \
  || { grep -E 'error:' "$out/build.log" | head -20 >&2; fail "xcodebuild; full log in $out/build.log"; }

# Signed again here, since Xcode wants a team in every package target and lets debuggers read the app's memory.
# The same certificate each time makes an update the same app to macOS, so the keychain does not ask again.
signer=$(security find-identity -v -p codesigning | awk '/"Apple Development: / {print $2; exit}')
[ -n "$signer" ] || echo "no Apple Development certificate: macOS will ask for the keychain password after each update"
rights=$out/entitlements.plist
codesign -d --entitlements - --xml "$app" >"$rights" 2>/dev/null
plutil -remove 'com\.apple\.security\.get-task-allow' "$rights" >/dev/null 2>&1 || true
codesign --force --sign "${signer:--}" --options runtime --entitlements "$rights" "$app" 2>>"$out/build.log" \
  || fail "codesign; full log in $out/build.log"

codesign --verify --strict --deep "$app" || fail "signature does not verify"
codesign -d --entitlements - --xml "$app" 2>/dev/null | grep -q com.apple.security.app-sandbox \
  || fail "the app is not sandboxed"
! codesign -d --entitlements - --xml "$app" 2>/dev/null | grep -q get-task-allow \
  || fail "a debugger could read the app's memory"
id=$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")
build=$(plutil -extract CFBundleVersion raw "$app/Contents/Info.plist")
echo "built $id $build"
[ $build_only -eq 0 ] || exit 0

running() { [ -n "$(lsappinfo find bundleid="$id" 2>/dev/null)" ]; }
if running; then
  osascript -e "tell application id \"$id\" to quit" >/dev/null 2>&1 || true
  for _ in {1..20}; do running || break; sleep 0.5; done
  ! running || fail "Daybreak did not quit; quit it and run again"
fi

target=/Applications/Daybreak.app
staged=/Applications/.Daybreak.installing
rm -rf "$staged"
ditto "$app" "$staged"
rm -rf "$target"
mv "$staged" "$target"
open "$target"
echo "installed $target"
