#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/PocketPaws.app"
res="$app/Contents/Resources"
mkdir -p "$app/Contents/MacOS" "$res"
cp index.html "$res/pet.html"
cp life.js chat.js "$res/"
for f in cat*.png dog*.png; do sips -Z 800 "$f" --out "$res/$f" >/dev/null; done
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>PocketPaws</string>
<key>CFBundleIdentifier</key><string>local.pocketpaws.desktop</string>
<key>CFBundleName</key><string>PocketPaws</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>131</string>
<key>CFBundleShortVersionString</key><string>1.3.1</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>LSUIElement</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PLIST
for arch in arm64 x86_64; do
  xcrun swiftc -O -target "$arch-apple-macos12.0" main.swift -o "$tmp/$arch"
done
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$app/Contents/MacOS/PocketPaws"
if [ -n "${DEVELOPER_ID:-}" ]; then
  : "${NOTARY_PROFILE:?Set a notarytool keychain profile}"
  codesign --force --options runtime --timestamp --sign "$DEVELOPER_ID" "$app"
  ditto -c -k --keepParent "$app" "$tmp/submit.zip"
  xcrun notarytool submit "$tmp/submit.zip" --keychain-profile "$NOTARY_PROFILE" --wait
  xcrun stapler staple "$app"
  xcrun stapler validate "$app"
  spctl --assess --type execute "$app"
else
  codesign --force --sign - "$app"
  echo 'Local build only. No Developer ID or Apple notarization.'
fi
codesign --verify --strict --verbose "$app"
mkdir -p build
ditto -c -k --keepParent "$app" "$tmp/release.zip"
mv "$tmp/release.zip" build/PocketPaws-macOS.zip
echo 'Built build/PocketPaws-macOS.zip'
