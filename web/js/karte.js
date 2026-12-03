'use strict';
// Lodestar by Ottaris · Karte
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Karte =====================
const map = L.map('map', {zoomControl: false, attributionControl: true, preferCanvas: true}).setView([50.5, 9.5], 6);
const pinRenderer = L.canvas({padding: .5, tolerance: 6});
if(!isNarrow()) L.control.zoom({position: 'topright'}).addTo(map);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende'}).addTo(map);
const routeLayer = L.layerGroup().addTo(map);
function mapPadding(){
  if(isNarrow()) return {paddingTopLeft: [30, 110], paddingBottomRight: [30, Math.round(innerHeight * .52) + 20]};
  return {paddingTopLeft: [40, 40], paddingBottomRight: [state.sheet ? 440 : 40, 40]};
}
function drawRoute(animate){
  routeLayer.clearLayers();
  const R = state.route; if(!R) return;
  if(R.mode === 'near'){ drawNear(); return; }
  const coords = state.tour.length && state.tourRoute ? state.tourRoute.coords : R.coords;
  const a1 = cssVar('--a1'), ring = cssVar('--pinring'), line2 = cssVar('--line2');
  if(state.tour.length) L.polyline(R.coords, {color: cssVar('--muted'), weight: 3, opacity: .6, dashArray: '6 8', interactive: false}).addTo(routeLayer);
  // Mit Tour schimmert die Linie golden, ohne Tour bläulich.
  const glow = L.polyline(coords, {color: state.tour.length ? cssVar('--sel') : a1, weight: 16, opacity: state.tour.length ? .26 : .16, interactive: false}).addTo(routeLayer);
  const line = L.polyline(coords, {color: a1, weight: 5, opacity: 1, interactive: false}).addTo(routeLayer);
  R.points.forEach((p, i) => L.circleMarker(p, {radius: i === 0 || i === R.points.length-1 ? 8 : 6, color: a1, weight: 3, fillColor: ring, fillOpacity: 1})
    .bindTooltip(esc(state.stops[i]), {direction: 'top', offset: [0, -8]}).addTo(routeLayer));
  if(!animate || reduceMotion) return;
  [glow, line].forEach(pl => {
    const path = pl.getElement(); if(!path?.getTotalLength) return;
    const len = path.getTotalLength();
    path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    path.animate([{strokeDashoffset: len}, {strokeDashoffset: 0}], {duration: 1300, easing: 'cubic-bezier(.4,0,.2,1)'})
      .onfinish = () => { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; };
  });
}
