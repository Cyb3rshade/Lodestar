// Lodestar by Ottaris · Start vor dem ersten Zeichnen (liegt in einer eigenen Datei, damit die CSP keine Inline-Skripte erlauben muss).
// 1. Theme setzen, damit nichts aufblitzt. 2. Frame-Sperre (frame-ancestors lässt sich bei GitHub Pages nicht per Header setzen).
(function () {
  try {
    var s = JSON.parse(localStorage.getItem('af-settings')) || {}, t = s.theme || 'auto';
    if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  } catch (e) { document.documentElement.dataset.theme = 'light'; }
  if (window.top !== window.self) {
    document.documentElement.hidden = true;
    try { window.top.location.replace(window.self.location.href); } catch (e) { /* in fremdem Rahmen nicht erlaubt: Seite bleibt verborgen */ }
  }
})();
