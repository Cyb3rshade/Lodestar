# Marke und Recht (Recherche vom 10.12.2026)

Stand der Recherche per Websuche. **Keine Rechtsberatung.** Die Markenregister (DPMAregister, TMview, EUIPO eSearch) waren aus der Arbeitsumgebung nicht erreichbar, die Registerabfrage steht deshalb noch aus (Checkliste unten).

## 1. Markenprüfung „Lodestar“

**Was die Websuche zeigt (kein Ersatz für die Registersuche):**

- Eine deutsche oder EU-Marke „Lodestar“ war per Websuche **nicht** zu finden. Das heißt nur: Die Suchmaschine indexiert die Register kaum. Ausgeschlossen ist nichts.
- **Mehrere Treffer in anderen Registern, Klasse 42 und 9:** UK (Wortmarke „Lodestar“ in Klasse 42, veröffentlicht Oktober 2025, Waren und Dienste unklar), USA (u. a. Lodestar Software Inc. für KI-Datensätze, Lodestar Technology Inc. für Software in 9/13/42, Edenic Era LLC für Spiele-Software, eine Einzelperson mit Anmeldung für Klasse 42 vom Dezember 2025). Das Wort ist ein **beliebter Name**.
- **Gleicher Zweck:** „Lodestar Hub“ (Sacramento, USA) betreibt eine Plattform für Outdoor-Reiseplanung. Das ist die nächste Verwandtschaft zu Lodestar (Ausflugsziele, Routen). Ob sie in der EU Schutz hat, ist offen. Wenn ja, wäre die Warenähnlichkeit hoch.
- In den App-Stores heißt keine der bekannten Routen-Apps (Roadtrippers, Roadie, TripIt, SmartStops) so.

**Einschätzung:** „Lodestar“ ist ein gebräuchliches englisches Wort (Leitstern). Der Name ist **nicht frei erfunden** und wird in vielen Branchen verwendet, daher ist der Schutzumfang einer eigenen Marke schmal und das Risiko, mit einer älteren Marke zusammenzustoßen, real. Für eine kostenlose, nicht kommerzielle Freunde-App ist das Risiko klein. Vor einem **Store-Auftritt, Werbung oder Einnahmen** sollte die Registersuche gemacht sein.

**Checkliste Registersuche (selbst, kostenlos):**

1. DPMAregister (`register.dpma.de`): „Marken“ → Wortsuche „Lodestar“, Ähnlichkeitssuche an, Klassen 9, 38, 39, 41, 42.
2. TMview (`tmdn.org/tmview`): „Lodestar“, Ämter EUIPO, DPMA, WIPO, Klassen wie oben. Dort sieht man auch Schreibweisen wie „Lode Star“ und „Lodestarr“.
3. EUIPO eSearch plus: dieselbe Suche für Unionsmarken.
4. Inhaber der Treffer notieren, Status (eingetragen, angemeldet, gelöscht) und Waren und Dienste (Software für Reise oder Navigation? Dann kritisch).
5. Danach entscheiden: Name behalten, mit Zusatz „by Ottaris“ (hilft gegen Verwechslung, ersetzt die Prüfung nicht) oder neuer Name.

**Kosten:** DPMA-Anmeldung online 290 € für bis zu drei Klassen (weitere Klasse 100 €, Zahlung binnen drei Monaten). EU-Marke (EUIPO) ab 850 € für eine Klasse. Das Amt prüft **nur absolute Schutzhindernisse**, ältere Marken muss man selbst recherchieren und gegebenenfalls Widersprüche abwarten. Eine anwaltliche Ähnlichkeitsrecherche kostet am Markt grob 300 bis 1.500 €. Klasse-42-Texte konkret formulieren (z. B. „Bereitstellung nicht herunterladbarer Software für die Routen- und Ausflugsplanung“), nicht „IT-Dienstleistungen“.

## 2. Markenprüfung „Ottaris“

- Kein Eintrag „Ottaris“ per Websuche. Ähnlich: **otris software AG** (Dortmund, Software für Digitalisierung und Compliance, Klasse 9 und 42, schon in `OTTARIS.md` vermerkt) und **Otaris Interactive Services GmbH** (Bremen, Software und Dienste für mobile Kommunikation, seit 2006). Beide klingen ähnlich und arbeiten in Software, ein Widerspruch ist denkbar.
- **Empfehlung:** In TMview und DPMAregister „Ottaris“, „Otaris“, „Otris“ mit Ähnlichkeitssuche prüfen, bevor die Marke angemeldet wird oder die Apps in einen Store gehen.

## 3. Was für eine solche App sonst gefordert wird

### Datenschutz (DSGVO)

- Die App nutzt Dienste Dritter, die die **IP-Adresse** sehen (Karte, Ortssuche, Route, Wetter, Wikipedia, Fotos). IP-Adressen sind personenbezogene Daten. Es braucht deshalb eine **Datenschutzerklärung**, die diese Dienste nennt, und eine **Rechtsgrundlage** (üblich: berechtigtes Interesse, Art. 6 Abs. 1 lit. f, für die gewünschte Funktion). Das steht seit 10.12.2026 in `ottaris-web/datenschutz.html` und in der App („Datenschutz und Quellen“). Beim Prüfen auf Vollständigkeit helfen kann ein Anwalt oder der Datenschutzbeauftragte der Landesbehörde.
- **Aktuelle Rechtsprechung beachten:** Das OLG München hat Ende 2025 Schadensersatz nach Art. 82 DSGVO für Drittanbieter-Tools ohne ausreichende Zweckbindung bejaht (Kopfsätze, Volltext nicht geprüft). Das betrifft Tracker und Analyse-Dienste. Lodestar hat keine. Gut für die Argumentation: kein Tracking, kein eigener Server, Ortsvorschläge abschaltbar, Fotos und Wetter erst beim Öffnen eines Ziels.
- Offene Folgerung: Wetter und Fotos beim Öffnen eines Ziels laden weiter automatisch. Wer es ganz streng will, macht daraus „Tippen zum Laden“ (Stand 10.12.2026: bleibt so, bei Bedarf mit Melvin entscheiden).
- Auskunft, Löschung: Es gibt nichts zu löschen, weil nichts gespeichert wird. Das gehört in die Erklärung (steht dort).

### Impressum

- § 5 DDG verlangt ein Impressum für **geschäftsmäßige** Telemedien. Das ist weiter gefasst als „mit Einnahmen“: Entscheidend ist ein öffentlich zugängliches Angebot, nicht der Preis. Reine Privatseiten sind ausgenommen, eine **öffentliche App in einem Store** wird in der Praxis meist als impressumspflichtig angesehen (Abmahnungen wegen fehlendem App-Impressum sind bekannt). Bei einer Webseite für Freunde ohne Einnahmen ist es eine **Grauzone**.
- Stand: `ottaris.com` hat kein Impressum (Melvins Entscheidung, `OTTARIS.md`). **Spätestens vor dem Store-Auftritt, vor Einnahmen oder öffentlicher Werbung** ein Impressum anlegen (Name, ladungsfähige Anschrift, E-Mail, bei Privatperson keine Firmenangaben nötig). Auch Datenschutzerklärung und Impressum müssen in der App erreichbar sein (Lodestar verlinkt die Erklärung aus den Einstellungen, ein Impressumslink käme daneben).

### Barrierefreiheit (BFSG)

- Das Barrierefreiheitsstärkungsgesetz gilt seit 28.06.2025 für bestimmte **Dienstleistungen im elektronischen Geschäftsverkehr mit Verbrauchern** (Verträge online, z. B. Shops). Kleinstunternehmen (unter 10 Beschäftigte und höchstens 2 Mio. € Umsatz) sind bei Dienstleistungen ausgenommen. Eine **kostenlose App ohne Vertragsabschluss** fällt wohl nicht darunter. Lodestar hält die Grundregeln trotzdem ein (Tippflächen, Fokus, Beschriftungen, Kontrast, `prefers-reduced-motion`).

### Dienste und Nutzungsbedingungen (technisch und rechtlich wichtig)

- **OSRM-Demoserver:** nur eine Demo ohne Zusage („best effort“), laut Projekt **nicht für den Produktivbetrieb**, kann jederzeit abgeschaltet werden, starke Nutzung ist untersagt. Für Freunde in Ordnung, **bei wachsender Nutzung oder Store-Auftritt ein Risiko.** Folge: Wenn mehr Nutzer kommen, Routing über einen eigenen oder gemieteten OSRM-Server oder einen Anbieter mit Vertrag. Das berührt den Grundsatz „kein eigener Server“, deshalb mit Melvin abstimmen.
- **OSM-Kacheln (`tile.openstreetmap.org`):** Nutzungsrichtlinie der OSMF. Gefordert sind eine gültige Kennung der Anwendung (Referer bzw. User-Agent), Namensnennung, Fair Use. **Starke Nutzung durch verteilte Apps braucht eine Genehmigung**, die OSMF empfiehlt eigene Kachelserver oder Anbieter. Zwei Punkte zum Nachsehen im Code (`web/js/karte.js`, `web/index.html`): (a) Die Seite setzt `<meta name="referrer" content="no-referrer">`, Kachelanfragen tragen dann keinen Referer, nach der Richtlinie wird der Referer verlangt (`Referer is required`-Sperre möglich); (b) Leaflet nutzt die Unterdomains `{s}` (a, b, c), die OSMF empfiehlt inzwischen die Adresse `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Beides **vor einem Wachstum prüfen**, am besten im Browser mit Netzwerkanzeige gegen die aktuelle Richtlinie (`operations.osmfoundation.org/policies/tiles/`, aus der Arbeitsumgebung nicht abrufbar).
- **Photon (Komoot):** öffentliche API, „sei fair“, bei starker Nutzung gedrosselt, keine Verfügbarkeitszusage, in der Vergangenheit Ausfälle (Februar 2025). Ortsvorschläge sind abschaltbar. Bei Bedarf selbst hosten.
- **Open-Meteo:** kostenlos für **nicht-kommerzielle** Nutzung, bei kommerzieller Nutzung ist ein bezahlter Zugang nötig (aktuelle Bedingungen auf der Seite des Anbieters prüfen). Namensnennung CC BY 4.0 steht in der App.
- **Wikipedia, Wikidata, Commons:** API-Regeln beachten (eigenen User-Agent, Fair Use), Texte CC BY-SA, Fotos mit Urheber und Lizenz am Bild (ist so umgesetzt).
- **Google Maps:** nur Links, kein Einbetten, keine API.

### Store-Auftritt (nur falls je gewünscht)

- Google Play: Entwicklerkonto einmalig 25 US-$, Datenschutzerklärung mit Link verpflichtend. Google führt ab 30.09.2026 in ersten Regionen eine **Entwicklerverifizierung** ein (globaler Start 2027), für Privatpersonen mit ID. Apple: Entwicklerprogramm 99 US-$ im Jahr, Datenschutzangaben („Privacy Nutrition Labels“) und Datenschutz-URL Pflicht.
- Als **Web-App (PWA)** bleibt Lodestar ohne Store und ohne diese Pflichten. Die Pflichten im Store (Impressum, Datenschutzangaben, Marke) kommen mit dem Store-Auftritt, nicht vorher.

## 4. Empfohlene Reihenfolge

1. **Jetzt, kostenlos (Melvin):** Registersuche für „Lodestar“ und „Ottaris“ (Checkliste oben), Treffer notieren und in `OTTARIS.md` festhalten.
2. **Vor mehr Nutzern:** Kachelrichtlinie und Referer prüfen (Claude kann das nach Absprache im Code anpassen), Plan B für Routing (OSRM) überlegen.
3. **Vor Store, Einnahmen oder Werbung:** Impressum, Markenanmeldung (DPMA, 290 €), Datenschutzerklärung von einer Fachperson gegenlesen lassen, Open-Meteo-Bedingungen prüfen.
