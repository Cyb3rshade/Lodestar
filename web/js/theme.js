'use strict';
// Lodestar by Ottaris · Einstellungen und Theme
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Einstellungen & Theme =====================
const settings = Object.assign({theme: 'auto', stay: false, radius: 8, named: true, suggest: true}, store.get('af-settings', {}));
const darkMq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const t = settings.theme === 'auto' ? (darkMq.matches ? 'dark' : 'light') : settings.theme;
  document.documentElement.dataset.theme = t;
  $('themeColor').setAttribute('content', t === 'dark' ? '#091226' : '#F4EEE2');
  if(state.route){ drawRoute(false); if(state.results.length) render(); }
}
darkMq.addEventListener?.('change', () => settings.theme === 'auto' && applyTheme());
const saveSettings = () => store.set('af-settings', settings);
const cssCache = new Map();
const cssVar = n => { const t = document.documentElement.dataset.theme + n; if(!cssCache.has(t)) cssCache.set(t, getComputedStyle(document.documentElement).getPropertyValue(n).trim()); return cssCache.get(t); };
