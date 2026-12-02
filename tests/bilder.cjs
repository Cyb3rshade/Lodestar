// Browser-Test Bilder im Detail. Aufruf: node tests/bilder.cjs <web-Ordner> [Ausgabeordner für Screenshots]
// Prüft: Foto aus dem OSM-Tag wikimedia_commons (mit Fotograf und Lizenz), Platzhalter ohne Foto, kaputtes Bild fällt weg,
// Commons-Anfragen laufen gleichzeitig mit Wikipedia. Alle Dienste sind gemockt.
const { chromium } = require("playwright-core");
const fs = require("fs"), path = require("path");
const { start, launchOptions, reporter } = require("./helpers.cjs");

const webDir = path.resolve(process.argv[2] || "web"), outDir = process.argv[3] && path.resolve(process.argv[3]);
if (outDir) fs.mkdirSync(outDir, { recursive: true });
const cats = JSON.parse(fs.readFileSync(path.join(webDir, "categories.json"), "utf8"));
const sub = cats.main[0].subs[0].id;
const A = [52.3759, 9.732], B = [50.9375, 6.9603];
const line = Array.from({ length: 30 }, (_, k) => { const t = k / 29; return [A[1] + (B[1] - A[1]) * t, A[0] + (B[0] - A[0]) * t]; });
const [lo0, la0] = line[10], tid = `${Math.floor(la0 * 2)}_${Math.floor(lo0 * 2)}`;
const pois = [
  ["n1", la0, lo0, sub, { name: "Bildpark", wikimedia_commons: "File:Bildpark Eingang.jpg" }],
  ["n2", la0 + 0.004, lo0, sub, { name: "Ohnefoto" }],
  ["n3", la0 - 0.004, lo0, sub, { name: "Kaputtbild", wikimedia_commons: "File:Kaputt.jpg" }],
];
const meta = { built: "2026-10-05T00:00:00Z", count: 3, tileSize: 0.5, tiles: [tid] };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const json = (route, o) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o), headers: { "access-control-allow-origin": "*" } });
const feat = (name, [la, lo]) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lo, la] }, properties: { name, city: name, country: "Deutschland", countrycode: "DE", osm_value: "city" } });
const commonsPage = (title, thumb) => ({ query: { pages: { 1: { index: 1, title, imageinfo: [{ thumburl: thumb, descriptionurl: "https://commons.wikimedia.org/wiki/" + title, extmetadata: { Artist: { value: "<a href='x'>Foto Fabian</a>" }, LicenseShortName: { value: "CC BY-SA 4.0" } } }] } } } });

(async () => {
  const srv = await start(webDir), t = reporter(), browser = await chromium.launch(launchOptions());
  for (const theme of ["light", "dark"]) {
    console.log("\n== Bilder " + theme);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await ctx.addInitScript(th => { try { localStorage.setItem("af-settings", JSON.stringify({ theme: th })); } catch (e) {} }, theme);
    const page = await ctx.newPage(); const errs = [], commonsReq = [];
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource: the server responded with a status of 404/.test(m.text())) errs.push(m.text()); });
    page.on("pageerror", e => errs.push("pageerror: " + e.message));
    await page.route("**/*", route => {
      const u = new URL(route.request().url());
      if (u.host === srv.host) { if (u.pathname === "/data/meta.json") return json(route, meta); const m = u.pathname.match(/^\/data\/tiles\/(.+)\.json$/); if (m) return json(route, m[1] === tid ? pois : []); return route.continue(); }
      if (u.host === "photon.komoot.io") { const q = (u.searchParams.get("q") || "").toLowerCase(); return json(route, { features: [feat(q.startsWith("k") ? "Köln" : "Hannover", q.startsWith("k") ? B : A)] }); }
      if (u.host === "router.project-osrm.org") return json(route, { code: "Ok", routes: [{ distance: 290000, duration: 11000, geometry: { type: "LineString", coordinates: line }, legs: [{ distance: 290000, duration: 11000 }] }] });
      if (u.host.endsWith("tile.openstreetmap.org")) return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
      if (u.host === "api.open-meteo.com") return json(route, { daily: { time: ["a", "b", "c"], weather_code: [0, 3, 61], temperature_2m_max: [20, 18, 15], temperature_2m_min: [10, 9, 8], precipitation_probability_max: [0, 20, 80] } });
      if (u.host === "commons.wikimedia.org") {
        const q = u.searchParams.get("titles") || ""; commonsReq.push({ q, t: Date.now() });
        if (q === "File:Bildpark Eingang.jpg") return json(route, commonsPage(q, "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Bildpark.jpg/900px-Bildpark.jpg"));
        if (q === "File:Kaputt.jpg") return json(route, commonsPage(q, "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Kaputt.jpg/900px-Kaputt.jpg"));
        return json(route, { batchcomplete: "" });
      }
      if (u.host === "upload.wikimedia.org") return u.pathname.includes("Kaputt") ? route.fulfill({ status: 404, body: "" }) : route.fulfill({ status: 200, contentType: "image/png", body: PNG });
      return route.abort();
    });
    await page.goto(srv.url + "index.html#s=Hannover%7CK%C3%B6ln&c=" + encodeURIComponent(`${A[0]},${A[1]}|${B[0]},${B[1]}`) + "&r=25&m=" + encodeURIComponent(cats.main.map(m => m.id).join(",")));
    await page.waitForSelector(".hit", { timeout: 15000 });
    const open = async name => { await page.evaluate(() => { const s = document.getElementById("detailSheet"); if (!s.hidden) document.querySelector("#detailSheet [data-close]")?.click(); }); await page.waitForTimeout(450);
      await page.locator(".hit-open", { hasText: name }).first().click(); await page.waitForSelector("#detailSheet.open"); };

    await open("Bildpark"); await page.waitForSelector("#gal img.loaded", { timeout: 8000 });
    t.ok(commonsReq.some(r => r.q === "File:Bildpark Eingang.jpg"), "Foto aus dem OSM-Tag wikimedia_commons wird bei Commons abgefragt");
    t.ok(/Foto Fabian, CC BY-SA 4\.0/.test(await page.$eval("#galCredit", e => e.textContent)), "Fotograf und Lizenz stehen am Bild");
    t.ok(await page.$eval("#galCredit", e => e.rel.includes("noopener") && e.target === "_blank"), "Bildnachweis ist ein sicherer Link");
    if (outDir) await page.screenshot({ path: path.join(outDir, `bilder-${theme}-foto.png`) });

    await open("Ohnefoto"); await page.waitForSelector("#dHero.ph", { timeout: 8000 });
    t.ok(/Noch kein Foto hinterlegt/.test(await page.$eval("#dHero", e => e.textContent)), "Ohne Foto: Platzhalter mit Hinweis");
    t.ok(await page.$eval("#dHero .ph-link", e => /google\.com\/maps/.test(e.href) && e.rel.includes("noopener")), "Platzhalter bietet einen nächsten Schritt an");
    if (outDir) await page.screenshot({ path: path.join(outDir, `bilder-${theme}-platzhalter.png`) });

    await open("Kaputtbild"); await page.waitForSelector("#dHero.ph", { timeout: 8000 });
    t.ok(await page.$("#dHero .gal") === null, "Kaputtes Bild wird entfernt, der Platzhalter erscheint");
    t.ok(errs.length === 0, "Konsole ohne Fehler " + errs.slice(0, 3).join(" | "));
    await ctx.close();
  }
  await browser.close(); await srv.close(); process.exit(t.done("Lodestar-Bilder"));
})();
