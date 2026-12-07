#!/usr/bin/env bash
# Compila FintoGPS.apk senza Gradle.
# Strumenti (Ubuntu/Debian): apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -euo pipefail
cd "$(dirname "$0")"

ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
KEYSTORE=${KEYSTORE:-$HOME/.fintogps.keystore}
OUT=build

rm -rf "$OUT" && mkdir -p "$OUT/gen" "$OUT/obj"

# 1. risorse + manifest + assets -> R.java e apk senza codice
aapt package -f -m -M AndroidManifest.xml -S res -A assets -I "$ANDROID_JAR" \
  -J "$OUT/gen" -F "$OUT/unsigned.apk"

# 2. Java -> .class
javac -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
  -d "$OUT/obj" $(find src "$OUT/gen" -name '*.java')

# 3. .class -> classes.dex
dalvik-exchange --dex --min-sdk-version=23 --output="$OUT/classes.dex" "$OUT/obj"
(cd "$OUT" && aapt add unsigned.apk classes.dex >/dev/null)

# 4. allineamento e firma
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass fintogps -keypass fintogps \
    -alias fintogps -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=FintoGPS" >/dev/null 2>&1
fi
apksigner sign --ks "$KEYSTORE" --ks-pass pass:fintogps --key-pass pass:fintogps \
  --out FintoGPS.apk "$OUT/aligned.apk"
apksigner verify FintoGPS.apk
echo "Pronto: $(pwd)/FintoGPS.apk"
