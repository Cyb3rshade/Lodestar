#!/usr/bin/env bash
# Pipeline-Test Lodestar mit winzigen synthetischen OSM-Dateien. Aufruf: tests/build-test.sh [Repo-Ordner]
# Bildet zwei Länder-Auszüge nach, die denselben Grenzweg in verschiedenen Versionen enthalten, und prüft:
#   1. merge allein reicht nicht (Kachelbau bricht mit „Way ID twice“ ab, so wie im Deploy vom 7.10.2026)
#   2. merge + time-filter (wie in build.yml) liefert die neueste Version und baut die Kacheln
# Braucht osmium-tool und pyosmium (apt install osmium-tool, pip install osmium). Fehlen sie, wird übersprungen.
set -u
APP="$(cd "${1:-.}" && pwd)"; PUB="$APP"; [ -f "$APP/web/categories.json" ] && PUB="$APP/web"
if ! command -v osmium >/dev/null || ! python3 -c "import osmium" 2>/dev/null; then
  echo "  übersprungen: osmium-tool oder pyosmium fehlt (apt install osmium-tool; pip install osmium)"; exit 0; fi
if ! grep -q "time-filter" "$APP/.github/workflows/build.yml"; then echo "  FAIL build.yml enthält kein osmium time-filter nach dem merge"; exit 1; fi
D="$(mktemp -d)"; trap 'rm -rf "$D"' EXIT; FAIL=0
ok() { if [ "$1" = 0 ]; then echo "  ok   $2"; else echo "  FAIL $2"; FAIL=1; fi; }
mk() { cat > "$D/$1.osm" <<XML
<?xml version='1.0' encoding='UTF-8'?>
<osm version="0.6" generator="test">
  <node id="1" version="1" timestamp="2026-10-01T00:00:00Z" lat="52.0000" lon="9.0000"/>
  <node id="2" version="1" timestamp="2026-10-01T00:00:00Z" lat="52.0000" lon="9.0010"/>
  <node id="3" version="1" timestamp="2026-10-01T00:00:00Z" lat="52.0010" lon="9.0010"/>
  <node id="4" version="1" timestamp="2026-10-01T00:00:00Z" lat="52.0010" lon="9.0000"/>
  <way id="10" version="$2" timestamp="2026-10-0${2}T00:00:00Z"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="tourism" v="zoo"/><tag k="name" v="Testzoo v$2"/><tag k="wikimedia_commons" v="File:Testzoo Eingang.jpg"/><tag k="image" v="https://example.org/fremd.jpg"/></way>
$3
</osm>
XML
osmium cat "$D/$1.osm" -o "$D/$1.pbf" --overwrite; }
mk a 1 ""; mk b 2 '<way id="11" version="1" timestamp="2026-10-01T00:00:00Z"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="tourism" v="zoo"/><tag k="name" v="Nur in B"/></way>'
osmium merge "$D/a.pbf" "$D/b.pbf" -o "$D/merged.pbf" --overwrite
python3 "$PUB/../scripts/build_pois.py" "$PUB/categories.json" "$D/merged.pbf" "$D/out1" >/dev/null 2>&1; test $? -ne 0; ok $? "Ohne time-filter bricht der Kachelbau ab (Fehler wird reproduziert)"
osmium time-filter "$D/merged.pbf" 2100-01-01T00:00:00Z -o "$D/filtered.pbf" --overwrite
python3 "$PUB/../scripts/build_pois.py" "$PUB/categories.json" "$D/filtered.pbf" "$D/out2" >/dev/null 2>&1; ok $? "Mit time-filter baut der Kachelbau durch"
python3 - "$D/out2" <<'PY' ; ok $? "Neueste Version gewonnen, beide Ziele vorhanden, keine Doppelten, Commons-Tag bleibt, fremdes image fällt weg"
import json, glob, sys
items = [x for f in glob.glob(sys.argv[1] + "/tiles/*.json") for x in json.load(open(f))]
names = sorted(x[4].get("name") for x in items)
zoo = next(x for x in items if x[4].get("name") == "Testzoo v2")
# Bild-Tags: Commons-Verweis bleibt, ein fremdes image verwirft der Datenbau
sys.exit(0 if names == ["Nur in B", "Testzoo v2"] and zoo[4].get("wikimedia_commons") == "File:Testzoo Eingang.jpg" and "image" not in zoo[4] else 1)
PY
exit $FAIL
