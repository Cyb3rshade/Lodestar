// Hilfen für die Browser-Tests: kleiner statischer Webserver (nur Node), Chromium-Start, Ergebnis-Ausgabe.
// start(dir) → { url, close }. Der Server hört nur auf 127.0.0.1 und nimmt einen freien Port.
const http = require("http"), fs = require("fs"), path = require("path");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".txt": "text/plain" };

function start(dir) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("nicht gefunden"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () =>
    resolve({ url: `http://127.0.0.1:${server.address().port}/`, host: `127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r)) })));
}

// Chromium: eigene Angabe (CHROMIUM_PATH), sonst der vorinstallierte (Cloud-Umgebung), sonst das Chrome der GitHub-Runner
function launchOptions() {
  const p = process.env.CHROMIUM_PATH || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : null);
  return { ...(p ? { executablePath: p } : { channel: "chrome" }), args: ["--no-sandbox"] };
}

function reporter() {
  const r = { fails: 0, ok(c, m) { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) r.fails++; }, done(label) {
    console.log(r.fails ? `\n${r.fails} FEHLER (${label})` : `\nALLES GRÜN (${label})`); return r.fails ? 1 : 0; } };
  return r;
}
module.exports = { start, launchOptions, reporter };
