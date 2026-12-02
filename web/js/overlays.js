'use strict';
// Lodestar by Ottaris · Overlays
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Overlays =====================
// Fokus: Beim Öffnen merkt sich die App das auslösende Element und gibt den Fokus beim Schließen dorthin zurück; Tab bleibt im offenen Fenster.
let sheetOpener = null;
function openSheet(id){
  if(!state.sheet) sheetOpener = document.activeElement;
  if(state.sheet && state.sheet !== id) $(state.sheet).classList.remove('open'), $(state.sheet).hidden = true;
  const s = $(id); s.hidden = false; state.sheet = id;
  if(id === 'filterSheet') renderFilter();
  if(id === 'tourSheet') renderTour();
  if(id === 'settingsSheet') renderSettings();
  if(id === 'installSheet') renderInstall();
  if(id === 'newsSheet') renderNews();
  if(id === 'routeSheet'){ setMode(state.mode); renderStops(); $('radius').value = state.radius/1000; $('radiusOut').textContent = state.radius/1000 + ' km'; }
  paintIcons(s);
  const scrim = $('scrim');
  if(isNarrow() || id !== 'detailSheet'){ scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('show')); }
  requestAnimationFrame(() => s.classList.add('open'));
  setTimeout(() => (s.querySelector('input:not([type=range]), [data-close]') || s).focus({preventScroll: true}), 60);
}
function closeSheet(){
  const id = state.sheet; if(!id) return;
  const s = $(id); s.classList.remove('open'); state.sheet = null;
  const scrim = $('scrim'); scrim.classList.remove('show');
  setTimeout(() => { if(state.sheet !== id) s.hidden = true; if(!state.sheet) scrim.hidden = true; }, 340);
  if(sheetOpener?.isConnected && sheetOpener !== document.body) sheetOpener.focus({preventScroll: true});
  sheetOpener = null;
  if(id === 'detailSheet'){ state.activeId = null; highlightPin(null); document.querySelectorAll('.hit.active').forEach(h => h.classList.remove('active')); }
}
document.addEventListener('click', e => { if(e.target.closest('[data-close]')) closeSheet(); });
$('scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ closeSheet(); return; }
  if(e.key !== 'Tab' || !state.sheet || (state.sheet === 'detailSheet' && !isNarrow())) return;   // das Detail neben der Liste am Rechner ist kein Modal
  const s = $(state.sheet), f = [...s.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')].filter(el => el.offsetParent !== null);
  if(!f.length) return;
  const inside = s.contains(document.activeElement);
  if(e.shiftKey && (!inside || document.activeElement === f[0])){ e.preventDefault(); f[f.length-1].focus(); }
  else if(!e.shiftKey && (!inside || document.activeElement === f[f.length-1])){ e.preventDefault(); f[0].focus(); }
});
$('routeBtn').addEventListener('click', () => openSheet('routeSheet'));
$('filterBtn').addEventListener('click', () => openSheet('filterSheet'));
$('settingsBtn').addEventListener('click', () => openSheet('settingsSheet'));
