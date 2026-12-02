'use strict';
// Lodestar by Ottaris · Als App installieren
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Als App installieren =====================
const UA = navigator.userAgent;
const PLATFORM = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios'
  : /Android/.test(UA) ? 'android' : /Windows/.test(UA) ? 'windows' : /Macintosh/.test(UA) ? 'mac' : 'other';
const BROWSER = /Edg\//.test(UA) ? 'edge' : /SamsungBrowser/.test(UA) ? 'samsung' : /FxiOS|Firefox/.test(UA) ? 'firefox' : /CriOS|Chrome/.test(UA) ? 'chrome' : /Safari/.test(UA) ? 'safari' : 'other';
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if(state.sheet === 'installSheet') renderInstall(); });
addEventListener('appinstalled', () => { installPrompt = null; toast('Lodestar ist installiert'); closeSheet(); render(); });
function installSteps(){
  const P = PLATFORM, B = BROWSER;
  if(P === 'ios'){
    if(B === 'firefox') return {name: 'iPhone und iPad', steps: ['Öffne diese Seite in Safari. Firefox kann auf dem iPhone keine Web-Apps installieren.', 'Tippe unten auf das Teilen-Symbol (Quadrat mit Pfeil nach oben).', 'Wähle „Zum Home-Bildschirm“ und tippe auf „Hinzufügen“.']};
    return {name: 'iPhone und iPad', steps: [B === 'safari' ? 'Tippe unten in der Leiste auf das Teilen-Symbol (Quadrat mit Pfeil nach oben).' : 'Tippe oben rechts neben der Adresszeile auf das Teilen-Symbol (Quadrat mit Pfeil nach oben).',
      'Scrolle nach unten und wähle „Zum Home-Bildschirm“. Fehlt der Eintrag: ganz unten „Aktionen bearbeiten“ und ihn hinzufügen.', 'Tippe oben rechts auf „Hinzufügen“. Lodestar liegt jetzt als App auf deinem Home-Bildschirm.']};
  }
  if(P === 'android'){
    if(B === 'samsung') return {name: 'Android', steps: ['Tippe unten auf das Menü (drei Striche).', 'Wähle „Seite hinzufügen zu“ und dann „Startbildschirm“.', 'Bestätige mit „Hinzufügen“.']};
    if(B === 'firefox') return {name: 'Android', steps: ['Tippe auf das Menü (drei Punkte).', 'Wähle „Installieren“ bzw. „Zum Startbildschirm hinzufügen“.', 'Bestätige mit „Hinzufügen“.']};
    return {name: 'Android', steps: ['Tippe oben rechts auf das Menü (drei Punkte).', 'Wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Bestätige mit „Installieren“. Lodestar erscheint bei deinen Apps.']};
  }
  if(P === 'windows' || P === 'mac'){
    const os = P === 'windows' ? 'Windows' : 'Mac';
    if(P === 'mac' && B === 'safari') return {name: os, steps: ['Klicke oben in der Menüleiste auf „Ablage“.', 'Wähle „Zum Dock hinzufügen“ (ab macOS Sonoma).', 'Bestätige mit „Hinzufügen“. Lodestar liegt jetzt im Dock.']};
    if(B === 'firefox') return {name: os, steps: ['Firefox kann Web-Apps nicht als eigene App installieren.', 'Öffne diese Seite in Microsoft Edge oder Google Chrome.', 'Dort erscheint rechts in der Adressleiste ein Installieren-Symbol.']};
    if(B === 'edge') return {name: os, steps: ['Klicke rechts in der Adressleiste auf das Symbol „App verfügbar“, oder öffne das Menü (drei Punkte).', 'Wähle „Apps“ und dann „Diese Website als App installieren“.', 'Bestätige mit „Installieren“. Lodestar startet ab jetzt wie ein eigenes Programm.']};
    return {name: os, steps: ['Klicke rechts in der Adressleiste auf das Installieren-Symbol (Bildschirm mit Pfeil), oder öffne das Menü (drei Punkte).', 'Wähle „Lodestar installieren“ bzw. „Streamen, speichern und teilen“ und dann „Seite als App installieren“.', `Bestätige mit „Installieren“. Lodestar findest du danach ${P === 'windows' ? 'im Startmenü' : 'im Launchpad'}.`]};
  }
  return {name: 'deinem Gerät', steps: ['Öffne das Menü deines Browsers.', 'Suche nach „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Bestätige die Installation.']};
}
function renderInstall(){
  const body = $('installBody');
  if(isInstalled()){ body.innerHTML = '<p class="empty">Lodestar läuft bereits als App. ✓</p>'; return; }
  const {name, steps} = installSteps();
  body.innerHTML = `<p class="note" style="margin-top:0">Als App startet Lodestar im Vollbild ohne Browserleisten, direkt von deinem ${PLATFORM === 'windows' || PLATFORM === 'mac' ? 'Desktop' : 'Home-Bildschirm'}.</p>
    ${installPrompt ? `<button type="button" class="primary-btn" id="installNow" style="margin:16px 0 8px">${icon('install', 20, 2)}Jetzt installieren</button><p class="note">Oder von Hand:</p>` : ''}
    <div class="group-label">So geht's auf ${esc(name)}</div>
    <ol class="steps">${steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    <p class="note">Merkliste und Einstellungen der App sind getrennt von denen im Browser.</p>`;
}
$('installBody').addEventListener('click', async e => {
  if(e.target.closest('#installNow') && installPrompt){ installPrompt.prompt(); const c = await installPrompt.userChoice; if(c.outcome !== 'accepted') toast('Installation abgebrochen'); installPrompt = null; renderInstall(); }
});
