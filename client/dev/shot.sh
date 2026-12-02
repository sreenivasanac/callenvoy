#!/usr/bin/env bash
# One screenshot of a page of the mock, with a headless Chrome. Mock data only.
# Usage: dev/shot.sh <out.png> <path> [width=1440] [height=1200] [light|dark] [user=dana|sam|riya|none]
#   BASE=http://localhost:3020 to change the server. Widths under 500 px are taken in a centred frame
#   (/__mock/frame), because a headless window cannot be narrower, and come out at twice the size.
set -euo pipefail
OUT="$1"; PAGE="$2"; W="${3:-1440}"; H="${4:-1200}"; SCHEME="${5:-light}"; AS="${6:-dana}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
BASE="${BASE:-http://localhost:3020}"
PROFILE="$(mktemp -d)"; trap 'rm -rf "$PROFILE"' EXIT
PREF=1; [ "$SCHEME" = dark ] && PREF=0 # blink: 0 is dark, 1 is light
shot() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --disable-smooth-scrolling --user-data-dir="$PROFILE" --blink-settings=preferredColorScheme=$PREF \
    --force-device-scale-factor="$3" --window-size="$2" --virtual-time-budget=6000 --screenshot="$1" "$BASE$4" >/dev/null 2>&1; }
[ "$AS" = none ] || shot "$PROFILE/signin.png" 800,600 1 "/__mock/signin?as=$AS"
if [ "$W" -lt 500 ]; then
  ENC=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$PAGE") # the whole page address as one value
  shot "$OUT" "500,$H" 2 "/__mock/frame?path=$ENC&w=$W&h=$H"
  sips -c $((H * 2)) $((W * 2)) "$OUT" >/dev/null
else
  shot "$OUT" "$W,$H" 1 "$PAGE"
fi
echo "$OUT"
