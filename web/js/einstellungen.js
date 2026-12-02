'use strict';
// Lodestar by Ottaris · Einstellungen
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Einstellungen =====================
function renderSettings(){
  const sw = (id, on, label) => `<button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button>`;
  const meta = state.meta ? `${state.meta.count.toLocaleString('de-DE')} Ziele, Stand ${new Date(state.meta.built).toLocaleDateString('de-DE')}` : 'Noch keine Daten gebaut';
  $('settingsBody').innerHTML = `
    ${isInstalled() ? '' : `<button type="button" class="install-card" data-open-install>${icon('install', 22, 2)}<span><b>Als App installieren</b><small>Anleitung für ${esc(installSteps().name)}</small></span>${icon('chev', 18, 2)}</button>`}
    <div class="group-label">Darstellung</div>
    <div class="seg big" id="themeSeg">${[['light', 'Hell', 'sun'], ['dark', 'Dunkel', 'moon'], ['auto', 'Automatisch', 'auto']].map(([k, l, i]) =>
      `<button type="button" data-theme-set="${k}" aria-pressed="${settings.theme === k}">${icon(i, 22, 1.8)}${l}</button>`).join('')}</div>
    <p class="note">Automatisch folgt der Einstellung deines Geräts.</p>
    <div class="group-label">Tour planen</div>
    <div class="set-group"><div class="set-row"><div class="t"><b>Aufenthaltsdauer planen</b><small>Pro Ziel eine Dauer angeben, die Ankunftszeit rechnet sie mit ein</small></div>${sw('setStay', settings.stay, 'Aufenthaltsdauer planen')}</div></div>
    <div class="group-label">Suche</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Standard-Korridor</b><small>Wie weit Ziele von der Route entfernt sein dürfen</small></div>
        <select id="setRadius" aria-label="Standard-Korridor">${[2, 5, 8, 10, 15, 20, 25].map(v => `<option value="${v}"${settings.radius === v ? ' selected' : ''}>${v} km</option>`).join('')}</select></div>
      <div class="set-row"><div class="t"><b>Nur Orte mit Namen</b><small>Blendet unbenannte Badestellen, Aussichtspunkte und Ähnliches aus</small></div>${sw('setNamed', settings.named, 'Nur Orte mit Namen')}</div>
    </div>
    <div class="group-label">Daten</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Kartendaten</b><small>OpenStreetMap, ${esc(meta)}</small></div></div>
      <div class="set-row"><div class="t"><b>Merkliste leeren</b><small>${Object.keys(state.favs).length} gemerkte Ziele auf diesem Gerät</small></div><button type="button" class="secondary-btn" style="flex:none;padding:0 14px" id="clearFavs">Leeren</button></div>
    </div>
    <div class="group-label">App</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Version</b><small>${isDev ? 'Entwicklungsstand' : esc(BUILD)}${state.update ? ', neuere Version verfügbar' : ''}</small></div>
        <button type="button" class="secondary-btn" style="flex:none;padding:0 14px" id="${state.update ? 'doUpdate' : 'checkUpdate'}">${state.update ? 'Aktualisieren' : 'Nach Updates suchen'}</button></div>
      <div class="set-row"><div class="t"><b>Was ist neu</b><small>Die letzten Änderungen an Lodestar</small></div><button type="button" class="secondary-btn" style="flex:none;padding:0 14px" id="openNews">Ansehen</button></div>
    </div>
    <div class="group-label">Datenquellen und Lizenzen</div>
    <div class="set-group">
      <div class="set-row"><div class="t"><b>Karte und Ziele</b><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende, Lizenz <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">ODbL</a>. Kartenkacheln von der OpenStreetMap Foundation</small></div></div>
      <div class="set-row"><div class="t"><b>Ortssuche</b><small><a href="https://photon.komoot.io/" target="_blank" rel="noopener">Photon</a> von Komoot, Daten aus OpenStreetMap</small></div></div>
      <div class="set-row"><div class="t"><b>Routen und Fahrzeiten</b><small><a href="https://project-osrm.org/" target="_blank" rel="noopener">OSRM</a>-Demoserver, Daten aus OpenStreetMap</small></div></div>
      <div class="set-row"><div class="t"><b>Beschreibungen</b><small><a href="https://www.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA 4.0) und <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0)</small></div></div>
      <div class="set-row"><div class="t"><b>Fotos</b><small><a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a>, Fotograf und Lizenz stehen am jeweiligen Bild</small></div></div>
      <div class="set-row"><div class="t"><b>Wetter</b><small><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)</small></div></div>
      <div class="set-row"><div class="t"><b>Technik</b><small>Karte mit Leaflet (BSD-2), Schrift Plus Jakarta Sans (SIL OFL 1.1)</small></div></div>
    </div>
    <p class="note">Beim Suchen, bei der Karte und beim Öffnen eines Ziels fragt die App diese Dienste an. Sie sehen dabei deine IP-Adresse. Lodestar selbst speichert nichts auf einem Server.</p>
    <p class="signature"><img src="img/ottaris-zeichen.svg" width="32" height="32" alt="" aria-hidden="true"><span><b>Lodestar</b> by Ottaris</span></p>`;
}
$('settingsBody').addEventListener('click', e => {
  const th = e.target.closest('[data-theme-set]');
  if(th){ settings.theme = th.dataset.themeSet; saveSettings(); applyTheme(); renderSettings(); render(); return; }
  if(e.target.id === 'checkUpdate'){ checkUpdate(true); return; }
  if(e.target.id === 'doUpdate'){ applyUpdate(); return; }
  if(e.target.id === 'openNews'){ openSheet('newsSheet'); return; }
  if(e.target.id === 'setStay'){ settings.stay = !settings.stay; saveSettings(); renderSettings(); renderTourbar(); return; }
  if(e.target.id === 'setNamed'){ settings.named = !settings.named; saveSettings(); renderSettings(); render(); return; }
  if(e.target.id === 'clearFavs' && Object.keys(state.favs).length){
    const was = state.favs; state.favs = {}; store.set('af-favs', {}); renderSettings(); render();
    toast('Merkliste geleert', {undo: () => { state.favs = was; store.set('af-favs', was); renderSettings(); render(); }}); return; }
});
$('settingsBody').addEventListener('change', e => {
  if(e.target.id === 'setRadius'){ settings.radius = +e.target.value; saveSettings(); if(!state.route){ state.radius = state.maxOff = settings.radius * 1000; } toast('Gilt ab der nächsten Routensuche'); }
});
