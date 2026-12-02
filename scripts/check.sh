#!/usr/bin/env bash
# Statische Prüfung ohne Browser: wird von beiden Workflows und von Hand genutzt (npm run check).
# Prüft: keine Keys im Repo, JSON und Manifest, Kategorien, Changelog, Syntax (JS, Python), keine fremden Adressen, Namenskonsistenz.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "::error::$1"; exit 1; }

echo "• Keys und Tokens"
if grep -rEn "sk-ant-[A-Za-z0-9_-]{10,}|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|ST1\.[A-Za-z0-9_-]{60,}|GR1\.[A-Za-z0-9_-]{60,}" --exclude-dir=.git --exclude-dir=node_modules .; then
  fail "Möglicher API-Key, GitHub-Token oder Verbindungscode gefunden. Aus dem Repo entfernen und den Key bzw. das Token sperren."
fi

echo "• Manifest, Changelog, Kategorien"
node -e "
const fs=require('fs'), rd=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const m=rd('web/manifest.webmanifest'); if(!m.name||!m.icons||!m.icons.length) throw new Error('manifest.webmanifest unvollständig');
for(const i of m.icons) if(!fs.existsSync('web/'+i.src)) throw new Error('Icon fehlt: '+i.src);
const c=rd('web/changelog.json'); if(!Array.isArray(c)||c.some(e=>!e.id||!e.title||!Array.isArray(e.items)||!e.items.length)) throw new Error('changelog.json: id, title und items fehlen');
const k=rd('web/categories.json'); if(!k.main||!k.main.length) throw new Error('categories.json: keine Oberkategorien');
const ids=new Set(); for(const o of k.main){ if(!o.id||!o.label||!o.subs||!o.subs.length) throw new Error('Oberkategorie unvollständig: '+o.id); for(const s of o.subs){ if(!s.id||ids.has(s.id)) throw new Error('Doppelte oder fehlende Unterkategorie-ID: '+s.id); ids.add(s.id); } }
console.log('  '+c.length+' Changelog-Einträge, '+k.main.length+' Oberkategorien, '+ids.size+' Unterkategorien');
"

echo "• Syntax"
for f in web/js/*.js web/boot.js web/sw.js; do node --check "$f"; done
TMP="$(mktemp -d)/inline.js"; trap 'rm -rf "$(dirname "$TMP")"' EXIT
node -e "const fs=require('fs');const h=fs.readFileSync('web/index.html','utf8');const m=[...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');fs.writeFileSync(process.argv[1],m)" "$TMP"
node --check "$TMP"
for f in tests/*.cjs; do node --check "$f"; done
python3 -m py_compile scripts/build_pois.py
bash -n tests/build-test.sh
python3 tests/test_build.py -q 2>&1 | tail -3

echo "• Nichts von außen laden"
if grep -rEn "fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|unpkg\.com|cdn\.jsdelivr" web --include=*.html --include=*.css --include=*.js; then
  fail "Externe Schrift- oder Bibliotheks-Adresse gefunden. Dateien gehören ins Repo (siehe ARCHITEKTUR.md, Abschnitt Rechtliches)."
fi
[ -f web/fonts/LICENSE-plus-jakarta-sans.txt ] || fail "Lizenzdatei der Schrift fehlt (web/fonts/)."
[ -f web/vendor/leaflet/LICENSE.txt ] || fail "Lizenzdatei von Leaflet fehlt."

echo "• Namen"
# Der Name ist Lodestar. Alte Namen dürfen nur an den Stellen stehen, die den Umzug erklären.
if grep -rEn "Cybershade|Archivo" web --include=*.html --include=*.js --include=*.css --include=*.webmanifest | grep -v "web/vendor/"; then
  fail "Alter Name oder alte Schrift in der Oberfläche gefunden (Lodestar by Ottaris, Plus Jakarta Sans)."
fi
grep -q "__BUILD__" web/sw.js || fail "__BUILD__ fehlt in sw.js (Versionsstempel)."
[ "$(grep -c "__BUILD__" web/js/kern.js)" = 1 ] || fail "__BUILD__ muss in js/kern.js genau einmal vorkommen (Deklaration), sonst wirkt der Stempel auch auf Vergleiche."
[ "$(grep -rl "__BUILD__" web --include=*.js | wc -l)" = 2 ] || fail "__BUILD__ darf nur in js/kern.js und sw.js stehen (der Deploy stempelt nur diese beiden)."

echo "• Skripte und Service Worker"
# Jedes Modul muss im Service Worker und in index.html stehen, sonst fehlt es offline bzw. wird nicht geladen.
for f in web/js/*.js; do n="js/$(basename "$f")"
  grep -q "'$n'" web/sw.js || fail "$n fehlt in FILES (web/sw.js)."
  grep -q "src=\"$n\"" web/index.html || fail "$n wird in index.html nicht geladen."
done
grep -q "Content-Security-Policy" web/index.html || fail "CSP-Meta-Tag fehlt in index.html."
if grep -Pn "<script(?![^>]*\bsrc=)" web/index.html; then fail "Inline-Skript in index.html: gehört in eine eigene Datei (CSP erlaubt keine Inline-Skripte)."; fi
echo "Alles in Ordnung."
