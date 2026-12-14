#!/bin/bash
#
# Release build qilib, ulangan iPhone'ga to'g'ridan-to'g'ri o'rnatadi.
# Ishlatish:  ./install-iphone.sh
#
# Telefon kabel bilan ulangan va "Trust" qilingan bo'lishi kerak.
#
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
IOS_DIR="$PROJECT_DIR/ios"
WORKSPACE="SynapseWatch.xcworkspace"
SCHEME="SynapseWatch"
# DerivedData'ni iCloud'dan tashqarida saqlaymiz (FinderInfo muammosini oldini olish uchun)
DD="/tmp/synapse-release-dd"
APP="$DD/Build/Products/Release-iphoneos/SynapseWatch.app"

echo "==> 1/4  Vendored frameworklardan xattr tozalanyapti..."
xattr -cr "$PROJECT_DIR/modules/veepoo-watch/ios/Frameworks" 2>/dev/null || true

echo "==> 2/4  Ulangan iPhone qidirilyapti..."
DEVICE_ID="$(xcrun devicectl list devices 2>/dev/null \
  | grep -i "iphone" | grep -i "available" | head -1 \
  | grep -oE '[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}')"

if [ -z "$DEVICE_ID" ]; then
  echo "XATO: ulangan va 'available' iPhone topilmadi."
  echo "      Telefonni kabel bilan ulang va 'Trust this computer' bosing."
  exit 1
fi
echo "      Qurilma: $DEVICE_ID"

echo "==> 3/4  Release build qilinyapti (bir necha daqiqa olishi mumkin)..."
cd "$IOS_DIR"
xcodebuild \
  -workspace "$WORKSPACE" \
  -scheme "$SCHEME" \
  -configuration Release \
  -sdk iphoneos \
  -derivedDataPath "$DD" \
  -allowProvisioningUpdates \
  build

echo "==> 4/4  iPhone'ga o'rnatilyapti..."
xcrun devicectl device install app --device "$DEVICE_ID" "$APP"

echo ""
echo "✅ Tayyor! Ilova telefonga o'rnatildi (Release, mustaqil ishlaydi)."
echo "   Birinchi ochilishda: Settings > General > VPN & Device Management > Trust."
