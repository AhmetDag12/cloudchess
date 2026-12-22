#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK root}"
tools=${BUILD_TOOLS:-"$ANDROID_HOME/build-tools/35.0.0"}
platform=${ANDROID_JAR:-"$ANDROID_HOME/platforms/android-35/android.jar"}
version=$(node -p 'require("./package.json").version')
code=$(node -p 'require("./package.json").version.split(".").reduce((v,n)=>100*v+Number(n),0)')
mkdir -p android/build
out=$(mktemp -d "$PWD/android/build/stage.XXXXXXXX")
mkdir -p "$out"/{classes,dex,generated}
if [[ ! -f web/public/openings.json ]]; then npm run build:openings; fi
npm run setup:stockfish
npm run setup:maia -- --runtime-only
VITE_CF_BEACON_TOKEN='' VITE_STOCKFISH_URL='' npm --workspace web exec -- vite build --mode android --outDir "$out/client"
node android/package.mjs "$out"
"$tools/aapt2" compile --dir "$out/res" -o "$out/compiled.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
    --version-code "$code" --version-name "$version" --java "$out/generated" \
    -A "$out/assets" -o "$out/resources.apk" "$out/compiled.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 \
    -bootclasspath "$tools/core-lambda-stubs.jar:$platform" -d "$out/classes" \
    android/src/online/cloudchess/app/*.java "$out/generated"/online/cloudchess/app/R.java
"$tools/d8" --release --min-api 24 --lib "$platform" --output "$out/dex" \
    "$out/classes"/online/cloudchess/app/*.class
(cd "$out/dex" && zip -q -X ../resources.apk classes.dex)
apk="$PWD/android/build/CloudChess-$version"
"$tools/zipalign" -f 4 "$out/resources.apk" "$apk-unsigned.apk"
"$tools/zipalign" -c 4 "$apk-unsigned.apk"
if [[ -n "${CLOUDCHESS_KEYSTORE:-}" ]]; then
  : "${CLOUDCHESS_PASSWORD_FILE:?Provide the private keystore password file outside the checkout}"
  "$tools/apksigner" sign --ks "$CLOUDCHESS_KEYSTORE" --ks-key-alias cloudchess \
      --ks-pass "file:$CLOUDCHESS_PASSWORD_FILE" --v4-signing-enabled false \
      --out "$apk.apk" "$apk-unsigned.apk"
  "$tools/apksigner" verify --verbose --print-certs "$apk.apk"
  "$tools/zipalign" -c 4 "$apk.apk"
  (cd android/build && sha256sum "CloudChess-$version.apk" > "CloudChess-$version.apk.sha256")
fi
