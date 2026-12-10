'use strict';
// Lodestar by Ottaris · Orte, Route und Modus „In der Nähe“
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Haltepunkte & Route =====================
function renderStops(){
  const n = state.stops.length;
  $('stops').innerHTML = state.stops.map((v, i) => {
    const kind = i === 0 ? 'Start' : i === n-1 ? 'Ziel' : `Zwischenstopp ${i}`;
    const hint = i === 0 ? 'Start, z. B. Hannover' : i === n-1 ? 'Ziel, z. B. Köln' : 'Zwischenstopp';
    const tool = i === 0 ? `<button type="button" class="icon-btn flat" data-locate aria-label="Mein Standort als Start">${icon('locate')}</button>`
      : i < n-1 ? `<button type="button" class="icon-btn flat" data-remove="${i}" aria-label="${kind} entfernen">${icon('x')}</button>` : `<button type="button" class="icon-btn flat" data-swap aria-label="Start und Ziel tauschen">${icon('swap')}</button>`;
    return `<li class="stop-row${i>0 && i<n-1 ? ' mid' : ''}"><span class="dot" aria-hidden="true"></span>
      <input type="text" data-stop="${i}" list="places" value="${esc(v)}" placeholder="${hint}" aria-label="${kind}" required>${tool}</li>`;
  }).join('');
}
// Lesbare Bezeichnung aus Photon-Daten: Name, Straße, PLZ Ort, bei Ausland das Land
function placeLabel(pr){
  const city = pr.city || pr.town || pr.village || pr.locality || pr.district || pr.county;
  const street = pr.street ? pr.street + (pr.housenumber ? ' ' + pr.housenumber : '') : '';
  const parts = [];
  if(pr.name && pr.name !== city && pr.name !== pr.street) parts.push(pr.name);
  if(street) parts.push(street);
  if(city) parts.push((pr.postcode ? pr.postcode + ' ' : '') + city);
  else if(pr.state && pr.state !== pr.name) parts.push(pr.state);
  if(pr.countrycode && pr.countrycode !== 'DE' && pr.country) parts.push(pr.country);
  return [...new Set(parts)].join(', ') || pr.name || '';
}
const placeShort = pr => pr.name || pr.city || pr.town || pr.village || pr.street || '';
const featureInfo = f => ({p: [f.geometry.coordinates[1], f.geometry.coordinates[0]], label: placeLabel(f.properties), short: placeShort(f.properties)});
const sugMap = new Map();
$('stops').addEventListener('input', e => {
  const i = e.target.dataset.stop; if(i == null) return;
  const v = e.target.value; state.stops[+i] = v;
  state.stopInfo[+i] = sugMap.get(v) || null;   // aus der Vorschlagsliste gewählt: Koordinaten direkt übernehmen
  if(!state.stopInfo[+i]) suggest(v);
});
$('stops').addEventListener('click', e => {
  if(e.target.closest('[data-swap]')){
    const l = state.stops.length - 1;
    [state.stops[0], state.stops[l]] = [state.stops[l], state.stops[0]]; [state.stopInfo[0], state.stopInfo[l]] = [state.stopInfo[l], state.stopInfo[0]];
    renderStops(); return;
  }
  const rm = e.target.closest('[data-remove]');
  if(rm){ const i = +rm.dataset.remove; state.stops.splice(i, 1); state.stopInfo.splice(i, 1); renderStops(); return; }
  if(e.target.closest('[data-locate]')){
    if(!navigator.geolocation){ toast('Standort wird von diesem Browser nicht unterstützt'); return; }
    state.stops[0] = 'Standort wird ermittelt …'; state.stopInfo[0] = null; renderStops();
    navigator.geolocation.getCurrentPosition(async pos => {
      const p = [pos.coords.latitude, pos.coords.longitude];
      state.stopInfo[0] = {p, label: 'Mein Standort', short: 'Mein Standort'}; state.stops[0] = 'Mein Standort'; renderStops();
      const info = await reverseGeocode(p);
      if(info && state.stopInfo[0]?.p === p){ state.stopInfo[0] = {...info, p}; state.stops[0] = info.label; renderStops(); }
      toast('Standort übernommen');
    }, () => { state.stops[0] = ''; renderStops(); toast('Standort nicht verfügbar'); }, {timeout: 10000, enableHighAccuracy: true});
  }
});
$('addStop').addEventListener('click', () => {
  const at = state.stops.length - 1; state.stops.splice(at, 0, ''); state.stopInfo.splice(at, 0, null);
  renderStops(); $('stops').querySelector(`[data-stop="${at}"]`)?.focus();
});
// ===================== Modus „In der Nähe“ =====================
// Fahrzeit-Schätzung wie beim Umweg: Luftlinie, Straßenfaktor 1,3, im Schnitt 55 km/h (nur eine Richtung)
const driveMin = km => Math.round(km * 1.3 / 55 * 60);
const fmtMin = m => m < 60 ? `${m} min` : `${Math.floor(m/60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
function renderNearRadius(){
  const km = state.near.km;
  $('nearRadius').value = km; $('nearRadiusOut').textContent = km + ' km';
  $('nearTime').textContent = `Luftlinie, das sind etwa ${fmtMin(driveMin(km))} Fahrt`;
}
function setMode(mode){
  state.mode = mode;
  document.querySelectorAll('#modeSeg [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  const near = mode === 'near';
  $('routeFields').hidden = near; $('routeFields').disabled = near;
  $('nearFields').hidden = !near; $('nearFields').disabled = !near;
  $('routeSheetTitle').textContent = near ? 'Tagesausflug planen' : 'Route planen';
  $('goBtn').textContent = near ? 'Ziele suchen' : 'Route suchen';
  routeStatus('');
  if(near){ $('nearInput').value = state.near.text; renderNearRadius(); }
}
$('modeSeg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if(b) setMode(b.dataset.mode); });
$('nearRadius').addEventListener('input', e => { state.near.km = +e.target.value; renderNearRadius(); });
$('nearInput').addEventListener('input', e => {
  const v = e.target.value; state.near.text = v;
  state.near.info = sugMap.get(v) || null;   // aus der Vorschlagsliste gewählt: Koordinaten direkt übernehmen
  if(!state.near.info) suggest(v);
});
$('nearLocate').addEventListener('click', () => {
  if(!navigator.geolocation){ toast('Standort wird von diesem Browser nicht unterstützt'); return; }
  const input = $('nearInput'); input.value = state.near.text = 'Standort wird ermittelt …'; state.near.info = null;
  navigator.geolocation.getCurrentPosition(async pos => {
    const p = [pos.coords.latitude, pos.coords.longitude];
    state.near.info = {p, label: 'Mein Standort', short: 'Mein Standort'}; input.value = state.near.text = 'Mein Standort';
    const info = await reverseGeocode(p);
    if(info && state.near.info?.p === p){ state.near.info = {...info, p}; input.value = state.near.text = info.label; }
    toast('Standort übernommen');
  }, () => { input.value = state.near.text = ''; state.near.info = null; toast('Standort nicht verfügbar'); }, {timeout: 10000, enableHighAccuracy: true});
});
const isNear = () => state.route?.mode === 'near';
function drawNear(){
  const N = state.near; if(!N.info) return;
  const a1 = cssVar('--a1'), ring = cssVar('--pinring');
  const c = L.circle(N.info.p, {radius: N.km * 1000, color: a1, weight: 2, opacity: .9, fillColor: a1, fillOpacity: .06, dashArray: '6 8', interactive: false}).addTo(routeLayer);
  L.circleMarker(N.info.p, {radius: 8, color: a1, weight: 3, fillColor: ring, fillOpacity: 1}).bindTooltip(esc(N.info.short || N.text), {direction: 'top', offset: [0, -8]}).addTo(routeLayer);
  return c;
}
function tilesForCircle([la, lo], radius){
  const dLa = radius / 111320, dLo = radius / (111320 * Math.cos(la * Math.PI / 180)), out = [];
  for(let i = Math.floor((la-dLa)*2); i <= Math.floor((la+dLa)*2); i++)
    for(let j = Math.floor((lo-dLo)*2); j <= Math.floor((lo+dLo)*2); j++){ const id = `${i}_${j}`; if(state.tileSet.has(id)) out.push(id); }
  return out;
}
async function searchNear(){
  if(!state.meta){ routeStatus('Es sind noch keine Daten gebaut. Siehe Anleitung (README).', true); return; }
  const N = state.near, q = N.text.trim();
  if(!q){ routeStatus('Bitte einen Ort angeben.', true); return; }
  $('goBtn').disabled = true;
  try{
    routeStatus('Ort wird gesucht …');
    N.info = N.info || await geocode(q); N.text = N.info.label; $('nearInput').value = N.text;
    const radius = N.km * 1000, center = N.info.p;
    // Pseudo-Route: nur der Ort. So laufen Filter, Liste, Karte und Würfel unverändert weiter.
    state.route = {mode: 'near', coords: [center], dist: 0, dur: 0, legEnds: [0], legDur: [], radius, points: [center]};
    state.maxOff = radius; state.tour = []; state.tourRoute = null; state.pendingTour = null;
    closeSheet(); routeStatus('');
    poiCanvas.setItems([]); state.results = []; state.byId = new Map();
    drawRoute(false);
    map.fitBounds(L.latLng(center).toBounds(radius * 2), {...mapPadding(), animate: false});
    setPanel('half');
    $('listSub').textContent = 'Ziele werden geladen …'; setProgress(0);
    const pad = radius / 111320, padLo = radius / (111320 * Math.cos(center[0] * Math.PI / 180)), seen = new Set();
    await loadTiles(tilesForCircle(center, radius), items => {
      for(const [id, lat, lon, sid, t] of items){
        if(Math.abs(lat - center[0]) > pad || Math.abs(lon - center[1]) > padLo) continue;
        const sub = state.SUB[sid]; if(!sub) continue;
        const key = (t.name || '') + sid + lat.toFixed(3) + lon.toFixed(3); if(seen.has(key)) continue;
        const off = hav(center, [lat, lon]); if(off > radius) continue;
        seen.add(key);
        // km = Entfernung zum Ort: so sortieren und beschriften Liste, Favoriten und Detail ohne Sonderfall
        state.results.push({id, name: t.name || '', s: sub, m: sub.m, lat, lon, off, km: off, t, mins: driveMin(off / 1000),
          indoor: sub.place === 'in' ? true : sub.place === 'out' ? false : looksIndoor(t)});
      }
    });
    state.results.sort((a, b) => a.off - b.off);
    state.byId = new Map(state.results.map(r => [r.id, r]));
    $('shareBtn').disabled = true;   // Teilen-Link für den Umkreis folgt in Schritt 5
    renderTopbar(); render(true);
    const found = visible().length;
    if(found > LIST_LIMIT){ toast(`${found} Ziele gefunden, grenze die Auswahl ein`); setTimeout(() => openSheet('filterSheet'), 600); }
  }catch(err){ routeStatus(err.message, true); openSheet('routeSheet'); }
  finally{ $('goBtn').disabled = false; setProgress(null); offerRundgang(); }
}

let sugT, sugCtl;
function suggest(q){
  clearTimeout(sugT); if(!settings.suggest || q.trim().length < 3) return;   // Vorschläge sind abschaltbar: dann geht beim Tippen nichts an Photon
  sugT = setTimeout(async () => {
    sugCtl?.abort(); sugCtl = new AbortController();
    try{
      const j = await (await fetch(`https://photon.komoot.io/api/?limit=6&lang=de&bbox=-5.5,41.3,24.5,58.0&q=${enc(q)}`, {signal: sugCtl.signal})).json();
      const infos = j.features.map(featureInfo).filter(x => x.label);
      infos.forEach(x => sugMap.set(x.label, x));
      $('places').innerHTML = [...new Set(infos.map(x => x.label))].map(l => `<option value="${esc(l)}">`).join('');
    }catch(e){}
  }, 280);
}
async function reverseGeocode(p){
  try{
    const f = (await getJSON(`https://photon.komoot.io/reverse?lat=${p[0].toFixed(6)}&lon=${p[1].toFixed(6)}&lang=de&limit=1`, 'Die Adresssuche', 10000)).features?.[0];
    return f ? featureInfo(f) : null;
  }catch(e){ return null; }
}
// Liefert Koordinaten plus ausgeschriebene Bezeichnung des gefundenen Orts
async function geocode(q){
  const m = q.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if(m){ const p = [+m[1], +m[2]]; const info = await reverseGeocode(p); return info ? {...info, p} : {p, label: q.trim(), short: q.trim()}; }
  const f = (await getJSON(`https://photon.komoot.io/api/?limit=1&lang=de&q=${enc(q)}`, 'Die Ortssuche')).features?.[0];
  if(!f) throw new Error(`„${q}“ nicht gefunden. Ort genauer angeben, z. B. mit Landkreis.`);
  return featureInfo(f);
}
async function osrm(points){
  const j = await getJSON(`https://router.project-osrm.org/route/v1/driving/${points.map(p => p[1].toFixed(5)+','+p[0].toFixed(5)).join(';')}?overview=full&geometries=geojson`, 'Die Routenberechnung', 30000);
  if(!j.routes?.length) throw new Error('Keine Route zwischen den Punkten gefunden.');
  return j.routes[0];
}
function sampleRoute(coords, step){
  const out = [{p: coords[0], c: 0}]; let cum = 0, next = step;
  for(let i = 1; i < coords.length; i++){ cum += hav(coords[i-1], coords[i]); if(cum >= next){ out.push({p: coords[i], c: cum}); next = cum + step; } }
  out.push({p: coords[coords.length-1], c: cum}); return out;
}
function tilesForRoute(coords, radius){
  const set = new Set(), dLa = radius / 111320;
  for(const {p: [la, lo]} of sampleRoute(coords, 1500)){
    const dLo = radius / (111320 * Math.cos(la * Math.PI / 180));
    for(let i = Math.floor((la-dLa)*2); i <= Math.floor((la+dLa)*2); i++)
      for(let j = Math.floor((lo-dLo)*2); j <= Math.floor((lo+dLo)*2); j++){ const id = `${i}_${j}`; if(state.tileSet.has(id)) set.add(id); }
  }
  return [...set];
}
async function loadTiles(ids, onTile){
  let next = 0, done = 0; const v = enc(state.meta.built);
  const worker = async () => { while(next < ids.length){ const id = ids[next++];
    try{ const r = await fetch(`data/tiles/${id}.json?v=${v}`); if(r.ok) onTile(await r.json()); }catch(e){}
    setProgress(++done / ids.length); } };
  await Promise.all(Array.from({length: 6}, worker));
}
const looksIndoor = t => t.indoor === 'yes' || (t.building && t.building !== 'no') || /indoor|halle|schwarzlicht|blacklight|glow/i.test(t.name || '');
function routeStatus(msg, err=false){ const s = $('routeStatus'); s.textContent = msg; s.className = 'status' + (err ? ' err' : ''); }

async function search(ev){
  ev?.preventDefault();
  if(state.mode === 'near') return searchNear();
  if(!state.meta){ routeStatus('Es sind noch keine Daten gebaut. Siehe Anleitung (README).', true); return; }
  const keep = state.stops.map((s, i) => [s.trim(), state.stopInfo[i]]).filter(([s]) => s);
  state.stops = keep.map(k => k[0]); state.stopInfo = keep.map(k => k[1] || null);
  if(state.stops.length < 2){ routeStatus('Bitte mindestens Start und Ziel angeben.', true); while(state.stops.length < 2){ state.stops.push(''); state.stopInfo.push(null); } renderStops(); return; }
  renderStops();
  const radius = state.radius;
  if(isNear()) state.maxOff = radius;   // Entfernungsfilter aus dem Umkreis nicht in die Routensuche mitnehmen
  $('goBtn').disabled = true;
  try{
    routeStatus('Orte werden gesucht …');
    const infos = await Promise.all(state.stops.map((q, i) => state.stopInfo[i] || geocode(q)));
    state.stopInfo = infos; state.stops = infos.map(x => x.label);
    renderStops();
    const points = infos.map(x => x.p);
    routeStatus('Route wird berechnet …');
    const rt = await osrm(points);
    let c = 0; const legEnds = rt.legs.map(l => c += l.distance);
    const coords = rt.geometry.coordinates.map(([lo, la]) => [la, lo]);
    state.route = {coords, dist: rt.distance, dur: rt.duration, legEnds, legDur: rt.legs.map(l => l.duration), radius, points};
    closeSheet(); routeStatus('');
    poiCanvas.setItems([]); state.results = []; state.byId = new Map();
    drawRoute(true);
    map.fitBounds(L.latLngBounds(coords), {...mapPadding(), animate: false});
    setPanel('half');
    $('listSub').textContent = 'Ziele werden geladen …'; setProgress(0);

    const dense = sampleRoute(coords, 300);
    // Routenpunkte in ein Raster einsortieren: pro Ziel nur die Punkte in der Nachbarschaft prüfen
    const cellLa = radius / 111320, cellLo = radius / (111320 * Math.cos(coords[0][0] * Math.PI / 180)), grid = new Map();
    dense.forEach(d => { const k = Math.floor(d.p[0] / cellLa) + ':' + Math.floor(d.p[1] / cellLo); (grid.get(k) || grid.set(k, []).get(k)).push(d); });
    const near = (lat, lon) => { const i = Math.floor(lat / cellLa), j = Math.floor(lon / cellLo), out = [];
      for(let a = -1; a <= 1; a++) for(let b = -1; b <= 1; b++){ const g = grid.get((i + a) + ':' + (j + b)); if(g) out.push(...g); } return out; };
    let s=90, w=180, n=-90, e=-180;
    coords.forEach(([la, lo]) => { s=Math.min(s,la); n=Math.max(n,la); w=Math.min(w,lo); e=Math.max(e,lo); });
    const pad = radius / 111320, padLo = radius / (111320 * Math.cos((s+n)/2 * Math.PI/180));
    const seen = new Set();
    await loadTiles(tilesForRoute(coords, radius), items => {
      for(const [id, lat, lon, sid, t] of items){
        if(lat < s-pad || lat > n+pad || lon < w-padLo || lon > e+padLo) continue;
        const sub = state.SUB[sid]; if(!sub) continue;
        const key = (t.name || '') + sid + lat.toFixed(3) + lon.toFixed(3); if(seen.has(key)) continue;
        const cand = near(lat, lon); if(!cand.length) continue;
        let off = Infinity, km = 0;
        for(const d of cand){ const x = hav([lat, lon], d.p); if(x < off){ off = x; km = d.c; } }
        if(off > radius) continue;
        seen.add(key);
        state.results.push({id, name: t.name || '', s: sub, m: sub.m, lat, lon, off, km, t, mins: detourMin(off),
          indoor: sub.place === 'in' ? true : sub.place === 'out' ? false : looksIndoor(t)});
      }
    });
    state.results.sort((a, b) => a.km - b.km);
    state.byId = new Map(state.results.map(r => [r.id, r]));
    state.tour = (state.pendingTour || []).filter(id => state.byId.has(id)); state.pendingTour = null; state.tourRoute = null;
    $('shareBtn').disabled = false;
    await updateTour(false);
    syncHash(); render(true);
    const found = visible().length;
    if(found > LIST_LIMIT){ toast(`${found} Ziele gefunden, grenze die Auswahl ein`); setTimeout(() => openSheet('filterSheet'), 600); }
  }catch(err){ routeStatus(err.message, true); openSheet('routeSheet'); }
  finally{ $('goBtn').disabled = false; setProgress(null); offerRundgang(); }
}
$('routeForm').addEventListener('submit', search);
$('radius').addEventListener('input', e => { const grow = state.maxOff >= state.radius; state.radius = +e.target.value * 1000; if(grow) state.maxOff = state.radius; $('radiusOut').textContent = e.target.value + ' km'; });
