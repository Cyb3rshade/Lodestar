'use strict';
// Lodestar by Ottaris · Teilen und Link
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Teilen & Link =====================
function shareParams(withTips){
  const p = new URLSearchParams();
  p.set('s', state.stops.join('|')); p.set('r', (state.route?.radius || state.radius) / 1000);
  if(state.stopInfo.some(Boolean)) p.set('c', state.stopInfo.map(x => x ? x.p[0].toFixed(5) + ',' + x.p[1].toFixed(5) : '').join('|'));
  if(state.mains.size) p.set('m', [...state.mains].join(','));
  if(state.subs.size) p.set('u', [...state.subs].join(','));
  if(state.extras.size) p.set('x', [...state.extras].join(','));
  if(state.kw) p.set('k', state.kw);
  if(state.route && state.maxOff < state.route.radius) p.set('o', Math.round(state.maxOff) / 1000);
  if(withTips){ const ids = Object.keys(state.favs).filter(id => state.byId.has(id)).slice(0, 40); if(ids.length) p.set('t', ids.join(',')); }
  if(state.tour.length) p.set('w', state.tour.join(','));
  return p;
}
// Letzte Route merken: Wer die App versehentlich schließt (oder kurz in eine andere App wechselt), findet seine Route beim Zurückkommen wieder.
// Gespeichert wird nur die Anfrage (Orte, Filter, Tour), nicht das Ergebnis. Die Route wird beim Start neu berechnet, die Daten kommen aus dem Cache.
const LAST_KEY = 'af-last', LAST_HOURS = 12;
function saveLast(){ if(state.route && !isNear()) store.set(LAST_KEY, {t: Date.now(), h: shareParams(false).toString()}); }
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') saveLast(); });
addEventListener('pagehide', saveLast);
const syncHash = () => { if(isNear()) return; history.replaceState(null, '', '#' + shareParams(false).toString()); saveLast(); };
function readHash(){
  const p = new URLSearchParams(location.hash.slice(1)); if(!p.get('s')) return false;
  state.stops = p.get('s').split('|');
  const cs = (p.get('c') || '').split('|');
  state.stopInfo = state.stops.map((label, i) => { const m = (cs[i] || '').split(',').map(Number); return m.length === 2 && m.every(Number.isFinite) ? {p: m, label, short: label.split(',')[0]} : null; });
  const r = +p.get('r'); if(r >= 2 && r <= 25) state.radius = state.maxOff = r * 1000;
  state.mains = new Set((p.get('m') || '').split(',').filter(id => state.MAIN.some(m => m.id === id)));
  if(p.has('u')) state.subs = new Set(p.get('u').split(','));
  if(p.has('x')) state.extras = new Set(p.get('x').split(','));
  if(p.has('k')) state.kw = p.get('k');
  const o = +p.get('o'); if(o >= 0.5 && o * 1000 < state.radius) state.maxOff = o * 1000;
  if(p.has('t')) state.tips = new Set(p.get('t').split(','));
  if(p.has('w')) state.pendingTour = p.get('w').split(',');
  return true;
}
async function share(){
  const p = shareParams(true), url = location.origin + location.pathname + '#' + p.toString(), n = state.tour.length;
  const text = `Lodestar: Ausflugsziele von ${state.stops[0]} nach ${state.stops[state.stops.length-1]}${n ? `, Tour mit ${n} Ziel${n > 1 ? 'en' : ''}` : ''}`;
  try{ if(navigator.share) await navigator.share({title: 'Lodestar', text, url}); else{ await navigator.clipboard.writeText(url); toast('Link kopiert'); } }
  catch(e){ if(e.name !== 'AbortError') toast('Teilen nicht möglich'); }
}
$('shareBtn').addEventListener('click', share);
