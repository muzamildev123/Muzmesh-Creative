#!/usr/bin/env bash
# render.sh <file.html> [width] [height]  -> <file>.png (1x), <file>@2x.png, <file>-360.png (400px phone-feed preview to judge)
set -euo pipefail
f="$1"; w="${2:-1080}"; h="${3:-1350}"
base="${f%.html}"
CH="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
# Needs Google Chrome and macOS sips. Elsewhere set CHROME=/path/to/chrome and swap sips for ImageMagick.
"$CH" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=6000 --window-size=$w,$h --force-device-scale-factor=2 --screenshot="$base@2x.png" "file://$(cd "$(dirname "$f")" && pwd)/$(basename "$f")" >/dev/null 2>&1
sips -z $h $w "$base@2x.png" --out "$base.png" >/dev/null
sips -Z 400 "$base.png" --out "$base-360.png" >/dev/null
echo "$base.png"
