// Browser-Test Lodestar. Aufruf: node tests/smoke.cjs <web-Ordner> [Ausgabeordner für Screenshots]
// 390x844 und 1440x900, je hell und dunkel. Alle externen Dienste und die Datenkacheln sind gemockt.
const { chromium } = require("playwright-core");
const fs = require("fs"), path = require("path");
const { start, launchOptions, reporter } = require("./helpers.cjs");

const webDir = path.resolve(process.argv[2] || "web"), outDir = process.argv[3] && path.resolve(process.argv[3]);
if (outDir) fs.mkdirSync(outDir, { recursive: true });
const cats = JSON.parse(fs.readFileSync(path.join(webDir, "categories.json"), "utf8"));
const subs = cats.main.flatMap(m => m.subs.map(s => s.id));
const A = [52.3759, 9.732], B = [50.9375, 6.9603];
const line = Array.from({ length: 60 }, (_, k) => { const t = k / 59; return [A[1] + (B[1] - A[1]) * t, A[0] + (B[0] - A[0]) * t]; }); // [lon,lat]
const tiles = {};
line.forEach(([lo, la], k) => { for (let dj = -1; dj <= 1; dj++) { const id = `${Math.floor(la * 2)}_${Math.floor(lo * 2) + dj}`; (tiles[id] ||= []);
  if (k % 4 === 0) tiles[id].push([`n${k}${dj}`, la + 0.01 * dj, lo + 0.02 * dj, subs[(k + dj + 3) % subs.length], { name: `Testziel ${k}${dj}` }]); } });
const meta = { built: "2026-10-05T00:00:00Z", count: Object.values(tiles).flat().length, tileSize: 0.5, tiles: Object.keys(tiles) };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const feat = (name, [la, lo]) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lo, la] }, properties: { name, city: name, country: "Deutschland", countrycode: "DE", osm_value: "city" } });
const json = (route, o) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o), headers: { "access-control-allow-origin": "*" } });

(async () => {
  const srv = await start(webDir), t = reporter();
  const browser = await chromium.launch(launchOptions());
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const theme of ["light", "dark"]) {
    console.log(`\n== ${w}x${h} ${theme}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700 });
    await ctx.addInitScript(th => { try { localStorage.setItem("af-settings", JSON.stringify({ theme: th })); } catch (e) {} }, theme);
    const page = await ctx.newPage(); const errs = [], hosts = {}, unmocked = [];
    page.on("console", m => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", e => errs.push("pageerror: " + e.message));
    await page.route("**/*", route => {
      const u = new URL(route.request().url()); hosts[u.host] = (hosts[u.host] || 0) + 1;
      if (u.host === srv.host) {
        if (u.pathname === "/data/meta.json") return json(route, meta);
        const m = u.pathname.match(/^\/data\/tiles\/(.+)\.json$/); if (m) return json(route, tiles[m[1]] || []);
        return route.continue();
      }
      if (u.host === "photon.komoot.io") {
        if (u.pathname === "/reverse") return json(route, { features: [feat("Teststraße 1, Hannover", A)] });
        const q = (u.searchParams.get("q") || "").toLowerCase(); return json(route, { features: [feat(q.startsWith("k") ? "Köln" : "Hannover", q.startsWith("k") ? B : A)] });
      }
      if (u.host === "router.project-osrm.org") return json(route, { code: "Ok", routes: [{ distance: 290000, duration: 11000, geometry: { type: "LineString", coordinates: line }, legs: [{ distance: 290000, duration: 11000 }] }] });
      if (u.host.endsWith("tile.openstreetmap.org")) return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
      unmocked.push(u.host + u.pathname); return route.abort();
    });
    await page.goto(srv.url + "index.html"); await page.waitForFunction(() => window.L && document.querySelector(".leaflet-container"));
    t.ok(await page.evaluate(() => !!window.L && L.version === "1.9.4"), "Leaflet lokal geladen");
    t.ok(await page.evaluate(async () => { await document.fonts.load("700 16px \"Plus Jakarta Sans\""); return document.fonts.check("700 16px \"Plus Jakarta Sans\""); }), "Plus Jakarta Sans geladen");
    t.ok(await page.evaluate(() => document.documentElement.dataset.theme) === theme, "Theme " + theme);
    // Ortsvorschläge: an = Photon bekommt schon das Getippte, aus = beim Tippen geht nichts hinaus
    const ph = () => hosts["photon.komoot.io"] || 0, p0 = ph();
    await page.fill("#stops input", "Han"); await page.waitForTimeout(700);
    t.ok(ph() > p0, "Ortsvorschläge an: beim Tippen fragt die App Photon");
    await page.evaluate(() => { settings.suggest = false; }); const p1 = ph();
    await page.fill("#stops input", "Hann"); await page.waitForTimeout(700);
    t.ok(ph() === p1, "Ortsvorschläge aus: beim Tippen geht nichts an Photon");
    await page.evaluate(() => { settings.suggest = true; }); await page.fill("#stops input", "");
    t.ok(/openstreetmap\.org\/copyright/.test(await page.$eval(".leaflet-control-attribution", e => e.innerHTML)), "Attribution mit Link");
    // Quellenangabe: klein (nicht die Textgröße der App) und nie über dem Panel (Leaflet-Controls haben z-index 1000, das Panel 650)
    t.ok(await page.$eval(".leaflet-control-attribution", e => parseFloat(getComputedStyle(e).fontSize) <= 12), "Attribution klein (höchstens 12 px)");
    if (w < 760) {
      await page.keyboard.press("Escape"); await page.waitForTimeout(450);
      await page.evaluate(() => { document.getElementById("panel").style.setProperty("--panel-h", "700px"); document.documentElement.style.setProperty("--panel-visible", innerHeight * .52 + "px"); });
      await page.waitForTimeout(500);
      t.ok(await page.evaluate(() => { const a = document.querySelector(".leaflet-control-attribution").getBoundingClientRect(); const el = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2); return !el || !el.closest(".leaflet-control-attribution"); }), "Attribution liegt bei hohem Panel nicht über dem Panel");
      await page.evaluate(() => { document.getElementById("panel").style.removeProperty("--panel-h"); document.documentElement.style.removeProperty("--panel-visible"); });
    }
    if (await page.$eval("#routeSheet", e => e.hidden)) await page.click("#routeBtn");
    await page.waitForSelector("#stops input"); const inputs = await page.$$("#stops input");
    await inputs[0].fill("Hannover"); await inputs[inputs.length - 1].fill("Köln");
    await page.click("#goBtn"); await page.waitForSelector(".hit", { timeout: 15000 });
    const hits = (await page.$$(".hit")).length; t.ok(hits > 0, "Suche liefert Treffer: " + hits);
    if (outDir) await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-liste.png`) });
    // Rundgang: leises Angebot nach der ersten Suche, Spotlight-Schritte in der echten Oberfläche, Ende mit „Fertig“
    await page.waitForSelector("#updateBar:not([hidden])", { timeout: 4000 });
    t.ok(/Rundgang/.test(await page.$eval("#barText", e => e.textContent)), "Rundgang: Angebot nach der ersten Suche");
    t.ok(await page.evaluate(() => localStorage.getItem("af-rundgang")) === "1", "Rundgang: Angebot wird nur einmal gemacht");
    await page.click("#barGo"); await page.waitForSelector(".rg-tip h3", { timeout: 4000 });
    const titles = []; let shot = 0;
    for (let n = 0; n < 12 && await page.locator(".rg").count(); n++) {
      await page.waitForTimeout(450);
      const box = await page.evaluate(() => { const sp = document.querySelector(".rg-spot").getBoundingClientRect(), tp = document.querySelector(".rg-tip").getBoundingClientRect();
        return { inView: tp.left >= 0 && tp.right <= innerWidth && tp.top >= 0 && tp.bottom <= innerHeight, overlap: !(tp.bottom <= sp.top || tp.top >= sp.bottom), title: document.querySelector(".rg-tip h3").textContent }; });
      titles.push(box.title);
      t.ok(box.inView && !box.overlap, `Rundgang „${box.title}“: Karte im Bild und verdeckt die Stelle nicht`);
      if (outDir && ++shot <= 3) await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-rundgang${shot}.png`) });
      await page.click(".rg-tip [data-rg=next]");
    }
    t.ok(titles.length >= 5 && titles[0] === "Deine Strecke", "Rundgang: " + titles.length + " Schritte, beginnt mit der Strecke");
    t.ok(await page.locator(".rg").count() === 0, "Rundgang: endet nach „Fertig“");
    await page.waitForTimeout(300);
    // Escape beendet den Rundgang ebenfalls, ohne ein Fenster zu öffnen
    await page.evaluate(() => startRundgang()); await page.waitForSelector(".rg-tip h3", { timeout: 4000 }); await page.keyboard.press("Escape");
    t.ok(await page.locator(".rg").count() === 0 && await page.$eval("#routeSheet", e => e.hidden), "Rundgang: Escape beendet ihn");
    // Filter: „genauer“-Gruppen sind zu, öffnen sich per Tipp und zeigen die Auswahl an
    await page.click("#filterBtn"); await page.waitForSelector("#filterSheet:not([hidden])"); await page.waitForTimeout(400);
    const grp = page.locator(".grp-head").first();
    t.ok(await grp.getAttribute("aria-expanded") === "false" && await page.locator(".grp .chips").first().isHidden(), "Filter: Unterkategorien zunächst zugeklappt");
    await grp.click();
    t.ok(await page.locator(".grp-head").first().getAttribute("aria-expanded") === "true" && await page.locator(".grp .chips").first().isVisible(), "Filter: Tipp klappt die Unterkategorien auf");
    await page.locator(".grp .chip").first().click();
    t.ok(/1 gewählt/.test(await page.locator(".grp-head small").first().textContent()), "Filter: gewählte Unterkategorie wird in der Zeile gezählt");
    await page.locator(".grp .chip").first().click();   // Auswahl zurücknehmen, damit der Rest des Tests unverändert läuft
    if (outDir) await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-filter.png`) });   // für den Blick aufs Design
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    // Route-Fenster: Start und Ziel tauschen
    await page.click("#routeBtn"); await page.waitForSelector("#routeSheet:not([hidden])"); await page.waitForTimeout(300);
    const ends = () => page.$$eval("#stops input", els => [els[0].value, els[els.length - 1].value]);
    const before = await ends(); await page.click("[data-swap]"); const after = await ends();
    t.ok(before[0] && after[0] === before[1] && after[1] === before[0], `Start und Ziel tauschen (${before} → ${after})`);
    await page.click("[data-swap]");   // zurück
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    if (outDir) {   // Routen-Fenster und Detailansicht für den Blick aufs Design
      await page.click("#routeBtn"); await page.waitForSelector("#routeSheet:not([hidden])"); await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-route.png`) });
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    }
    await page.click("#settingsBtn"); await page.waitForSelector("#settingsSheet:not([hidden])");
    t.ok(await page.$eval("#sources", e => !e.open), "Einstellungen: Datenschutz und Quellen sind zugeklappt");
    t.ok(await page.$eval("#setSuggest", e => e.getAttribute("aria-checked") === "true"), "Einstellungen: Ortsvorschläge sind standardmäßig an");
    await page.click("#setSuggest");
    t.ok(await page.evaluate(() => JSON.parse(localStorage.getItem("af-settings")).suggest === false) && await page.$eval("#setSuggest", e => e.getAttribute("aria-checked") === "false"), "Einstellungen: Schalter schaltet die Ortsvorschläge aus und merkt es sich");
    await page.click("#setSuggest");
    t.ok(await page.$eval("#sourceLink", e => e.href === "https://github.com/Cyb3rshade/Lodestar" && /noopener/.test(e.rel)), "Einstellungen: Link „Quellcode und Lizenz“ zeigt aufs Repo");
    if (outDir) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-einstellungen-oben.png`) }); }
    await page.click("#sources summary"); await page.waitForTimeout(150);
    const body = await page.$eval("#settingsBody", e => e.innerText);
    t.ok(/Datenschutz und Quellen/.test(body) && /Was geht wohin, und wann/.test(body) && /ODbL/.test(body) && /Open-Meteo/.test(body) && /Ganze Datenschutzerklärung/.test(body), "Datenschutz und Quellen sichtbar");
    if (outDir) { await page.$eval("#settingsBody", e => e.scrollTo(0, 99999)); await page.waitForTimeout(250); await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-einstellungen.png`) }); }
    const ext = Object.keys(hosts).filter(x => x !== srv.host);
    t.ok(!ext.some(x => /google|gstatic|cloudflare|cdnjs/.test(x)), "Keine Google/CDN-Verbindung (Hosts: " + ext.join(", ") + ")");
    t.ok(unmocked.length === 0, "Keine ungemockten externen Aufrufe " + unmocked.join(","));
    t.ok(errs.length === 0, "Konsole ohne Fehler " + errs.slice(0, 3).join(" | "));
    {   // Detailansicht und Tour erst nach den Prüfungen: Detail ruft Wetter und Fotos ab (nicht gemockt, schlägt still fehl)
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      t.ok(await page.$eval("#tourbar", e => e.classList.contains("empty") && /Route öffnen/.test(e.textContent)), "Ohne Tour: Leiste ist nur eine leise Zeile mit „Route öffnen“");
      await page.click(".hit-open"); await page.waitForSelector("#detailSheet:not([hidden])"); await page.waitForTimeout(900);
      t.ok(await page.locator("#dActions .main").count() === 1 && /Zur Tour/.test(await page.$eval("#dActions .main", e => e.textContent)), "Detail: genau eine Hauptaktion „Zur Tour“");
      t.ok(await page.locator("#dActions .icon-btn").count() === 2, "Detail: Merken und Navigieren als leise Symbol-Knöpfe");
      t.ok(await page.$eval("#detailBody", e => { const l = e.querySelector(".linklist"); return !!l && l.compareDocumentPosition(e.querySelector("#dWx")) & Node.DOCUMENT_POSITION_PRECEDING; }), "Detail: Google-Links stehen als ruhige Liste unter dem Wetter");
      if (outDir) await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-detail.png`) });
      await page.click("#dActions .main"); await page.waitForTimeout(500);
      t.ok(/In deiner Tour/.test(await page.$eval("#dActions .main", e => e.textContent)), "Detail: „Zur Tour“ wird zu „In deiner Tour“");
      t.ok(await page.$eval("#tourbar", e => !e.classList.contains("empty") && /Tour mit 1 Ziel/.test(e.textContent)), "Mit Tour: Leiste zeigt „Tour mit 1 Ziel“");
      await page.click("[data-close]:visible"); await page.waitForTimeout(450);
      await page.click("[data-open-tour]"); await page.waitForSelector("#tourSheet.open"); await page.waitForTimeout(500);
      t.ok(await page.locator("#tourBody .tl.place").count() === 1 && /Fahrt/.test(await page.$eval("#tourBody .tour-sum", e => e.textContent)), "Tour-Fenster: Ziel in der Zeitleiste, Fahrzeit oben");
      if (outDir) await page.screenshot({ path: path.join(outDir, `lodestar-${w}-${theme}-tour.png`) });
    }
    await ctx.close();
  }

  // Umzug von der alten Adresse: Daten kommen als #umzug=… (base64url-JSON). Gültiges wird übernommen, Angriffs-Nutzdaten fallen durch, Vorhandenes bleibt.
  {
    console.log("\n== Umzug von der alten Adresse");
    const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const good = { id: "n1", name: "Gutes Ziel", lat: 52.1, lon: 9.1, sid: "zoo", web: "https://example.org/", added: 1 };
    const payload = { v: 1, d: {
      "af-settings": { theme: "dark", radius: 12, stay: true, named: false, evil: "<img src=x onerror=alert(1)>" },
      "af-favs": { n1: good, n2: { id: "n2", name: "Böse", lat: 1, lon: 1, sid: "zoo", web: "javascript:alert(1)", added: 2 }, "__proto__": { id: "__proto__", name: "x", lat: 1, lon: 1, sid: "zoo" }, n3: { id: "n3", name: "Falsche Koordinate", lat: 999, lon: 0, sid: "zoo" }, n4: { id: "x", name: "ID passt nicht", lat: 1, lon: 1, sid: "zoo" } },
      "af-plan": { dep: "07:30", stay: { n1: 45, n2: 99999, "../x": 5 } },
      "af-unbekannt": { a: 1 } } };
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await ctx.newPage(); const errs = [];
    page.on("console", m => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", e => errs.push("pageerror: " + e.message));
    page.on("dialog", d => { errs.push("dialog: " + d.message()); d.dismiss(); });
    await page.route("**/*", route => { const u = new URL(route.request().url());
      if (u.host === srv.host) { if (u.pathname === "/data/meta.json") return json(route, meta); return route.continue(); }
      if (u.host.endsWith("tile.openstreetmap.org")) return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
      if (u.host === "photon.komoot.io") return json(route, { features: [] });   // der Teilen-Link löst eine Suche aus, die ins Leere läuft
      if (u.host === "router.project-osrm.org") return json(route, { code: "NoRoute" });
      return route.abort(); });
    await page.goto(srv.url + "index.html#umzug=" + b64(payload)); await page.waitForFunction(() => window.L && document.querySelector(".leaflet-container"));
    const got = await page.evaluate(() => ({ s: JSON.parse(localStorage.getItem("af-settings")), f: JSON.parse(localStorage.getItem("af-favs")), p: JSON.parse(localStorage.getItem("af-plan")), x: localStorage.getItem("af-unbekannt"), hash: location.hash }));
    t.ok(got.hash === "", "#umzug sofort aus der Adresse entfernt");
    t.ok(got.s && got.s.theme === "dark" && got.s.radius === 12 && got.s.stay === true && got.s.named === false && !("evil" in got.s), "Einstellungen übernommen, Unbekanntes verworfen");
    t.ok(got.f && Object.keys(got.f).join() === "n1,n2" && got.f.n1.web === "https://example.org/" && got.f.n2.web === "", "Merkliste: __proto__, falsche ID und Koordinate verworfen, javascript:-Adresse geleert: " + Object.keys(got.f || {}).join());
    t.ok(got.p && got.p.dep === "07:30" && got.p.stay.n1 === 45 && !("n2" in got.p.stay) && !("../x" in got.p.stay), "Plan geprüft übernommen");
    t.ok(got.x === null, "Unbekannte Schlüssel werden nicht geschrieben");
    t.ok(/mitgekommen/.test(await page.$eval("#toast", e => e.textContent).catch(() => "")), "Willkommens-Hinweis sichtbar");
    // Rückgängig statt Rückfrage: Merkliste leeren fragt nicht nach (kein confirm), bietet aber „Rückgängig“ an; der Fokus kehrt zum Auslöser zurück
    await page.keyboard.press("Escape"); await page.waitForTimeout(450);   // das Routen-Fenster öffnet sich beim Start von selbst
    await page.click("#settingsBtn"); await page.waitForSelector("#settingsSheet.open");
    await page.click("#clearFavs");
    t.ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("af-favs"))).length) === 0, "Merkliste leeren: ohne Rückfrage geleert");
    t.ok(await page.locator("#toast .toast-undo").count() === 1, "Hinweis bietet „Rückgängig“ an");
    await page.click("#toast .toast-undo");
    t.ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("af-favs"))).join()) === "n1,n2", "Rückgängig stellt die Merkliste wieder her");
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    t.ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === "settingsBtn", "Fokus kehrt nach dem Schließen zum Auslöser zurück");
    await page.click("#settingsBtn"); await page.waitForSelector("#settingsSheet.open");
    for (let i = 0; i < 80; i++) await page.keyboard.press("Tab");
    t.ok(await page.evaluate(() => document.getElementById("settingsSheet").contains(document.activeElement)), "Tab bleibt im offenen Fenster (Fokus-Falle)");
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    // zweiter Aufruf: Vorhandenes wird nicht überschrieben (jeweils frisch laden: ein Aufruf nur mit anderem # lädt nicht neu)
    const fresh = async h => { await page.goto("about:blank"); await page.goto(srv.url + "index.html" + h); await page.waitForFunction(() => window.L && document.querySelector(".leaflet-container")); };
    await fresh("#umzug=" + b64({ v: 1, d: { "af-settings": { theme: "light" }, "af-plan": { dep: "11:11", stay: {} } } }));
    t.ok(await page.evaluate(() => JSON.parse(localStorage.getItem("af-settings")).theme === "dark" && JSON.parse(localStorage.getItem("af-plan")).dep === "07:30"), "Vorhandene Einstellungen und Plan bleiben");
    // ein alter Teilen-Link hinter den Umzugsdaten bleibt erhalten und wird gesucht
    await fresh("#umzug=" + b64({ v: 1, d: {} }) + "&s=Hannover%7CK%C3%B6ln");
    t.ok(await page.evaluate(() => location.hash.startsWith("#s=Hannover")), "Teilen-Link nach #umzug=… bleibt in der Adresse");
    // kaputte Nutzdaten dürfen nichts zerstören
    await fresh("#umzug=%%%"); await fresh("#umzug=AAAA"); await fresh("#umzug=" + "A".repeat(300000));
    t.ok(errs.length === 0, "Keine Fehler und kein Skript-Dialog: " + errs.slice(0, 3).join(" | "));
    await ctx.close();
  }

  // Strenge CSP: ein eingeschleustes Inline-Skript darf nicht laufen, ein fremder Verbindungsaufbau wird blockiert
  {
    console.log("\n== Sicherheit (CSP)");
    const ctx = await browser.newContext(); const page = await ctx.newPage(); const viol = [];
    page.on("console", m => { if (/Content Security Policy|Refused to/.test(m.text())) viol.push(m.text()); });
    await page.route("**/*", r => { const u = new URL(r.request().url()); return u.host === srv.host ? (u.pathname === "/data/meta.json" ? json(r, meta) : r.continue()) : r.abort(); });
    await page.goto(srv.url + "index.html"); await page.waitForFunction(() => window.L && document.querySelector(".leaflet-container"));
    t.ok(await page.evaluate(() => !!document.querySelector('meta[http-equiv="Content-Security-Policy"]') && !document.querySelector("script:not([src])")), "CSP-Meta vorhanden, kein Inline-Skript im Dokument");
    await page.evaluate(() => { const s = document.createElement("script"); s.textContent = "window.__inline = 1"; document.head.appendChild(s); });
    t.ok(await page.evaluate(() => window.__inline) === undefined, "Inline-Skript wird von der CSP blockiert");
    t.ok(await page.evaluate(() => fetch("https://example.org/x").then(() => "durchgelassen", () => "blockiert")) === "blockiert", "Fremde Adresse außerhalb der Liste ist blockiert");
    t.ok(viol.length >= 1, "CSP meldet die Verstöße (" + viol.length + ")");
    await ctx.close();
  }
  await browser.close(); await srv.close(); process.exit(t.done("Lodestar-Smoke"));
})().catch(e => { console.error(e); process.exit(2); });
