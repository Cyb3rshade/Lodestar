// Lodestar by Ottaris · Kern: Version, Hilfsfunktionen, Speicher, Hinweise
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
'use strict';
// Version dieses Builds. Der Deploy ersetzt den Platzhalter (nicht von Hand ändern); lokal bleibt er stehen = Entwicklungsstand.
const BUILD = '__BUILD__';
const isDev = BUILD.startsWith('__');
// ===================== Grundlagen =====================
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc = encodeURIComponent;
const fmtKm = m => (m/1000).toLocaleString('de-DE', {maximumFractionDigits: m < 10000 ? 1 : 0});
const fmtDur = s => { const m = Math.max(1, Math.round(s/60)), h = Math.floor(m/60); return h ? `${h} h${m%60 ? ' ' + (m%60) + ' min' : ''}` : `${m} min`; };
const fmtTime = d => d.toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'});
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;
const isNarrow = () => innerWidth < 760;
function hav(a, b){
  const R=6371000, t=Math.PI/180, dLa=(b[0]-a[0])*t, dLo=(b[1]-a[1])*t;
  const x=Math.sin(dLa/2)**2 + Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}
// Grobe Schätzung des Umwegs: hin und zurück, Straßenfaktor 1,3, im Schnitt 55 km/h
const detourMin = off => Math.max(2, Math.round(off/1000 * 2 * 1.3 / 55 * 60));
const store = {
  get(k, d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} },
};
async function getJSON(url, what, ms=20000){
  let r;
  try{ r = await fetch(url, {signal: AbortSignal.timeout(ms)}); }
  catch(e){ throw new Error(`${what} nicht erreichbar. Internetverbindung prüfen.`); }
  if(!r.ok) throw new Error(`${what} antwortet mit Fehler ${r.status}.`);
  return r.json();
}
let toastTimer, toastUndo = null;
// Kurzer Hinweis unten. Mit {undo: fn} bekommt er einen „Rückgängig“-Knopf und bleibt länger stehen (Styleguide: Rückgängig statt Rückfrage).
function toast(msg, opts = {}){
  const t = $('toast'); t.replaceChildren(); t.append(Object.assign(document.createElement('span'), {textContent: msg}));
  toastUndo = typeof opts.undo === 'function' ? opts.undo : null;
  if(toastUndo) t.append(Object.assign(document.createElement('button'), {type: 'button', className: 'toast-undo', textContent: 'Rückgängig'}));
  t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; toastUndo = null; }, toastUndo ? 7000 : 2600);
}
$('toast').addEventListener('click', e => {
  if(!e.target.closest('.toast-undo') || !toastUndo) return;
  const fn = toastUndo; toastUndo = null; clearTimeout(toastTimer); $('toast').hidden = true; fn();
});
function setProgress(f){ const p=$('progress'); if(f == null){ p.hidden=true; return; } p.hidden=false; p.firstElementChild.style.width=Math.round(f*100)+'%'; }
