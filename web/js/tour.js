'use strict';
// Lodestar by Ottaris · Merken und Tour
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Merken & Tour =====================
function toggleFav(id){
  if(state.favs[id]){ const was = state.favs[id]; delete state.favs[id];
    toast('Nicht mehr gemerkt', {undo: () => { state.favs[id] = was; store.set('af-favs', state.favs); render(); if(state.activeId === id && $('dActions')) $('dActions').innerHTML = detailActions(findEntry(id)); }}); }
  else{ const r = state.byId.get(id); if(!r) return;
    state.favs[id] = {id, name: r.name, lat: r.lat, lon: r.lon, sid: r.s.id, web: r.t.website || r.t['contact:website'] || '', added: Date.now()}; toast('Gemerkt'); }
  store.set('af-favs', state.favs); render();
  if(state.activeId === id && $('dActions')) $('dActions').innerHTML = detailActions(findEntry(id));
}
const stayOf = r => state.plan.stay[r.id] ?? STAY[r.s.id] ?? (r.s.id.startsWith('r_') ? 75 : 60);
const tourItems = () => state.tour.map(id => state.byId.get(id)).filter(Boolean).sort((a, b) => a.km - b.km);
const savePlan = () => store.set('af-plan', state.plan);
function tourWaypoints(){
  const R = state.route, stopKm = [0, ...R.legEnds.slice(0, -1), R.dist];
  return [...R.points.map((p, i) => ({kind: 'stop', p, km: i === 0 ? -1 : i === R.points.length-1 ? Infinity : stopKm[i], label: state.stops[i]})),
          ...tourItems().map(r => ({kind: 'place', p: [r.lat, r.lon], km: r.km, label: r.name || r.s.label, r}))].sort((a, b) => a.km - b.km);
}
function toggleTour(id){
  const i = state.tour.indexOf(id);
  if(i >= 0){ state.tour.splice(i, 1); toast('Aus der Tour entfernt'); } else { state.tour.push(id); toast('Zur Tour hinzugefügt'); }
  syncHash(); render(); updateTour();
  if(state.activeId === id && $('dActions')) $('dActions').innerHTML = detailActions(findEntry(id));
}
let tourSeq = 0;
async function updateTour(rerender = true){
  const R = state.route; if(!R || isNear()) return;
  const seq = ++tourSeq, wps = tourWaypoints();
  if(!state.tour.length){ state.tourRoute = {coords: R.coords, legs: R.legDur, dur: R.dur, dist: R.dist, wps}; drawRoute(false); if(rerender) render(); return; }
  state.tourBusy = true; if(rerender && state.sheet === 'tourSheet') renderTour();
  try{ const rt = await osrm(wps.map(w => w.p)); if(seq !== tourSeq) return;
    state.tourRoute = {coords: rt.geometry.coordinates.map(([lo, la]) => [la, lo]), legs: rt.legs.map(l => l.duration), dur: rt.duration, dist: rt.distance, wps}; }
  catch(e){ if(seq === tourSeq) toast(e.message); }
  finally{ if(seq === tourSeq){ state.tourBusy = false; drawRoute(false); if(rerender) render(); } }
}
function renderTour(){
  const body = $('tourBody'), foot = $('tourFoot'), R = state.route, T = state.tourRoute;
  if(!R){ body.innerHTML = '<p class="empty">Plane zuerst eine Route.</p>'; foot.innerHTML = ''; return; }
  if(state.tourBusy || !T){ body.innerHTML = '<div class="shimmer" style="height:40px;margin-bottom:12px"></div><div class="shimmer" style="height:240px"></div>'; foot.innerHTML = ''; return; }
  const [hh, mm] = (state.plan.dep || '09:00').split(':').map(Number);
  let t = new Date(); t.setHours(hh, mm, 0, 0);
  let stay = 0; const rows = [];
  T.wps.forEach((w, i) => {
    if(i > 0) t = new Date(t.getTime() + (T.legs[i-1] || 0) * 1000);
    const edge = i === 0 || i === T.wps.length-1;
    if(w.kind === 'stop'){
      rows.push(`<li class="tl${edge ? ' edge' : ''}"><time>${i === 0 ? '' : 'ca. '}${fmtTime(t)}</time><span class="pip"></span><div class="tl-card"><div class="txt"><strong>${esc(w.label)}</strong><small>${i === 0 ? 'Start' : edge ? 'Ziel' : 'Zwischenstopp'}</small></div></div></li>`);
    }else{
      const r = w.r, st = stayOf(r);
      rows.push(`<li class="tl place"><time>ca. ${fmtTime(t)}</time><span class="pip"></span><div class="tl-card">${tileHtml(r.m, 36, 20)}
        <div class="txt"><button type="button" class="txt-btn" data-open="${esc(r.id)}"><strong>${esc(r.name || r.s.label)}</strong><small>${esc(r.s.label)}, ca. +${r.mins} min</small></button>
        ${settings.stay ? `<select data-stay="${esc(r.id)}" aria-label="Aufenthalt bei ${esc(r.name)}">${STAY_OPTS.map(o => `<option value="${o}"${o === st ? ' selected' : ''}>${fmtDur(o*60)} vor Ort</option>`).join('')}</select>` : ''}</div>
        <button type="button" class="tl-remove" data-tour="${esc(r.id)}" aria-label="${esc(r.name)} aus der Tour entfernen">${icon('x', 18, 2)}</button></div></li>`);
      if(settings.stay){ stay += st * 60; t = new Date(t.getTime() + st * 60000); }
    }
  });
  const extra = Math.max(0, T.dur - R.dur), n = state.tour.length;
  body.innerHTML = `<div class="tour-top"><div class="tour-sum"><b>${fmtDur(T.dur)}</b> Fahrt<small>${n ? `davon ${fmtDur(extra)} für ${n} Ziel${n > 1 ? 'e' : ''}` : 'direkt, ohne Ziele'}${settings.stay && stay ? `, dazu ${fmtDur(stay)} vor Ort` : ''}</small></div>
      <label>Abfahrt<input type="time" id="dep" value="${esc(state.plan.dep)}"></label></div>
    <ol class="timeline">${rows.join('')}</ol>
    ${n ? '' : '<p class="note">Noch keine Ziele in der Tour. Tippe in der Liste auf +.</p>'}
    <button type="button" class="text-btn" data-close style="padding-left:0">Weitere Ziele hinzufügen</button>`;
  const links = gmapsLinks(T.wps);
  foot.innerHTML = `${links.map((l, i) => `<a class="primary-btn" href="${l}" target="_blank" rel="noopener"${i ? ' style="margin-top:8px"' : ''}>${icon('nav', 20, 2)}${links.length > 1 ? `Google Maps, Teil ${i+1} von ${links.length}` : 'In Google Maps starten'}</a>`).join('')}
    <div class="btn-row"><button type="button" class="secondary-btn" id="gpxBtn">${icon('download', 18)}GPX-Datei</button><button type="button" class="secondary-btn" id="tourShare">${icon('share', 18)}Tour teilen</button></div>
    ${links.length > 1 ? '<p class="note">Google Maps nimmt höchstens 9 Zwischenziele pro Link. Teil 2 beginnt, wo Teil 1 endet.</p>' : ''}`;
}
$('tourBody').addEventListener('change', e => {
  if(e.target.id === 'dep'){ state.plan.dep = e.target.value || '09:00'; savePlan(); renderTour(); renderTourbar(); }
  if(e.target.dataset.stay){ state.plan.stay[e.target.dataset.stay] = +e.target.value; savePlan(); renderTour(); renderTourbar(); }
});
const pt = w => `${w.p[0].toFixed(5)},${w.p[1].toFixed(5)}`;
function gmapsLinks(wps){
  const links = [];
  for(let i = 0; i < wps.length - 1; i += 10){
    const part = wps.slice(i, Math.min(i + 11, wps.length)), mid = part.slice(1, -1).map(pt).join('|');
    links.push(`https://www.google.com/maps/dir/?api=1&origin=${pt(part[0])}&destination=${pt(part[part.length-1])}${mid ? '&waypoints=' + enc(mid) : ''}&travelmode=driving`);
  }
  return links;
}
function downloadGpx(){
  const T = state.tourRoute; if(!T) return;
  const x = s => esc(s).replace(/&#39;/g, '&apos;'), name = `${state.stops[0]} nach ${state.stops[state.stops.length-1]}`;
  const step = Math.max(1, Math.floor(T.coords.length / 4000));
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Lodestar by Ottaris" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><name>${x(name)}</name></metadata>
${T.wps.map(w => `<wpt lat="${w.p[0]}" lon="${w.p[1]}"><name>${x(w.label)}</name></wpt>`).join('\n')}
<rte><name>${x(name)}</name>
${T.wps.map(w => `<rtept lat="${w.p[0]}" lon="${w.p[1]}"><name>${x(w.label)}</name></rtept>`).join('\n')}
</rte>
<trk><name>${x(name)}</name><trkseg>${T.coords.filter((_, i) => i % step === 0 || i === T.coords.length-1).map(([la, lo]) => `<trkpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"/>`).join('')}</trkseg></trk>
</gpx>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([gpx], {type: 'application/gpx+xml'})); a.download = 'lodestar-tour.gpx';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('GPX-Datei gespeichert');
}
