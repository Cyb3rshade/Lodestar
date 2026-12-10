# Betrieb: Deploy, Adresse, Umzug, Tests

## Deploy

Push auf `main` startet `.github/workflows/build.yml` (`concurrency: pages`) mit vier Jobs:

1. **plan:** `scripts/check.sh` (Keys und Tokens, Manifest, Changelog, Kategorien, Syntax, Skript-Reihenfolge, nichts von außen, keine alten Namen), Browser-Tests (`npm test`) mit gemockten Diensten, dann die Frage, ob der gefilterte Auszug dieser Woche schon im Cache liegt (Schlüssel `osm-<Woche>-<Hash categories.json>-v1`, Treffer auch über das Präfix davor. Der Workflow selbst gehört bewusst **nicht** in den Schlüssel: Ein Fix am Deploy lädt nicht alle Länder neu, am 3.12.2026 fast passiert. Wer die Länderliste oder den Filterschritt ändert, benennt im Schritt „Cache-Schlüssel bestimmen“ `osm` in `osm2` um)
2. **laender:** nur ohne Cache-Treffer. Jedes Land (Liste im `matrix` der Datei) läuft auf einem **eigenen Runner**, höchstens 5 gleichzeitig: laden, mit `osmium tags-filter` filtern, als kleines Artefakt `part-<land>` hochladen. Ein hängendes Land stoppt die anderen nicht, „Re-run failed jobs“ holt nur das fehlende nach
3. **daten:** Teile zusammenführen (`osmium merge`, dann `time-filter`), Auszug **sofort** im Cache speichern, Kacheln bauen, Version stempeln (`__BUILD__` in `js/kern.js` und `sw.js`, dazu `version.json`), `web/` als `_site/` hochladen
4. **deploy:** nur `deploy-pages`, mit `if: !cancelled() && needs.daten.result == 'success'`. Ohne diese Bedingung würde der Job übersprungen, sobald `laender` bei einem Cache-Treffer ausfällt (GitHub prüft die ganze Kette, nicht nur den direkten Vorgänger; am 3.12.2026 so passiert). Meldet GitHub dort „No artifacts named github-pages“ (passierte beim ersten Lauf am 2.12.2026, obwohl der Upload geklappt hatte), reicht „Re-run failed jobs“: nur dieser Job läuft neu, nach Sekunden, das Artefakt bleibt 3 Tage

**Paketquelle:** `osmium-tool` kommt per `apt-get`. Am 10.12.2026 scheiterte `daten` einmal mit „Unable to locate package osmium-tool“ (kurzer Hänger der Paketquelle, nicht im Code). Die Installation versucht es deshalb dreimal mit 20 s Pause (`build.yml`, `ci.yml`). Scheitert trotzdem alles: „Re-run failed jobs“ (nur `daten`, der Auszug kommt aus dem Cache).

**Dauer:** mit Cache wenige Minuten. Ohne Cache (neue Woche, geänderte `categories.json` oder umbenanntes Schlüssel-Präfix) hängt es an Geofabrik: der erste Lauf lud alle Länder nacheinander in 2 h 03 min (Frankreich allein 62 min, Deutschland 3 min), der Kachelbau braucht rund 8 min. Parallel zählt nur das langsamste Land. Der Cache ist ein Teil des Workflows, nie von Hand löschen müssen.

Zusätzlich jeden Montag 03:00 UTC für frische OSM-Daten und von Hand („Run workflow“). `ci.yml` prüft Branches und Pull Requests ohne Datenbau und ohne Deploy. Dependabot schlägt monatlich neue Versionen der Actions und der Testwerkzeuge vor.

Nach dem Deploy hält GitHub Pages Dateien bis zu 10 Minuten im Cache. Installierte Apps einmal ganz schließen und neu öffnen. Bei privatem Repo das Actions-Budget nie auf 0 $ stellen, sonst starten keine Jobs („Waiting for a runner“).

## Adresse `lodestar.ottaris.com` einrichten (einmalig, ca. 15 Minuten plus Wartezeit)

Wie bei Rare Drop liegt die App auf einer eigenen Subdomain von `ottaris.com`, hier aber ohne Server: GitHub Pages liefert sie aus, Cloudflare (dort liegt das DNS von `ottaris.com`) zeigt die Subdomain dorthin. Eine eigene Subdomain heißt eine eigene Origin: `localStorage` und Service Worker sind von den anderen Apps getrennt (Sicherheitsgewinn laut `ARCHITEKTUR.md` Abschnitt 11.8).

1. **Pages einschalten:** Repo `Lodestar` → *Settings* → *Pages* → *Source*: **GitHub Actions**.
2. **Ersten Deploy abwarten:** Push auf `main` (oder *Actions* → „Daten bauen und veröffentlichen“ → *Run workflow*). Der erste Lauf lädt alle Länder und dauert 30 bis 45 Minuten. Danach ist die App unter `https://cyb3rshade.github.io/Lodestar/` erreichbar.
3. **DNS bei Cloudflare:** `ottaris.com` → *DNS* → *Add record*: Typ **CNAME**, Name `lodestar`, Ziel `cyb3rshade.github.io`, Proxy-Status **DNS only** (graues Wölkchen, sonst kann GitHub kein Zertifikat ausstellen).
4. **Domain im Repo eintragen:** *Settings* → *Pages* → *Custom domain*: `lodestar.ottaris.com` → *Save*. GitHub prüft den DNS-Eintrag (bis zu einer Stunde). Die Bestätigung der Domain `ottaris.com` im Konto (TXT-Eintrag `_github-pages-challenge-…`) gilt auch für Subdomains.
5. **HTTPS:** Wenn der Haken grün ist, *Enforce HTTPS* anhaken. Das Zertifikat kommt von selbst, meist nach wenigen Minuten.
6. **Prüfen:** `https://lodestar.ottaris.com` öffnen, Suche Hannover → Köln, in den Einstellungen „Datenschutz und Quellen“ ansehen.

Die Domain `ottaris.com` selbst hängt am Repo `ottaris-web`. Das bleibt unberührt, denn die Subdomain gehört zu **diesem** Repo, und alle anderen Apps unter `cyb3rshade.github.io/<repo>` ändern sich nicht.

Danach: alte Adresse umstellen (nächster Abschnitt), Kachel auf `ottaris.com` (`apps/ottaris-web`), `og:url` und Manifest passen schon.

## Umzug von Sidequest

Die App hieß *Sidequest by Cybershade* und lag unter `https://cyb3rshade.github.io/sidequest/`. Weil sich die Adresse ändert, ändert sich die Origin: `localStorage` und Service Worker bleiben unter der alten Adresse zurück, die neue App wäre leer.

- **Alte Seite:** Das Repo `sidequest` wird zur Weiterleitung (Vorlage `tools/weiterleitung/sidequest-zu-lodestar/` im Workspace-Kit, Anleitung dort in der `README.md`). Sie leitet mit Pfad und Teilen-Link weiter, hängt Merkliste, Einstellungen, Plan und letzte Route als `#umzug=<base64url(JSON)>` an (der Teil hinter `#` geht nie an einen Server) und meldet den alten Service Worker ab. **Erst einspielen, wenn die neue Adresse läuft.**
- **Neue App:** `web/js/umzug.js` liest `#umzug=…` beim Start (vor allem anderen), entfernt es sofort aus Adresse und Verlauf und übernimmt nur die vier bekannten Schlüssel `af-settings`, `af-favs`, `af-plan`, `af-last`, **streng geprüft** (Typen, Längen, ID-Muster, `javascript:`-Adressen geleert, höchstens 500 Merkpunkte) und nur, wenn lokal noch nichts steht. Danach ein Willkommens-Hinweis. Ein alter Teilen-Link hinter dem `&` bleibt erhalten.
- **iPhone:** Eine auf dem Home-Bildschirm installierte App hat einen eigenen Speicher und zeigt nur die Weiterleitungsseite. Dort die App unter der neuen Adresse neu hinzufügen.
- Die Weiterleitung kann später entfernt werden, wenn sie niemand mehr braucht. Die Schlüssel `af-*` bleiben, sie werden nie umbenannt.

## Tests

| Befehl | Inhalt |
|---|---|
| `npm run check` | `scripts/check.sh`, schnell, ohne Browser |
| `npm test` | `tests/smoke.cjs` (Suche Hannover → Köln, 390 × 844 und 1440 × 900, hell und dunkel, Datenquellen, Umzug mit Angriffs-Nutzdaten, Rückgängig, Fokus, CSP), `tests/bilder.cjs` (Foto aus OSM-Tag, Platzhalter, kaputtes Bild), `tests/sw.cjs` (Service Worker, Offline-Start, Caches) |
| `npm run test:build` | `tests/build-test.sh`: Datenbau mit synthetischen OSM-Dateien (zwei Länder mit demselben Grenzweg in verschiedenen Versionen) |
| `python3 tests/test_build.py` | `keep_tags()` ohne osmium (läuft auch in `check.sh`) |

Externe Dienste werden nie echt aufgerufen, immer per Route-Interception gemockt. Chromium: `CHROMIUM_PATH` setzen, sonst der vorinstallierte (Cloud) oder Chrome (GitHub-Runner). Hat sich ein Oberflächentext geändert, auf den ein Test wartet, den Test anpassen. Für größere Last (Richtwerte bei 6.000 Treffern mit 4-facher CPU-Drosselung: Neuaufbau ~100 ms, Filterwechsel unter 100 ms) künstliche Kacheln mit mehreren Tausend Zielen entlang einer Strecke erzeugen.

Vor dem Commit: neue Datei in `FILES` (`sw.js`) und in `index.html`? Neue Tags in `KEEP`? Kategoriefarbe und Symbol ergänzt? Neue Quelle in CSP und „Datenquellen und Lizenzen“? Changelog-Eintrag?
