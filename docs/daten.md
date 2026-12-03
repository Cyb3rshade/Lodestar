# Daten, Kategorien, Bilder

## Datenbau (`scripts/build_pois.py`, `.github/workflows/build.yml`)

- `python3 scripts/build_pois.py --filter web/categories.json` gibt die `osmium tags-filter`-Ausdrücke aus.
- `python3 scripts/build_pois.py web/categories.json gefiltert.osm.pbf web/data` klassifiziert und schreibt die Kacheln.
- Kachel-Eintrag: `[id, lat, lon, unterkategorie, {tags}]`, Kacheln im 0,5°-Raster (`i = floor(lat*2)`, `j = floor(lon*2)`), dazu `meta.json` (`{built, count, tileSize, tiles}`). Behaltene Tags stehen in `KEEP`, **neue Tags, die die App braucht, dort ergänzen** (`keep_tags()` kürzt und prüft). Flächen bekommen ein Pseudo-Tag `_area` in m² (für `min_area`).
- Workflow (Ablauf mit den vier Jobs in `docs/betrieb.md`): Länder aus dem `matrix` in `build.yml` parallel von Geofabrik laden und je Land filtern, zusammenführen (`osmium merge`), mit `osmium time-filter` auf die jeweils neueste Version je Objekt bringen (Grenzobjekte stehen sonst doppelt, der Kachelbau bricht mit „Way ID twice“ ab), Kacheln bauen, `web/` deployen. Der gefilterte Auszug wird pro Kalenderwoche gecacht und **gleich nach dem Zusammenführen** gespeichert, der Cache-Schlüssel enthält Woche und Hash von `categories.json` (nicht `build.yml`, Details `docs/betrieb.md`): Ändert sich die Woche oder `categories.json`, wird komplett neu geladen (bei geänderter Länderliste das Präfix `osm` im Workflow umbenennen) (je nach Geofabrik-Tempo 30 bis 90 min), sonst dauert ein Deploy wenige Minuten. `tags-filter` liest nur aus Dateien, nicht aus einer Pipe (zwei Durchgänge), Download und Filter lassen sich also nicht verschränken.
- `tests/build-test.sh` bildet den Grenzobjekt-Fehler mit winzigen OSM-Dateien nach, `tests/test_build.py` prüft `keep_tags()` ohne osmium.

## Kategorien und Filterlogik

`web/categories.json` ist die einzige Quelle. Oberkategorie (`id`, `label`, `on` = standardmäßig aktiv) mit Unterkategorien:

- `q`: OSM-Tags, die abgefragt werden (`[key, value]`, Werte mit Semikolon-Listen zählen)
- `need`: zusätzliche Bedingungen, **eine** reicht: `{"tag", "in"}`, `{"has"}`, `{"name": regex}`
- `exclude`: Ausschluss bei diesen Tag-Werten, `named`: nur Orte mit Namen, `min_area`: Mindestfläche in m², `place`: `in` oder `out` für Drinnen/Draußen

**Reihenfolge zählt:** Das erste passende Element gewinnt. Speziellere nach vorn (Wildpark vor Zoo, Wellness vor Wasser wegen Thermen, Ausflugscafé vor den Restaurant-Küchen, `r_other` ganz ans Ende). Namensmuster sind mehrsprachig für die Nachbarländer.

Oberkategorien: Action, Spiel & Spaß, Wellness, Wasser, Tiere, Natur, Kultur, Essen & Trinken (Restaurants nach Küche `r_*`), Einkaufen. Standardmäßig aktiv: Action, Spiel & Spaß, Wasser, Tiere.

Filter in der App: Oberkategorien (keine gewählt = alle), Unterkategorien innerhalb einer Oberkategorie (nach der Suche nur die mit Treffern), Extras (`EXTRAS` in `js/zustand.js`, filtern nur innerhalb ihrer Kategorien, Drinnen und Draußen schließen sich aus), Abstand zur Route, Namenssuche, „Nur Orte mit Namen“.

## Bilder im Detailfenster (`js/detail.js`)

Alles von Wikimedia, kein Schlüssel. Die Abfragen laufen **gleichzeitig**, die Reihenfolge der Verlässlichkeit:

1. Was OSM-Mitwirkende am Objekt hinterlegt haben: Tag `wikimedia_commons` (`File:` oder `Category:`) und `image`, wenn es eine Commons-Adresse ist (andere Adressen verwirft schon der Datenbau).
2. Hauptbild aus Wikidata (P18).
3. Bildersammlung: Commons-Kategorie aus OSM oder Wikidata (P373).
4. Geotaggte Commons-Fotos im Umkreis (Punkte 150 m, Flächen 350 m, Seen, Zoos u. ä. 600 m).
5. Vorschaubild des Wikipedia-Artikels.

Dateien mit Karte, Plan, Logo, Wappen u. ä. im Namen werden aussortiert (`SKIP_FILE`). Fotograf und Lizenz stehen im Bildnachweis. Lädt ein Bild nicht, wird es entfernt, ohne Foto erscheint ein Platzhalter in der Kategoriefarbe mit Link „Fotos auf Google Maps ansehen“ (erst beim Antippen eine Verbindung). Wer Fotos verbessern will: Bild bei Wikimedia Commons hochladen und das Tag `wikimedia_commons` am Objekt in OpenStreetMap setzen, dann erscheint es nach dem nächsten Datenbau in der App.

## Datenquellen

Siehe `README.md`. Nicht mehr verwenden: Overpass API (Rate-Limits, Timeouts), Nominatim. Neue Quelle: Lizenz prüfen, in `connect-src`/`img-src` der CSP eintragen und in „Einstellungen → Datenquellen und Lizenzen“ nennen.
