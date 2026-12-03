// Service-Worker-Test Lodestar. Aufruf: node tests/sw.cjs <web-Ordner>
// Prüft: Installation, Aufräumen alter af-shell-Caches (af-data bleibt), Schrift/Leaflet/Icons im Cache, Offline-Start.
const { chromium } = require("playwright-core");
const path = require("path");
const { start, launchOptions, reporter } = require("./helpers.cjs");

(async () => {
  const srv = await start(path.resolve(process.argv[2] || "web")), t = reporter();
  const b = await chromium.launch(launchOptions()); const ctx = await b.newContext(); const page = await ctx.newPage();
  await page.route(/photon|osrm|tile\.openstreetmap/, r => r.abort());
  await page.route("**/data/meta.json", r => r.fulfill({ status: 404, body: "" }));
  await page.goto(srv.url + "index.html");
  await page.evaluate(async () => { await caches.open("af-shell-v15"); await caches.open("af-data-v1"); });
  await page.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  // Der Service Worker löscht die alten Caches beim Aktivieren. Auf langsamen CI-Rechnern sah die Seite den gelöschten Cache noch kurz
  // (einmal Warten und danach erneut Lesen reichte nicht): deshalb in einer Schleife lesen und genau den Stand prüfen, der die Bedingung erfüllt.
  let keys = [];
  for (let i = 0; i < 50; i++) {
    keys = await page.evaluate(() => caches.keys());
    if (keys.includes("af-shell-__BUILD__") && !keys.includes("af-shell-v15")) break;
    await page.waitForTimeout(200);
  }
  t.ok(keys.includes("af-shell-__BUILD__") && keys.includes("af-data-v1") && !keys.includes("af-shell-v15"), "Caches: " + keys.join(", "));
  const cached = await page.evaluate(async () => (await (await caches.open("af-shell-__BUILD__")).keys()).map(r => new URL(r.url).pathname));
  t.ok(["/fonts/plus-jakarta-sans-latin-wght-normal.woff2", "/js/start.js", "/boot.js", "/vendor/leaflet/leaflet.js", "/index.html", "/icon-512.png"].every(f => cached.includes(f)), `Shell enthält Schrift, Leaflet, Icons (${cached.length} Dateien)`);
  await page.reload(); await page.waitForFunction(() => navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.goto(srv.url + "index.html"); await page.waitForSelector(".leaflet-container", { timeout: 10000 });
  t.ok(await page.evaluate(() => !!window.L && !!document.querySelector(".topbar")), "Offline-Start: App und Leaflet laden aus dem Cache");
  t.ok(await page.evaluate(async () => { await document.fonts.load("700 16px \"Plus Jakarta Sans\""); return document.fonts.check("700 16px \"Plus Jakarta Sans\""); }), "Offline: Plus Jakarta Sans verfügbar");
  await b.close(); await srv.close(); process.exit(t.done("Lodestar-Service-Worker"));
})().catch(e => { console.error(e); process.exit(2); });
