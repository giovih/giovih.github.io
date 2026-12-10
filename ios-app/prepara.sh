#!/usr/bin/env bash
# Prepara il progetto iPhone (Capacitor): copia l'app web, crea il progetto Xcode, mette icona, schermata di avvio, permessi e widget.
# Si lancia da ios-app/ dopo "npm ci". Funziona anche su Linux per controllare i passaggi (la compilazione serve un Mac).
set -euo pipefail
cd "$(dirname "$0")"

VERSIONE=$(grep -o "VERSIONE_APP = '[0-9.]*'" ../palestra/screens/altro.js | grep -o '[0-9][0-9.]*')
BUILD="${BUILD:-1}"
echo "Palestra $VERSIONE (build $BUILD)"

# 1. l'app web dentro il guscio (senza la versione vecchia, le prove e i file di sviluppo)
rm -rf www ios
mkdir www
cp -R ../palestra/. www/
rm -rf www/v1 www/dev www/test www/package.json
cp node_modules/@capacitor/core/dist/capacitor.js www/capacitor.js
python3 - <<'PY'
p = 'www/index.html'
s = open(p, encoding='utf-8').read()
a = '<link rel="manifest" href="manifest.webmanifest">'
assert a in s, 'manifest non trovato in index.html'
open(p, 'w', encoding='utf-8').write(s.replace(a, '<script src="capacitor.js"></script>\n  ' + a, 1))
PY

# 2. il progetto Xcode
npx cap add ios --packagemanager CocoaPods

# 3. icona e schermata d'avvio
for f in ios/App/App/Assets.xcassets/AppIcon.appiconset/*.png; do cp icon-1024.png "$f"; done
for f in ios/App/App/Assets.xcassets/Splash.imageset/*.png; do cp splash-2732.png "$f"; done

# 4. permessi, solo verticale, numero di versione
python3 - <<'PY'
import plistlib
p = 'ios/App/App/Info.plist'
d = plistlib.load(open(p, 'rb'))
d['NSCameraUsageDescription'] = 'Serve per scattare le foto di progresso e leggere i codici a barre dei prodotti.'
d['NSPhotoLibraryUsageDescription'] = 'Serve per scegliere le foto di progresso e dei pasti dalla libreria.'
d['NSPhotoLibraryAddUsageDescription'] = 'Serve per salvare le foto nella libreria.'
d['UISupportedInterfaceOrientations'] = ['UIInterfaceOrientationPortrait']
d['UISupportedInterfaceOrientations~ipad'] = ['UIInterfaceOrientationPortrait']
d['ITSAppUsesNonExemptEncryption'] = False
d['NSSupportsLiveActivities'] = True  # timer del recupero sulla schermata di blocco
plistlib.dump(d, open(p, 'wb'))
PY
sed -i.bak "s/CURRENT_PROJECT_VERSION = 1;/CURRENT_PROJECT_VERSION = $BUILD;/; s/MARKETING_VERSION = 1.0;/MARKETING_VERSION = $VERSIONE;/" ios/App/App.xcodeproj/project.pbxproj
rm -f ios/App/App.xcodeproj/project.pbxproj.bak

# il controller principale con il plugin della Live Activity (vedi widget/RecuperoPlugin.swift)
grep -q 'customClass="CAPBridgeViewController" customModule="Capacitor"' ios/App/App/Base.lproj/Main.storyboard
sed -i.bak 's/customClass="CAPBridgeViewController" customModule="Capacitor"/customClass="PalestraViewController" customModule="App" customModuleProvider="target"/' ios/App/App/Base.lproj/Main.storyboard
rm -f ios/App/App/Base.lproj/Main.storyboard.bak

# 5. il widget per la schermata Home e la Live Activity del recupero (target in più nel progetto Xcode, serve la gemma xcodeproj di CocoaPods)
if ! ruby -e "require 'xcodeproj'" 2>/dev/null; then gem install --no-document --user-install xcodeproj >/dev/null; fi
GEM_PATH="$(ruby -e 'print Gem.user_dir'):${GEM_PATH:-$(ruby -e 'print Gem.path.join(":")')}" ruby widget/aggiungi-widget.rb "$VERSIONE" "$BUILD"
echo "Progetto pronto in ios-app/ios"
