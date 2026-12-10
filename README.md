# Lodestar by Ottaris

Lodestar findet Ausflugsziele entlang deiner Route: Start und Ziel eingeben, dann zeigt die App Freizeitparks, Spaßbäder, Zoos, Seen, Burgen, Restaurants und mehr in einem Korridor um die Strecke. Gefundene Ziele lassen sich filtern, merken, zu einer Tour zusammenstellen und an Google Maps oder als GPX weitergeben. Dazu gibt es „In der Nähe“ für den Tagesausflug.

**Live:** <https://lodestar.ottaris.com> · installierbar als App (PWA) auf Handy und Rechner · Abdeckung: Deutschland und alle neun Nachbarländer.

Der Name steht für den Leitstern, den Polarstern, der Orientierung gibt, und gehört zur Marke **Ottaris**.

## Was drinsteckt

- **Statische Web-App** ohne Framework und ohne Build-Werkzeug: HTML, CSS und klassische JavaScript-Module unter `web/js/`.
- **Daten werden vorberechnet.** Jeden Montag lädt eine GitHub Action die Länderauszüge von Geofabrik, filtert sie nach den Kategorien aus `web/categories.json` und legt sie als kleine Kacheln ab. Die App lädt nur die Kacheln entlang der Route.
- **Keine Schlüssel, kein eigener Server, kein Tracking.** Alle Dienste sind kostenlos und schlüsselfrei (siehe unten), Schriften und Karten-Bibliothek liegen im Repo, nichts wird beim Laden von Dritten nachgeladen.
- **Strenge Content-Security-Policy**, keine Inline-Skripte, Eingaben von außen werden geprüft.
- Dunkel und Hell im Stil von Ottaris (Nachtblau und Gold, Plus Jakarta Sans).

## Datenquellen und Lizenzen

| Zweck | Quelle | Lizenz |
|---|---|---|
| Ziele und Infos | [OpenStreetMap](https://www.openstreetmap.org/copyright) über Geofabrik | ODbL, © OpenStreetMap-Mitwirkende |
| Kartenhintergrund | OSM-Kacheln | ODbL |
| Ortssuche | [Photon](https://photon.komoot.io/) von Komoot | Daten ODbL |
| Route und Fahrzeiten | [OSRM](https://project-osrm.org/)-Demoserver | Daten ODbL |
| Beschreibungen | Wikipedia, Wikidata | CC BY-SA 4.0, CC0 |
| Fotos | Wikimedia Commons (Fotograf und Lizenz stehen am Bild) | je Foto |
| Wetter | [Open-Meteo](https://open-meteo.com/) | CC BY 4.0 |

Technik: [Leaflet](https://leafletjs.com/) (BSD-2), Schrift Plus Jakarta Sans (SIL OFL 1.1, `web/fonts/`). OSRM-Demoserver, Photon und OSM-Kacheln sind Gemeinschaftsdienste mit Fair-Use-Regeln: keine Massenabfragen, Daten werden nur geladen, wenn man ein Ziel öffnet.

## Lokal arbeiten

```bash
npm ci                 # nur für die Tests (playwright-core)
npm run serve          # App auf http://localhost:8000 (nie als file:// öffnen)
npm run check          # statische Prüfung: Keys, Dateien, Syntax, nichts von außen
npm test               # Browser-Tests bei 390 × 844 und 1440 × 900, hell und dunkel, alle Dienste gemockt
npm run test:build     # Datenbau mit synthetischen OSM-Dateien (braucht osmium-tool und pyosmium)
```

Für echte Daten ein Bundesland bauen (schneller als alles):

```bash
curl -LO https://download.geofabrik.de/europe/germany/niedersachsen-latest.osm.pbf
osmium tags-filter niedersachsen-latest.osm.pbf $(python3 scripts/build_pois.py --filter web/categories.json) -o filtered.osm.pbf
pip install osmium
python3 scripts/build_pois.py web/categories.json filtered.osm.pbf web/data
npm run serve
```

## Lizenz

Der Code von Lodestar steht unter der **GNU Affero General Public License v3.0** ([`LICENSE`](LICENSE), SPDX: `AGPL-3.0-only`). Du darfst ihn ansehen, nutzen, ändern und weitergeben. Wer eine geänderte Fassung als Dienst im Netz anbietet, muss den Quellcode dieser Fassung ebenfalls unter der AGPL bereitstellen.

Nicht Teil der Lizenz sind:

- **Name und Zeichen:** „Lodestar“, „Ottaris“ und das Otter-Zeichen (`web/img/`, Icons) bleiben dem Projekt Ottaris vorbehalten (Namen und Zeichen sind keine freie Software). Wer den Code weiterentwickelt oder selbst anbietet, nimmt dafür einen eigenen Namen und ein eigenes Logo.
- **Fremde Teile mit eigener Lizenz:** Leaflet (BSD-2, `web/vendor/leaflet/`), Plus Jakarta Sans (SIL OFL 1.1, `web/fonts/`). Ihre Lizenzdateien liegen daneben.
- **Daten:** Die Ziele stammen aus OpenStreetMap (ODbL, © OpenStreetMap-Mitwirkende), Texte und Fotos von Wikipedia und Wikimedia Commons haben je eigene Lizenzen (siehe Tabelle oben).

## Dokumentation

| Datei | Inhalt |
|---|---|
| [`docs/aufbau.md`](docs/aufbau.md) | Aufbau der App, Module, Zustand, Karte, Service Worker, Sicherheit, UI-Regeln |
| [`docs/daten.md`](docs/daten.md) | Datenbau, Kategorien und Filterlogik, Bilder |
| [`docs/betrieb.md`](docs/betrieb.md) | Deploy, Adresse `lodestar.ottaris.com` einrichten, Umzug von Sidequest, Tests und CI |
| [`CLAUDE.md`](CLAUDE.md) | Arbeitsanweisungen für Claude Code in diesem Repo |

Die App hieß bis 2. Dezember 2026 *Sidequest by Cybershade* (`cyb3rshade.github.io/sidequest`).
