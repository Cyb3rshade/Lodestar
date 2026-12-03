'use strict';
// Lodestar by Ottaris · Anzeige: Liste, Pins, Tour-Leiste, Panel
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Anzeige: Liste, Pins, Tour-Leiste =====================
function renderQuickCats(){
  $('quickCats').innerHTML = state.MAIN.map(m => `<button type="button" class="chip" data-quick="${m.id}" aria-pressed="${state.mains.has(m.id)}"><span class="dotc" style="background:var(--c-${m.id})"></span>${esc(m.label)}</button>`).join('');
}
$('quickCats').addEventListener('click', e => { const b = e.target.closest('[data-quick]'); if(b){ toggle(state.mains, b.dataset.quick); render(); } });

// Alle Ziele werden in EINEM Canvas gezeichnet. Klick und Hover laufen über eine Suche nach dem nächsten Punkt.
const PoiLayer = L.Layer.extend({
  onAdd(m){
    this._c = L.DomUtil.create('canvas', 'poi-canvas'); this._c.style.position = 'absolute'; this._c.style.pointerEvents = 'none';
    m.getPane('overlayPane').appendChild(this._c);
    this._items = this._items || []; this._pts = [];
    m.on('moveend resize viewreset', this._reset, this);
    m.on('zoomstart', this._hide, this); m.on('zoomend', this._reset, this);
    m.on('click', this._click, this); if(canHover) m.on('mousemove', this._hover, this);
    this._tip = L.tooltip({direction: 'top', offset: [0, -10]});
    this._reset();
  },
  onRemove(m){ this._c.remove(); m.off('moveend resize viewreset', this._reset, this).off('zoomstart', this._hide, this).off('zoomend', this._reset, this).off('click', this._click, this).off('mousemove', this._hover, this); },
  setItems(items){ this._items = items; this.redraw(); },
  _hide(){ this._c.style.visibility = 'hidden'; },
  _reset(){
    const m = this._map, size = m.getSize(), dpr = window.devicePixelRatio || 1, c = this._c;
    c.width = size.x * dpr; c.height = size.y * dpr; c.style.width = size.x + 'px'; c.style.height = size.y + 'px';
    L.DomUtil.setPosition(c, m.containerPointToLayerPoint([0, 0])); c.style.visibility = ''; this.redraw();
  },
  redraw(){
    if(!this._map) return;
    const m = this._map, c = this._c, ctx = c.getContext('2d'), dpr = window.devicePixelRatio || 1, size = m.getSize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size.x, size.y);
    const z = m.getZoom(), base = z <= 7 ? 4 : z <= 9 ? 5.5 : 7, ring = cssVar('--pinring'), a2 = cssVar('--a2'), pts = [];
    const tourSet = new Set(state.tour), surf = cssVar('--surf'), text = cssVar('--text'), a1 = cssVar('--a1');
    const cluster = z < 13, cell = 62, groups = new Map(), special = [];
    for(const r of this._items){
      const p = m.latLngToContainerPoint([r.lat, r.lon]);
      if(p.x < -40 || p.y < -40 || p.x > size.x + 40 || p.y > size.y + 40) continue;
      if(tourSet.has(r.id) || r.id === state.activeId || !cluster){ special.push([p, r]); continue; }
      const k = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell);
      (groups.get(k) || groups.set(k, []).get(k)).push([p, r]);
    }
    const pin = (p, r) => {
      const inTour = tourSet.has(r.id), active = r.id === state.activeId, rad = active ? 11 : inTour ? base + 2.5 : base;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fillStyle = cssVar('--c-' + r.m.id) || '#777'; ctx.fill();
      ctx.lineWidth = inTour ? 4 : z <= 7 ? 1.5 : 2.5; ctx.strokeStyle = inTour ? a2 : ring; ctx.stroke();
      if(active){ ctx.beginPath(); ctx.arc(p.x, p.y, rad + 5, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = a1; ctx.stroke(); }
      pts.push([p.x, p.y, rad, r]);
    };
    // Benachbarte Bündel, die sich überlappen würden, zusammenlegen
    const radOf = n => n === 1 ? base + 3 : Math.min(27, 10 + Math.log2(n) * 3.2);
    let cl = [...groups.values()].map(g => ({g, x: g.reduce((s, [p]) => s + p.x, 0) / g.length, y: g.reduce((s, [p]) => s + p.y, 0) / g.length}));
    cl.sort((a, b) => b.g.length - a.g.length);
    for(let i = 0; i < cl.length; i++){ const A = cl[i]; if(!A) continue;
      for(let j = i + 1; j < cl.length; j++){ const B = cl[j]; if(!B) continue;
        const lim = radOf(A.g.length) + radOf(B.g.length) + 2;
        if((A.x - B.x) ** 2 + (A.y - B.y) ** 2 < lim * lim){
          const n = A.g.length + B.g.length; A.x = (A.x * A.g.length + B.x * B.g.length) / n; A.y = (A.y * A.g.length + B.y * B.g.length) / n; A.g = A.g.concat(B.g); cl[j] = null; j = i; } } }
    cl = cl.filter(Boolean);
    // kleine Bündel zuerst, große obendrauf
    for(const {g, x: cx, y: cy} of cl.sort((a, b) => a.g.length - b.g.length)){
      if(g.length === 1){ pin(g[0][0], g[0][1]); continue; }
      // Bündel: Größe wächst mit der Anzahl, Ring zeigt die Kategorien anteilig in ihren Farben
      const x = cx, y = cy, n = g.length, rad = radOf(n), counts = {};
      g.forEach(([, r]) => counts[r.m.id] = (counts[r.m.id] || 0) + 1);
      ctx.beginPath(); ctx.arc(x, y, rad + 2, 0, Math.PI * 2); ctx.fillStyle = ring; ctx.fill();
      let ang = -Math.PI / 2;
      for(const [cat, c] of Object.entries(counts).sort((a, b) => b[1] - a[1])){
        const sweep = c / n * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x, y, rad - 2.5, ang, ang + sweep); ctx.lineWidth = 5; ctx.strokeStyle = cssVar('--c-' + cat) || '#777'; ctx.stroke(); ang += sweep;
      }
      ctx.beginPath(); ctx.arc(x, y, rad - 5, 0, Math.PI * 2); ctx.fillStyle = surf; ctx.fill();
      ctx.fillStyle = text; ctx.font = `700 ${Math.round(Math.min(15, 9 + rad / 4))}px "Plus Jakarta Sans", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n > 999 ? (n / 1000).toLocaleString('de-DE', {maximumFractionDigits: 1}) + 'k' : String(n), x, y + .5);
      pts.push([x, y, rad, {cluster: true, members: g.map(([, r]) => r), n}]);
    }
    special.sort((a, b) => (tourSet.has(a[1].id) - tourSet.has(b[1].id)) || ((a[1].id === state.activeId) - (b[1].id === state.activeId))).forEach(([p, r]) => pin(p, r));
    this._pts = pts;
  },
  _nearest(cp){
    let best = null, bd = Infinity;
    for(const [x, y, rad, r] of this._pts){ const d = (x - cp.x) ** 2 + (y - cp.y) ** 2, lim = (rad + 8) ** 2; if(d <= lim && d < bd){ bd = d; best = r; } }
    return best;
  },
  _click(e){
    const r = this._nearest(e.containerPoint); if(!r) return;
    if(!r.cluster){ openDetail(r.id); return; }
    // Bündel antippen: hineinzoomen, bis es sich auflöst
    const b = L.latLngBounds(r.members.map(x => [x.lat, x.lon]));
    if(b.getNorthEast().equals(b.getSouthWest())) this._map.setView(b.getCenter(), Math.min(18, this._map.getZoom() + 3));
    else this._map.fitBounds(b, {padding: [70, 70], maxZoom: Math.min(18, this._map.getZoom() + 4)});
  },
  _hover(e){
    const r = this._nearest(e.containerPoint), el = this._map.getContainer();
    el.style.cursor = r ? 'pointer' : '';
    if(r){ const ll = r.cluster ? this._map.containerPointToLatLng(e.containerPoint) : [r.lat, r.lon];
      this._tip.setLatLng(ll).setContent(r.cluster ? `${r.n} Ziele, zum Vergrößern tippen` : esc(r.name || r.s.label)); if(!this._map.hasLayer(this._tip)) this._tip.addTo(this._map); }
    else if(this._map.hasLayer(this._tip)) this._map.removeLayer(this._tip);
  },
});
const poiCanvas = new PoiLayer().addTo(map);
function renderMarkers(items){
  const show = new Map(items.map(r => [r.id, r]));
  state.tour.forEach(id => { const r = state.byId.get(id); if(r) show.set(id, r); });
  poiCanvas.setItems([...show.values()]);
}
const highlightPin = () => poiCanvas.redraw();
function hitHtml(r){
  const inTour = state.tour.includes(r.id);
  const meta = isNear() ? `${esc(r.s.label)} · ${r.offRoute ? 'nicht in diesem Umkreis' : '<span class="mins">ca. ' + fmtMin(r.mins) + ' Fahrt</span>'}`
    : r.offRoute ? `${esc(r.s.label)} · nicht auf dieser Route` : `${esc(r.s.label)} · <span class="mins">+${r.mins} min</span>`;
  return `<li class="hit${inTour ? ' in-tour' : ''}${state.activeId === r.id ? ' active' : ''}"><span class="km">${r.km != null ? `<b>${fmtKm(r.km)}</b><i>km</i>` : ''}</span>
    <div class="hit-main"><button type="button" class="hit-open" data-open="${esc(r.id)}">${tileHtml(r.m)}
      <span class="hit-text"><strong>${esc(r.name || r.s.label)}${state.tips.has(r.id) ? ' <small style="display:inline;color:var(--a2)">Tipp</small>' : ''}</strong><small>${meta}</small></span></button>
    ${r.offRoute || isNear() ? '' : `<button type="button" class="add" data-tour="${esc(r.id)}" aria-pressed="${inTour}" aria-label="${inTour ? 'Aus der Tour entfernen' : 'Zur Tour hinzufügen'}">${icon(inTour ? 'check' : 'plus', 18, 2.3)}</button>`}</div></li>`;
}
function favEntries(){
  return Object.values(state.favs).map(f => state.byId.get(f.id) || {...f, s: state.SUB[f.sid] || {label: ''}, m: state.SUB[f.sid]?.m || {id: 'culture'}, km: null, t: {website: f.web}, offRoute: true});
}
function renderList(items){
  const R = state.route;
  if(!R) return `<div class="empty"><h3>Lodestar findet Ausflugsziele entlang deiner Route.</h3><p>Gib Start und Ziel ein, dann siehst du Freizeitparks, Spaßbäder, Zoos, Burgen und mehr, die unterwegs nur einen kleinen Umweg entfernt sind.</p><button type="button" class="primary-btn" data-open-route>Route planen</button>${isInstalled() ? '' : `<button type="button" class="text-btn" data-open-install style="margin-top:6px;padding-left:0">${icon('install', 16, 2)} Lodestar als App installieren</button>`}</div>`;
  if(state.favOnly){
    const favs = favEntries().sort((a, b) => (a.km ?? 1e12) - (b.km ?? 1e12));
    const tips = [...state.tips].map(id => state.byId.get(id)).filter(r => r && !state.favs[r.id]);
    if(!favs.length && !tips.length) return '<p class="empty">Noch nichts gemerkt. Öffne ein Ziel und tippe auf den Stern.</p>';
    return (tips.length ? `<div class="section-label">Tipps aus dem geteilten Link</div><ol class="road">${tips.map(hitHtml).join('')}</ol>` : '')
      + (favs.length ? `<div class="section-label">Gemerkt</div><ol class="road">${favs.map(hitHtml).join('')}</ol>` : '');
  }
  if(!items.length) return `<p class="empty">Nichts passt zu deinen Filtern. Lockere die Filter oder ${isNear() ? 'such mit größerem Radius' : 'plane die Route mit größerem Abstand'}.</p>`;
  const out = []; let leg = 0;
  const many = items.length > LIST_LIMIT ? `<div class="many"><p style="margin:0"><b>${items.length} Ziele</b> sind eine Menge. Grenze die Auswahl ein, dann wird es übersichtlicher.</p><button type="button" class="filter-btn" data-open-filter>${icon('filter', 18, 2.2)}Filter öffnen</button></div>` : '';
  for(const r of items.slice(0, state.listShown)){
    while(leg < R.legEnds.length-1 && r.km > R.legEnds[leg]){ out.push(`<li class="stopmark"><span class="km"><b>${fmtKm(R.legEnds[leg])}</b><i>km</i></span><b>${esc(state.stops[leg+1])}</b></li>`); leg++; }
    out.push(hitHtml(r));
  }
  const more = items.length > state.listShown ? `<li class="more" id="listMore"><button type="button" class="secondary-btn" data-more>Weitere ${Math.min(LIST_STEP, items.length - state.listShown)} anzeigen</button></li>` : '';
  return `${many}<ol class="road">${out.join('')}${more}</ol>`;
}
// Beim Scrollen automatisch nachladen
const moreObserver = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) showMore(); }, {rootMargin: '1200px'}) : null;
function showMore(){
  const items = state.lastItems || visible(), from = state.listShown; state.listShown += LIST_STEP;
  const road = $('list').querySelector('.road'), more = $('listMore'); if(!road || !more){ $('list').innerHTML = renderList(items); observeMore(); return; }
  const R = state.route, out = []; let leg = R.legEnds.findIndex(e => e >= (items[from - 1]?.km ?? 0)); if(leg < 0) leg = R.legEnds.length - 1;
  for(const r of items.slice(from, state.listShown)){
    while(leg < R.legEnds.length-1 && r.km > R.legEnds[leg]){ out.push(`<li class="stopmark"><span class="km">${fmtKm(R.legEnds[leg])}</span><b>${esc(state.stops[leg+1])}</b></li>`); leg++; }
    out.push(hitHtml(r));
  }
  more.insertAdjacentHTML('beforebegin', out.join(''));
  if(state.listShown >= items.length) more.remove(); else more.querySelector('button').textContent = `Weitere ${Math.min(LIST_STEP, items.length - state.listShown)} anzeigen`;
  observeMore();
}
function observeMore(){ moreObserver?.disconnect(); const m = $('listMore'); if(m && moreObserver) moreObserver.observe(m); }
function arrival(){
  const T = state.tourRoute; if(!T) return null;
  const [hh, mm] = (state.plan.dep || '09:00').split(':').map(Number);
  const d = new Date(); d.setHours(hh, mm, 0, 0);
  const stay = settings.stay ? tourItems().reduce((a, r) => a + stayOf(r) * 60, 0) : 0;
  return new Date(d.getTime() + (T.dur + stay) * 1000);
}
function renderTourbar(){
  const bar = $('tourbar');
  if(!state.route || isNear()){ bar.hidden = true; return; }   // Tagesausflug-Tour folgt in Schritt 4
  bar.hidden = false;
  const n = state.tour.length, T = state.tourRoute, extra = T ? Math.max(0, T.dur - state.route.dur) : 0, arr = arrival();
  bar.classList.toggle('empty', !n);
  // Ohne Ziele nur eine leise Zeile (die Route lässt sich weiter öffnen), mit Zielen die Tour als Karte.
  bar.innerHTML = n ? `<div class="t"><strong>Tour mit ${n} Ziel${n > 1 ? 'en' : ''}</strong>
    <small>+${fmtDur(extra)} Umweg${arr ? ', Ankunft ca. ' + fmtTime(arr) : ''}</small></div>
    <button type="button" data-open-tour>Tour ansehen</button>`
    : `<span class="t">Tippe bei einem Ziel auf +, dann entsteht deine Tour.</span><button type="button" data-open-tour>Route öffnen</button>`;
}
function render(animate=false){
  const items = visible();
  if(!animate && state.lastCount !== items.length) state.listShown = LIST_STEP;
  state.lastCount = items.length; state.lastItems = items;
  renderMarkers(items);
  renderQuickCats();
  const R = state.route;
  $('listTitle').textContent = state.favOnly ? 'Gemerkt' : R ? `${items.length} Ziel${items.length === 1 ? '' : 'e'}` : 'Ziele';
  $('listSub').textContent = isNear() ? `im Umkreis von ${fmtKm(R.radius)} km` : R ? `auf ${fmtKm(R.dist)} km Strecke` : 'Plane zuerst eine Route';
  const rc = refineCount(); $('filterBadge').hidden = !rc; $('filterBadge').textContent = rc;
  const fc = Object.keys(state.favs).length; $('favCount').textContent = fc || '';
  $('favToggle').setAttribute('aria-pressed', state.favOnly);
  $('list').innerHTML = renderList(items); observeMore();
  renderTourbar(); renderTopbar();
  if(state.sheet === 'tourSheet') renderTour();
}
function renderTopbar(){
  const R = state.route;
  if(isNear() && state.near.info){
    $('routeTitle').textContent = state.near.info.short || state.near.text;
    $('routeSub').textContent = `${state.near.km} km · ca. ${fmtMin(driveMin(state.near.km))} Fahrt`; return;
  }
  if(!R){ $('routeTitle').textContent = 'Route planen'; $('routeSub').textContent = 'Lodestar findet Ausflugsziele unterwegs'; return; }
  const short = i => state.stopInfo[i]?.short || state.stops[i].split(',')[0];
  $('routeTitle').innerHTML = `${esc(short(0))}<span class="sep">/</span>${esc(short(state.stops.length-1))}`;
  const via = state.stops.length - 2;
  $('routeSub').textContent = `${fmtKm(R.dist)} km · ca. ${fmtMin(Math.round(R.dur / 60))} Fahrt${via > 0 ? ` · ${via} Stopp${via > 1 ? 's' : ''}` : ''}`;
}
$('favToggle').addEventListener('click', () => { state.favOnly = !state.favOnly; render(); });

// ===================== Panel am Handy: ziehbares Sheet =====================
let panelState = 'peek';
const panelHeights = () => ({peek: 250, half: Math.round(innerHeight * .52), full: innerHeight - 96});
function setPanel(st){
  panelState = st;
  if(!isNarrow()){ $('panel').style.removeProperty('--panel-h'); return; }
  const h = panelHeights()[st];
  $('panel').style.setProperty('--panel-h', h + 'px');
  document.documentElement.style.setProperty('--panel-visible', Math.min(h, innerHeight * .52) + 'px');
}
(() => {
  const drag = $('panelDrag'), panel = $('panel'); let y0 = null, base = 0, moved = false;
  drag.addEventListener('pointerdown', e => { if(!isNarrow() || e.target.closest('.panel-tools')) return; y0 = e.clientY; moved = false;
    base = panel.offsetHeight; panel.classList.add('dragging'); drag.setPointerCapture(e.pointerId); });
  drag.addEventListener('pointermove', e => { if(y0 == null) return; const dy = e.clientY - y0; if(Math.abs(dy) > 4) moved = true;
    panel.style.setProperty('--panel-h', Math.max(160, Math.min(innerHeight - 96, base - dy)) + 'px'); });
  const end = e => { if(y0 == null) return; panel.classList.remove('dragging'); y0 = null;
    if(!moved){ if(e.target.closest('#grip')) setPanel(panelState === 'peek' ? 'half' : panelState === 'half' ? 'full' : 'peek'); else setPanel(panelState); return; }
    const h = panel.offsetHeight, opts = panelHeights();
    setPanel(Object.entries(opts).sort((a, b) => Math.abs(a[1] - h) - Math.abs(b[1] - h))[0][0]); };
  drag.addEventListener('pointerup', end); drag.addEventListener('pointercancel', end);
})();
addEventListener('resize', () => { setPanel(panelState); map.invalidateSize(); });
