'use strict';
// Lodestar by Ottaris · Überrasch mich, Klicks, Start
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Überrasch mich =====================
$('diceBtn').addEventListener('click', () => {
  const b = $('diceBtn'); b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll');
  if(!state.route){ toast('Plane zuerst eine Route, dann würfeln'); return; }
  const items = visible().filter(r => r.name); if(!items.length){ toast('Keine Ziele mit den aktuellen Filtern'); return; }
  let pick; do{ pick = items[Math.floor(Math.random() * items.length)]; }while(items.length > 1 && pick.id === state.lastSurprise);
  state.lastSurprise = pick.id;
  setTimeout(() => { map.flyTo([pick.lat, pick.lon], 12, {duration: reduceMotion ? 0 : 1}); openDetail(pick.id); }, reduceMotion ? 0 : 450);
});

// ===================== Klicks in Listen & Overlays =====================
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if(o){ openDetail(o.dataset.open); return; }
  const tr = e.target.closest('[data-tour]'); if(tr){ toggleTour(tr.dataset.tour); return; }
  const fv = e.target.closest('[data-fav]'); if(fv){ toggleFav(fv.dataset.fav); return; }
  if(e.target.closest('[data-open-tour]')){ openSheet('tourSheet'); return; }
  if(e.target.closest('[data-open-route]')){ openSheet('routeSheet'); return; }
  if(e.target.closest('[data-open-filter]')){ openSheet('filterSheet'); return; }
  if(e.target.closest('[data-open-install]')){ openSheet('installSheet'); return; }
  if(e.target.closest('[data-more]')){ showMore(); return; }
  if(e.target.closest('#gpxBtn')){ downloadGpx(); return; }
  if(e.target.closest('#tourShare')) share();
});

// ===================== Start =====================
(async function init(){
  paintIcons();
  try{ const r = await fetch('data/meta.json', {cache: 'no-store'}); if(r.ok){ state.meta = await r.json(); state.tileSet = new Set(state.meta.tiles); } }catch(e){}
  try{
    const r = await fetch('categories.json?v=' + enc(state.meta?.built || Date.now()), {cache: 'no-store'}); if(!r.ok) throw new Error();
    state.MAIN = (await r.json()).main;
    state.MAIN.forEach(m => m.subs.forEach(s => { s.m = m; state.SUB[s.id] = s; }));
    state.mains = new Set(state.MAIN.filter(m => m.on).map(m => m.id));
  }catch(e){ $('listSub').textContent = 'App-Dateien konnten nicht geladen werden. Läuft die Seite über eine Webadresse?'; return; }
  applyTheme();
  let fromLink = readHash(), restored = false;
  if(!fromLink){   // kein Link: die letzte Route wiederherstellen, wenn sie noch frisch ist
    const last = store.get(LAST_KEY, null);
    if(last?.h && Date.now() - last.t < LAST_HOURS * 3600e3){ history.replaceState(null, '', '#' + last.h); fromLink = restored = readHash(); }
    else if(last) store.set(LAST_KEY, null);
  }
  renderStops(); render(); setPanel(isNarrow() ? 'peek' : 'half');
  if(movedKeys) toast('Willkommen bei Lodestar. Merkliste und Einstellungen sind mitgekommen.');
  else if(restored) toast('Deine letzte Route wird wiederhergestellt …');
  if(fromLink) search(); else openSheet('routeSheet');
  if(store.get('af-news-pending', 0)){ store.set('af-news-pending', null); showBar(isDev ? 'App aktualisiert' : `Aktualisiert auf ${BUILD}`, 'Was ist neu', () => openSheet('newsSheet'), 15000); }
  setTimeout(checkUpdate, 3000);
  if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
