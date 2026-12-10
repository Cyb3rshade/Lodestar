# Aufbau der App

Statische Web-App ohne Framework und ohne Build-Schritt. `web/` wird 1:1 veröffentlicht.

```
web/
  index.html            Gerüst: Kopfleiste, Karte, Panel, Overlays (Sheets), CSP, Ladereihenfolge der Module
  boot.js               läuft vor dem ersten Zeichnen: Theme setzen, Frame-Sperre (kein Inline-Skript wegen CSP)
  js/                   die App, ein Modul je Thema, klassische Skripte mit defer (siehe unten)
  style.css             Themes (Hell/Dunkel), Layouts, Komponenten
  categories.json       EINZIGE Quelle für Kategorien (Datenbau und App)
  changelog.json        „Was ist neu“, von Hand gepflegt, neueste zuerst
  sw.js                 Service Worker, Cache-Name mit __BUILD__
  manifest.webmanifest, icon*.png, icon.svg, apple-touch-icon.png, favicon-*.png
  fonts/                Plus Jakarta Sans (latin + latin-ext) mit Lizenz
  img/                  Ottaris-Zeichen für „Über“
  vendor/leaflet/       Leaflet 1.9.4 mit Lizenz
  version.json, data/   entstehen erst im Deploy (nicht im Repo)
```

## Module (`web/js/`)

Klassische Skripte teilen sich den globalen Gültigkeitsbereich. Sie laden **in dieser Reihenfolge**, ein späteres Modul darf frühere nutzen, beim Laden aber nichts aus späteren.

| Modul | Inhalt |
|---|---|
| `kern.js` | `BUILD`, Hilfsfunktionen (`$`, `esc`, Formate), Speicher `store`, `getJSON`, `toast` (mit „Rückgängig“), `setProgress` |
| `umzug.js` | Datenübernahme von der alten Adresse (`#umzug=…`), streng geprüft |
| `symbole.js` | SVG-Symbole, Kategorie-Symbole (`MAIN_ICON`) |
| `theme.js` | Einstellungen (`settings`), Theme, `cssVar` |
| `zustand.js` | Zusatzfilter (`EXTRAS`) und der zentrale `state` |
| `karte.js` | Leaflet-Karte, Kartenebenen |
| `suche.js` | Orte auflösen (Photon), Route (OSRM), Modus „In der Nähe“, Kachelladen, Treffer berechnen |
| `filter.js` | Kategorie-, Unterkategorie-, Extra-Filter, Filter-Fenster |
| `anzeige.js` | Liste, Pins (eigene Canvas-Ebene mit Bündelung), Tour-Leiste, ziehbares Panel am Handy |
| `overlays.js` | `openSheet`/`closeSheet`, Scrim, Fokus-Führung (Fokus zurück an den Auslöser, Tab bleibt im Fenster) |
| `detail.js` | Detailfenster, Wikipedia/Wikidata, Bilder, Wetter |
| `tour.js` | Merken, Tour, Fahrzeiten, GPX |
| `installieren.js` | Installationshilfe je Plattform |
| `updates.js` | Versionsprüfung, „Neue Version bereit“, „Was ist neu“ |
| `einstellungen.js` | Einstellungen, „Datenschutz und Quellen“ |
| `teilen.js` | Teilen per Link (URL-Hash) |
| `start.js` | „Überrasch mich“, Klicks in Listen und Overlays, Start |

Neues Modul: Datei anlegen, in `index.html` an der richtigen Stelle laden, in `FILES` in `sw.js` eintragen. `scripts/check.sh` prüft beides.

## Zustand und Speicher

- Alles lebt in einem Objekt `state`, Einstellungen in `settings`. Persistiert in `localStorage`: `af-settings`, `af-favs` (Merkliste), `af-plan` (Abfahrt, Aufenthaltsdauern), `af-last` (letzte Route als Link-Parameter plus Zeitstempel, wird nach 12 Stunden verworfen), `af-news-pending`. **Schlüssel nie umbenennen.**
- Von `af-last` wird nur die Anfrage gespeichert, die Route wird beim Start neu berechnet (Datenkacheln kommen aus dem Cache). Ein Teilen-Link hat Vorrang.
- Teilen per URL-Hash: `s` Stopps, `c` Koordinaten, `r` Korridor, `m` Oberkategorien, `u` Unterkategorien, `x` Extras, `k` Stichwort, `t` Tipps (Merkliste), `w` Tour.

## Ablauf einer Suche

Orte per Photon auflösen (Koordinaten und lesbare Bezeichnung in `state.stopInfo`), Route per OSRM, nötige Kacheln aus dem Korridor bestimmen und laden, pro Ziel den nächsten Routenpunkt über ein Raster suchen (`near()`), Abstand und Streckenkilometer berechnen. „In der Nähe“ baut eine Pseudo-Route (`mode: 'near'`), damit Filter, Liste, Karte und Würfel unverändert laufen. Die Umweg-Minuten in der Liste sind eine Schätzung (hin und zurück, Faktor 1,3, 55 km/h), echte Fahrzeiten gibt es nur in der Tour.

## Karte und Liste

- Leaflet mit `preferCanvas`. Alle Ziele zeichnet eine eigene Canvas-Ebene in einem Durchgang, unter Zoom 13 gebündelt (Ring zeigt Kategorieanteile). Tour-Ziele und das aktive Ziel werden nie gebündelt.
- Liste baut 150 Einträge, hängt beim Scrollen weitere 150 an. Ab 1000 Treffern gibt es einen Hinweis und der Filter öffnet sich.
- Layout nach Breite: unter 760 px Karte vollflächig mit ziehbarem Panel, ab 760 px Liste links und Karte rechts, ab 1100 px zusätzlich Kategorie-Chips.

## Design (Ottaris)

- Farben nur über Variablen in `style.css` (`:root` und `[data-theme="dark"]`, Werte aus `../../OTTARIS.md`), beide Themes gleichwertig. Hell: Creme, Nachtblau, Dunkelgold. Dunkel: Nachtblau, Hellgold, Welle. Hauptknopf hell nachtblau mit Goldlinie, dunkel gold.
- `--a1` Route und Filter, `--a2` alles in deiner Tour, `--c-<kategorie>` Kategoriefarbe. Neue Oberkategorie: Farbe für beide Themes ergänzen und Symbol in `MAIN_ICON`. Kontraste mindestens 4,5 : 1 für Text, bei Symbolen und Pins mindestens 3 : 1.
- **Datenschutz in der App (10.12.2026):** `settings.suggest` (Standard an) schaltet die Ortsvorschläge beim Tippen (Photon ab 3 Zeichen, 0,3 s Pause) ab; aus = beim Tippen geht nichts hinaus, die Suche fragt erst beim Absenden. Einstellungen → „Datenschutz und Quellen“ (`<details id="sources">`) hat zuerst einen Satz zum Grundsatz, dann „Was geht wohin, und wann“ (Liste `flow` in `einstellungen.js`, bei neuem Dienst oder neuer Funktion mit Datenabgabe ergänzen), den Link auf die ganze Erklärung (`ottaris.com/datenschutz.html`, rechtlich maßgeblich) und die Quellen mit Lizenzen. Wetter und Fotos laden weiter automatisch beim Öffnen eines Ziels (bewusst, für ein gutes Detail).
- **Rundgang (4.12.2026, `web/js/rundgang.js`):** Spotlight-Tour in der echten Oberfläche. `RUNDGANG_STEPS` nennt je Schritt einen Selektor, Titel und Text (Funktion, damit Umkreis-Modus andere Worte bekommt). Ein Overlay (`.rg`) dunkelt ab, `.rg-spot` hebt die Stelle mit Gold-Ring hervor, `.rg-tip` ist die Karte mit Weiter/Überspringen (sitzt unter oder über der Stelle, nie darauf). Schritte, deren Stelle nicht sichtbar ist (Tour-Leiste im Umkreis-Modus), werden übersprungen. Angebot einmal nach der ersten erfolgreichen Suche über die Hinweisleiste (`offerRundgang()` in `finally` beider Suchen, Schlüssel `af-rundgang`), sonst unter Einstellungen → Rundgang ansehen (braucht eine Route). Escape, Pfeiltasten, Fokus in der Karte, `prefers-reduced-motion` ohne Animation. Neue Schritte: nur `RUNDGANG_STEPS` ergänzen, der Test läuft sie in beiden Größen durch.
- **Einstellungen (3.12.2026, Etappe 4):** Reihenfolge nach Gebrauch (STYLEGUIDE „Wohlfühlen“): Darstellung, Suche und Tour (Korridor, Nur Orte mit Namen, Aufenthaltsdauer), Über Lodestar (Was ist neu, Version, Kartendaten), Datenquellen und Lizenzen als zugeklapptes `<details id="sources">` (Zustand in `sourcesOpen`, damit Neuzeichnen es nicht schließt), ganz unten „Deine Daten“ mit „Leeren“ (rot, nur sichtbar, wenn etwas gemerkt ist; Rückgängig per Hinweis). Schalter und gewählter Themeknopf in Gold (`--sel`).
- **Ziel-Detail und Tour (3.12.2026, Etappe 3):** Eine Hauptaktion pro Ansicht. `detailActions()` zeigt „Zur Tour“ als goldenen Knopf (`.d-actions .main`, `--sel`), in der Tour wird er zu „In deiner Tour“ (Gold-Rand, Haken). Ohne Route (Umkreis, „Nicht auf der Route“) ist die Hauptaktion „Hierhin navigieren“. Merken (Stern, gedrückt gold gefüllt) und Navigieren sind leise Symbol-Knöpfe. Google-Bewertungen, Speisekarte und Anrufen stehen als `.linklist` (Zeilen mit Pfeil) ganz unten. Der Inhalt überlappt das Foto mit abgerundeter Oberkante. Tour-Leiste: ohne Ziele `.tourbar.empty` (eine dünne Zeile mit „Route öffnen“, der Export bleibt erreichbar), mit Zielen dunkle Karte mit Gold-Rand. Tour-Fenster: Fahrzeit groß, Stationen mit goldenem Punkt. Die Tour-Linie auf der Karte hat einen goldenen Schimmer, ohne Tour einen blauen.
- **Kategoriefarben (3.12.2026, Melvin: „Ottaris Look, Feel und Glow“, Variante „Sternbild“):** gedämpfte Dämmerungstöne statt Regenbogen. Die Kachel (`.tile`) ist ruhig (Farbe zu 14 % in die Fläche gemischt, feine Linie), nur das **Symbol leuchtet** in der Kategoriefarbe (im Dunkeln mit `drop-shadow`). Die Farbe kommt über `--tc` an der Kachel (`tileHtml()` in `symbole.js`), es gibt keine Schriftfarbe mehr auf farbigem Grund (`--o-*` entfielen). Karte (Pins, Bündel) nutzt dieselben `--c-*`.
- **Auswahl in Gold mit Schimmer** (`--sel`, `--sel-on`, `--sel-bg`, `--sel-glow`): Kategorie-Kacheln im Filter (Rahmen, Häkchen, sanfter Glanz) und gewählte Chips. Hell Dunkelgold `#8E5E25`, dunkel Gold `#E2B670`. Blau (`--a1`) bleibt für Route, Fokus und Links. Weitere Stellen mit Schimmer (Hauptknopf, Kopfzeile, Karten) sind offen, Melvin hat noch nicht entschieden.
- Schrift Plus Jakarta Sans, lokal. Kartenkacheln werden per CSS-Filter getönt (hell warm-grau, dunkel nachtblau).

## UI-Regeln (Styleguide „Wohlfühlen“)

- **Rückgängig statt Rückfrage:** umkehrbare Aktionen sofort ausführen, `toast(text, {undo})` bietet „Rückgängig“ (7 s). Kein `confirm()`.
- **Fokus:** `openSheet` merkt den Auslöser, `closeSheet` gibt den Fokus zurück, Tab bleibt im offenen Fenster (das Detail neben der Liste am Rechner ist kein Modal).
- **Kein Foto?** Statt einer grauen Fläche ein Titelbild in der Kategoriefarbe mit einem nächsten Schritt.
- Bewegung kurz und funktional, `prefers-reduced-motion` schaltet alles ab.

## Service Worker

App-Dateien netzwerk-zuerst, Kacheln cache-zuerst (URL trägt den Datenstand `?v=<built>`), `meta.json`, `categories.json`, `version.json` und `changelog.json` nie aus dem Cache. Cache-Name `af-shell-__BUILD__`, beim Aktivieren werden nur eigene alte `af-shell-*`-Caches gelöscht, `af-data-*` bleibt.

## Sicherheit

- **CSP** per Meta-Tag: `script-src 'self'`, `connect-src` und `img-src` nur mit den genutzten Diensten, `frame-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`. Inline-Stile sind erlaubt, Inline-Skripte nie. `no-referrer`, Links mit `rel="noopener noreferrer"`, Frame-Sperre in `boot.js`.
- **Eingaben von außen** (Antworten der Dienste, OSM-Tags, `#umzug=`-Daten) immer mit `esc()` ausgeben oder gegen eine Whitelist prüfen (Typ, Länge, Wertebereich, ID-Muster, `__proto__` verboten). Das Test-Set enthält Angriffs-Nutzdaten für die Datenübernahme und prüft, dass die CSP Inline-Skripte blockiert.
- Updates: `checkUpdate()` vergleicht `BUILD` mit `version.json` beim Start (nach 3 s), beim Zurückkehren (höchstens alle 5 min) und per Knopf. Lokal (Platzhalter unverändert) ist die Prüfung aus.
