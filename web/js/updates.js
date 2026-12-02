'use strict';
// Lodestar by Ottaris · Updates
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Updates =====================
// Der Deploy schreibt version.json (Build-Stempel). Weicht er von BUILD ab, gibt es eine neuere Version:
// Banner „Neue Version bereit“, ein Tipp lädt die App neu (der Service Worker holt Dateien netzwerk-zuerst).
const UPDATE_EVERY = 5 * 60e3;
let lastCheck = 0, barAct = null, barT;
state.update = null;
function showBar(text, label, act, ms = 0){
  $('barText').textContent = text; $('barGo').textContent = label; barAct = act; $('updateBar').hidden = false;
  clearTimeout(barT); if(ms) barT = setTimeout(hideBar, ms);
}
const hideBar = () => { $('updateBar').hidden = true; barAct = null; clearTimeout(barT); };
$('barGo').addEventListener('click', () => { const a = barAct; hideBar(); a?.(); });
$('barX').addEventListener('click', hideBar);
async function checkUpdate(manual = false){
  if(isDev){ if(manual) toast('Entwicklungsstand: keine Update-Prüfung'); return; }
  lastCheck = Date.now();
  try{
    const r = await fetch('version.json?t=' + Date.now(), {cache: 'no-store'}); if(!r.ok) throw new Error();
    const j = await r.json();
    if(j.build && j.build !== BUILD){
      const fresh = state.update !== j.build; state.update = j.build;
      if(state.sheet === 'settingsSheet'){ renderSettings(); if(manual) toast('Neue Version verfügbar'); }   // dort reicht der Knopf, der Banner würde den Titel verdecken
      else if(fresh || manual) showBar('Neue Version bereit', 'Aktualisieren', applyUpdate);
    }else{ state.update = null; if(manual) toast('Du hast die neueste Version'); }
  }catch(e){ if(manual) toast('Update-Prüfung nicht möglich. Bist du online?'); }
}
async function applyUpdate(){
  store.set('af-news-pending', 1);   // nach dem Neuladen auf „Was ist neu“ hinweisen
  saveLast();
  try{ const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); }catch(e){}
  location.reload();
}
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && Date.now() - lastCheck > UPDATE_EVERY) checkUpdate(); });
async function renderNews(){
  const body = $('newsBody'); body.innerHTML = '<div class="shimmer" style="height:120px"></div>';
  try{
    const r = await fetch('changelog.json?t=' + Date.now(), {cache: 'no-store'}); if(!r.ok) throw new Error();
    const list = (await r.json()).slice(0, 6);
    body.innerHTML = list.map(e => `<article class="news-entry"><h3>${esc(e.title)}</h3>${/^\d{4}-\d{2}-\d{2}$/.test(e.id) ? `<time datetime="${e.id}">${new Date(e.id).toLocaleDateString('de-DE', {day: 'numeric', month: 'long', year: 'numeric'})}</time>` : ''}<ul>${e.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></article>`).join('');
  }catch(e){ body.innerHTML = '<p class="empty">Die Neuigkeiten lassen sich gerade nicht laden. Bist du online?</p>'; }
}
