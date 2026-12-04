'use strict';
// Lodestar by Ottaris · Einstellungen
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Einstellungen =====================
let sourcesOpen = false;   // „Datenquellen und Lizenzen“ ist zugeklappt, merkt sich aber den Zustand beim Neuzeichnen
function renderSettings(){
  const sw = (id, on, label) => `<button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button>`;
  const meta = state.meta ? `${state.meta.count.toLocaleString('de-DE')} Ziele, Stand ${new Date(state.meta.built).toLocaleDateString('de-DE')}` : 'Noch keine Daten gebaut';
  const favN = Object.keys(state.favs).length;
  const src = [
    ['Karte und Ziele', `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende, Lizenz <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">ODbL</a>. Kartenkacheln von der OpenStreetMap Foundation`],
    ['Ortssuche', '<a href="https://photon.komoot.io/" target="_blank" rel="noopener">Photon</a> von Komoot, Daten aus OpenStreetMap'],
    ['Routen und Fahrzeiten', '<a href="https://project-osrm.org/" target="_blank" rel="noopener">OSRM</a>-Demoserver, Daten aus OpenStreetMap'],
    ['Beschreibungen', '<a href="https://www.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA 4.0) und <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0)'],
    ['Fotos', '<a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a>, Fotograf und Lizenz stehen am jeweiligen Bild'],
    ['Wetter', '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)'],
    ['Technik', 'Karte mit Leaflet (BSD-2), Schrift Plus Jakarta Sans (SIL OFL 1.1)'],
  ];
  // Reihenfolge nach Gebrauch: Häufiges oben, Selten darunter, Unumkehrbares ganz unten (STYLEGUIDE „Wohlfühlen“)
  $('settingsBody').innerHTML = `
    ${isInstalled() ? '' : `<button type="button" class="install-card" data-open-install>${icon('install', 22, 2)}<span><b>Als App installieren</b><small>Anleitung für ${esc(installSteps().name)}</small></span>${icon('chev', 18, 2)}</button>`}
    <div class="group-label">Darstellung</div>
    <div class="seg big" id="themeSeg">${[['light', 'Hell', 'sun'], ['dark', 'Dunkel', 'moon'], ['auto', 'Automatisch', 'auto']].map(([k, l, i]) =>
      `<button type="button" data-theme-set="${k}" aria-pressed="${settings.theme === k}">${icon(i, 22, 1.8)}${l}</button>`).join('')}</div>
    <div class="group-label">Suche und Tour</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Standard-Korridor</b><small>Wie weit Ziele von der Route entfernt sein dürfen. Gilt ab der nächsten Suche</small></div>
        <select id="setRadius" aria-label="Standard-Korridor">${[2, 5, 8, 10, 15, 20, 25].map(v => `<option value="${v}"${settings.radius === v ? ' selected' : ''}>${v} km</option>`).join('')}</select></div>
      <div class="set-row"><div class="t"><b>Nur Orte mit Namen</b><small>Blendet unbenannte Badestellen, Aussichtspunkte und Ähnliches aus</small></div>${sw('setNamed', settings.named, 'Nur Orte mit Namen')}</div>
      <div class="set-row"><div class="t"><b>Aufenthaltsdauer planen</b><small>Pro Ziel eine Dauer angeben, die Ankunftszeit rechnet sie mit ein</small></div>${sw('setStay', settings.stay, 'Aufenthaltsdauer planen')}</div>
    </div>
    <div class="group-label">Über Lodestar</div>
    <div class="set-group">
      <button type="button" class="set-row set-link" id="openRundgang"><div class="t"><b>Rundgang ansehen</b><small>Die wichtigsten Stellen der App in einer halben Minute</small></div>${icon('chev', 18, 2)}</button>
      <button type="button" class="set-row set-link" id="openNews"><div class="t"><b>Was ist neu</b><small>Die letzten Änderungen an Lodestar</small></div>${icon('chev', 18, 2)}</button>
      <div class="set-row"><div class="t"><b>Version</b><small>${isDev ? 'Entwicklungsstand' : esc(BUILD)}${state.update ? ', neuere Version verfügbar' : ''}</small></div>
        <button type="button" class="${state.update ? 'primary-mini' : 'text-btn'}" id="${state.update ? 'doUpdate' : 'checkUpdate'}">${state.update ? 'Aktualisieren' : 'Nach Updates suchen'}</button></div>
      <div class="set-row"><div class="t"><b>Kartendaten</b><small>OpenStreetMap, ${esc(meta)}</small></div></div>
    </div>
    <details class="set-group sources" id="sources"${sourcesOpen ? ' open' : ''}>
      <summary class="set-row set-link"><div class="t"><b>Datenquellen und Lizenzen</b><small>Woher Karte, Fotos und Wetter kommen</small></div>${icon('down', 18, 2)}</summary>
      ${src.map(([h, t]) => `<div class="set-row"><div class="t"><b>${h}</b><small>${t}</small></div></div>`).join('')}
      <div class="set-row"><div class="t"><small>Beim Suchen, bei der Karte und beim Öffnen eines Ziels fragt die App diese Dienste an. Sie sehen dabei deine IP-Adresse. Lodestar selbst speichert nichts auf einem Server.</small></div></div>
    </details>
    <div class="group-label">Deine Daten</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Merkliste</b><small>${favN ? `${favN} gemerkte Ziele auf diesem Gerät` : 'Noch nichts gemerkt. Tippe bei einem Ziel auf den Stern'}</small></div>${favN ? '<button type="button" class="secondary-btn danger" style="flex:none;padding:0 14px" id="clearFavs">Leeren</button>' : ''}</div>
    </div>
    <p class="signature"><img src="img/ottaris-zeichen.svg" width="32" height="32" alt="" aria-hidden="true"><span><b>Lodestar</b> by Ottaris</span></p>`;
}
$('settingsBody').addEventListener('click', e => {
  const th = e.target.closest('[data-theme-set]');
  if(th){ settings.theme = th.dataset.themeSet; saveSettings(); applyTheme(); renderSettings(); render(); return; }
  if(e.target.id === 'checkUpdate'){ checkUpdate(true); return; }
  if(e.target.id === 'doUpdate'){ applyUpdate(); return; }
  if(e.target.closest('#openRundgang')){ if(!state.route){ toast('Plane zuerst eine Route, dann zeige ich dir alles'); return; } closeSheet(); setTimeout(startRundgang, 360); return; }
  if(e.target.closest('#openNews')){ openSheet('newsSheet'); return; }
  if(e.target.id === 'setStay'){ settings.stay = !settings.stay; saveSettings(); renderSettings(); renderTourbar(); return; }
  if(e.target.id === 'setNamed'){ settings.named = !settings.named; saveSettings(); renderSettings(); render(); return; }
  if(e.target.id === 'clearFavs' && Object.keys(state.favs).length){
    const was = state.favs; state.favs = {}; store.set('af-favs', {}); renderSettings(); render();
    toast('Merkliste geleert', {undo: () => { state.favs = was; store.set('af-favs', was); renderSettings(); render(); }}); return; }
});
$('settingsBody').addEventListener('toggle', e => { if(e.target.id === 'sources') sourcesOpen = e.target.open; }, true);
$('settingsBody').addEventListener('change', e => {
  if(e.target.id === 'setRadius'){ settings.radius = +e.target.value; saveSettings(); if(!state.route){ state.radius = state.maxOff = settings.radius * 1000; } }
});
