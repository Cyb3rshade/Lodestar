# CLAUDE.md – Lodestar by Ottaris

Ausflugsziele entlang einer Route (früher „Sidequest by Cybershade“, umbenannt und auf Ottaris umgestellt am 2.12.2026). Statische Web-App, öffentlich, für Melvins Freunde. Gemeinsame Regeln: `../../CLAUDE.md`, `../../ARCHITEKTUR.md`, `../../OTTARIS.md` (Cybershade Workspace, diese App liegt dort unter `apps/lodestar/`). Marke, Farben, Schrift: `../../OTTARIS.md`, Referenz für Look und Texte ist `apps/ottaris-web`.

**Details nur bei Bedarf lesen:** `docs/aufbau.md` (App, Module, Sicherheit, UI-Regeln) · `docs/daten.md` (Datenbau, Kategorien, Bilder) · `docs/betrieb.md` (Deploy, Adresse, Umzug von Sidequest, Tests) · `docs/recht-und-marke.md` (Markenprüfung, Impressum, Datenschutz, Dienste-Bedingungen, Store).

## Was immer gilt

- **Adresse:** `https://lodestar.ottaris.com` (GitHub Pages mit eigener Subdomain, CNAME bei Cloudflare). Feste Adresse nie ändern, sie steckt in geteilten Links. Alte Adresse `cyb3rshade.github.io/sidequest` leitet mit Datenübernahme hierher.
- **Kein Framework, keine Build-Werkzeuge.** `web/` wird 1:1 veröffentlicht. Skripte sind klassische Module unter `web/js/` (Ladereihenfolge in `index.html`, jedes neue Modul auch in `FILES` in `web/sw.js`). Globale Namen nie wie Browser-Objekte wählen.
- **Strenge CSP** (`index.html`): keine Inline-Skripte, neue Dienste vorher in `connect-src`/`img-src` eintragen und in „Einstellungen → Datenschutz und Quellen“ nennen. Alles von außen (Hash, Tags, Antworten) wie fremde Eingabe prüfen.
- **Datenschutz-Grundsatz (Melvin 9.12.2026):** Lodestar gibt keine Daten bewusst an andere weiter, speichert nichts auf einem Server und trackt nicht (keine Konten, keine Cookies, keine Statistik). Alles Persönliche bleibt im Browser. Dienste von Dritten sehen bei einer Anfrage zwangsläufig die IP-Adresse und die Suchanfrage: Das ist in „Einstellungen → Datenschutz und Quellen“ (Was geht wohin, und wann) und in `ottaris-web/datenschutz.html` offen genannt. Neue Funktionen, die Daten abgeben, nur nach Absprache, im Zweifel datensparsam (erst bei Tipp laden, nur das Nötige senden).
- **Keine API-Schlüssel**, Freunde brauchen nie einen eigenen. Nur kostenlose, schlüsselfreie Quellen. Braucht ein Dienst je einen Schlüssel, nur über Zwischenserver und nach Absprache mit Melvin.
- **Nichts von Dritten nachladen**, Schriften und Leaflet liegen im Repo mit Lizenzdatei.
- **Texte:** Deutsch, Du, locker und direkt. Gefundene Orte heißen **„Ziele“** (nicht „Sidequests“, nie „Abstecher“). Platzhalter „z. B. Hannover“ und „z. B. Köln“, keine persönlichen Orte vorbelegen.
- **Speicherschlüssel `af-*` nie umbenennen** (`af-settings`, `af-favs`, `af-plan`, `af-last`, `af-news-pending`), sie kommen beim Umzug von Sidequest mit.
- **Changelog-Regel:** Jede Änderung, die Nutzer merken, bekommt einen Eintrag in `web/changelog.json` (neueste zuerst, im selben Commit).
- **Styleguide „Wohlfühlen“** (`../../STYLEGUIDE.md`): Rückgängig statt Rückfrage (kein `confirm()`), kein leerer Bildschirm ohne nächsten Schritt, Tippflächen ≥ 44 px, `prefers-reduced-motion`, Fokus bleibt im offenen Fenster.
- `__BUILD__` steht nur in `web/js/kern.js` (einmal) und `web/sw.js`. Der Deploy stempelt es, nie von Hand ändern.

## Vor dem Push

`npm run check` und `npm test` (oder im Workspace der Skill `release-check`). Nach Änderungen an `categories.json` (oder umbenanntem Cache-Präfix im Workflow) lädt der nächste Deploy alle Länder neu (parallel, 30 bis 90 min je nach Geofabrik-Tempo), das vorher sagen.

## Stand

- **2.12.2026:** Umbau von Sidequest zu Lodestar: neuer Name, Ottaris-Design (Nachtblau, Gold, Creme, Plus Jakarta Sans), neues Icon (goldener Pin mit Leitstern), Module statt einer `app.js`, strenge CSP, Tests und CI im Repo, Bilder verbessert (OSM-Tag `wikimedia_commons`, parallele Abfragen, Platzhalter), Merkliste mit „Rückgängig“, Datenübernahme von der alten Adresse.
- **3.12.2026:** Erster Deploy scheiterte in `deploy-pages` (GitHub fand das Artefakt nicht) und verlor den 2-Stunden-Datenbau, weil der Cache erst am Jobende gespeichert wird. Workflow umgebaut: Länder parallel auf eigenen Runnern, Cache sofort gespeichert, Deploy als eigener Job (`docs/betrieb.md`).
- **3.12.2026 Design:** Kategoriefarben „Sternbild“ und Auswahl in Gold sind live (`docs/aufbau.md`, Abschnitt Design). Melvin will die Oberfläche **intuitiv, sehr überschaubar, hochwertig, elegant, professionell**, Vorgehen **in Etappen**, Glow **dezent an Schlüsselstellen** (Hauptknopf, Auswahl, gewähltes Ziel, Tour-Linie). Etappe 1 erledigt (Kopfzeile mit Strecke und Fahrzeit, Liste mit km-Einheit und betontem Umweg, Glas-Optik, Willkommen). Etappe 2 erledigt (Filter: Suchfeld mit Lupe, „genauer“-Gruppen zugeklappt mit Zähler; Route: Start/Ziel tauschen, Zwischenstopp-Knopf, goldener Regler). **Etappe 3 erledigt** (3.12.: Detail mit goldener Hauptaktion, Stern und Navigation leise, Links als Liste unten; Tour-Leiste ohne Ziele nur eine dünne Zeile, Tour-Fenster mit großer Fahrzeit, goldene Stationen, Tour-Linie mit goldenem Schimmer). **Etappe 4 erledigt** (3.12.: Einstellungen in vier Gruppen nach Gebrauch, goldene Schalter, Datenquellen zugeklappt, Merkliste leeren unten). **Design-Etappen damit komplett**, weitere Wünsche von Melvin abwarten. Vor dem Push je Etappe `node tests/smoke.cjs web <Ordner>` für Screenshots (Liste, Filter, Route, Detail, Einstellungen).
- **10.12.2026:** Datenschutz in der App (Melvin): Schalter „Ortsvorschläge beim Tippen“ (Standard an), Übersicht „Was geht wohin, und wann“, Link auf die ganze Erklärung (`docs/aufbau.md`). IP-Verschleierung geht im Web nicht in der App selbst, nur über einen Zwischenserver (Cloudflare Worker oder Pi), der dann alles sieht und die Gratisdienste bremst. Nur auf Melvins Wunsch bauen.
- **9.12.2026:** Kachel auf `ottaris.com` ist drin (Repo `ottaris-web`, mit Datenschutz-Abschnitt „Lodestar“).
- **10.12.2026 Lizenz:** Melvin hat **AGPL-3.0** gewählt (`LICENSE`, `package.json`, README-Abschnitt „Lizenz“: Name, Logo und Fremdteile sind ausgenommen). Einstellungen → „Quellcode und Lizenz“ verlinkt das Repo (AGPL §13). Neue Fremdteile nur mit AGPL-verträglicher Lizenz einbinden.
- **10.12.2026 Recherche** zu Marke und Pflichten: `docs/recht-und-marke.md`. Offen (Melvin): Registersuche für „Lodestar“ und „Ottaris“ (Checkliste dort; Register aus der Arbeitsumgebung nicht erreichbar). Offen (Claude, nach Absprache): OSM-Kachelrichtlinie prüfen (Referer trotz `no-referrer`, Unterdomains `{s}`), Plan B für OSRM-Demoserver bei mehr Nutzern.
- **4.12.2026:** Subdomain `lodestar.ottaris.com` läuft (Melvin). **Rundgang** (Spotlight-Tour, `web/js/rundgang.js`, `docs/aufbau.md`) gebaut; **Weiterleitung der alten Sidequest-Adresse ist eingespielt** (Repo `sidequest`, Commit `42ac28d`, lokal Ende-zu-Ende geprüft, Live-Prüfung bei Melvin).
- Ideen: „Geöffnet bei Ankunft“, echte Umweg-Minuten, Rundtour, Ladestationen, Lieblingsfilter.
