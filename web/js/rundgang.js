'use strict';
// Lodestar by Ottaris · Rundgang (Spotlight-Tour)
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Rundgang =====================
// Ein paar kurze Schritte direkt in der echten Oberfläche: Ein Fenster hebt je eine Stelle hervor. Schritte, deren
// Stelle gerade nicht zu sehen ist (z. B. die Tour-Leiste im Umkreis-Modus), werden übersprungen.
const RUNDGANG_KEY = 'af-rundgang';
const RUNDGANG_STEPS = [
  {sel: '#routeBtn', title: 'Deine Strecke', text: () => isNear() ? 'Hier steht, wo du suchst. Tippe darauf, um den Ort oder den Umkreis zu ändern.' : 'Hier siehst du Start, Ziel und Fahrzeit. Tippe darauf, um die Route zu ändern oder einen Zwischenstopp einzufügen.'},
  {sel: '#list .hit', title: 'Ziele unterwegs', text: () => isNear() ? 'Das sind Ziele in deiner Nähe, links die Entfernung, rechts die Fahrzeit. Tippe eins an, dann siehst du Fotos, Wetter und Infos.' : 'Links stehen die Kilometer ab Start, rechts der Umweg. Tippe ein Ziel an, dann siehst du Fotos, Wetter und Infos.'},
  {sel: '#list .hit .add', title: 'Zur Tour hinzufügen', text: () => 'Mit + kommt ein Ziel in deine Tour. Lodestar rechnet Umweg und Ankunft sofort neu.'},
  {sel: '#filterBtn', title: 'Filter', text: () => 'Wähle Kategorien wie Tiere, Wasser oder Action und grenze sie mit „genauer“ weiter ein.'},
  {sel: '#favToggle', title: 'Merken', text: () => 'Mit dem Stern bei einem Ziel merkst du es dir. Hier zeigst du nur Gemerkte.'},
  {sel: '#tourbar', title: 'Deine Tour', text: () => 'Hier läuft alles zusammen: Umweg, Ankunft und der Start in Google Maps.'},
  {sel: '#diceBtn', title: 'Überrasch mich', text: () => 'Keine Idee? Der Würfel zeigt dir ein zufälliges Ziel von deiner Strecke.'},
];
let rg = null;   // {steps, i, el, spot, tip, opener}
const rgTarget = s => { const el = document.querySelector(s.sel); if(!el) return null;
  el.scrollIntoView({block: 'nearest', behavior: 'instant'}); const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 ? r : null; };
function rgPlace(){
  if(!rg) return;
  const s = rg.steps[rg.i], r = rgTarget(s); if(!r){ rgGo(1); return; }
  const pad = 6, sp = rg.spot.style;
  sp.left = r.left - pad + 'px'; sp.top = r.top - pad + 'px'; sp.width = r.width + 2 * pad + 'px'; sp.height = r.height + 2 * pad + 'px';
  const tip = rg.tip, tw = Math.min(360, innerWidth - 32);
  tip.style.width = tw + 'px'; tip.style.left = Math.max(16, Math.min(r.left, innerWidth - tw - 16)) + 'px';
  const th = tip.offsetHeight, below = r.bottom + pad + 12;
  tip.style.top = (below + th <= innerHeight - 12 ? below : Math.max(12, r.top - pad - 12 - th)) + 'px';
}
function rgShow(){
  const s = rg.steps[rg.i], last = rg.i === rg.steps.length - 1;
  rg.tip.innerHTML = `<p class="rg-count">${rg.i + 1} von ${rg.steps.length}</p><h3 id="rgTitle">${esc(s.title)}</h3><p>${esc(s.text())}</p>
    <div class="rg-actions">${last ? '<span></span>' : '<button type="button" class="text-btn" data-rg="stop">Überspringen</button>'}<button type="button" class="primary-mini" data-rg="next">${last ? 'Fertig' : 'Weiter'}</button></div>`;
  rgPlace(); rg.tip.focus({preventScroll: true});
}
// Nächsten sichtbaren Schritt in Richtung dir suchen, am Ende beenden
function rgGo(dir){
  let i = rg.i + dir; while(rg.steps[i] && !rgTarget(rg.steps[i])) i += dir;
  if(!rg.steps[i]){ rgEnd(true); return; }
  rg.i = i; rgShow();
}
function startRundgang(){
  if(rg) return;
  if(!state.route){ toast('Plane zuerst eine Route, dann zeige ich dir alles'); return; }
  if(state.sheet) closeSheet();
  if(isNarrow()) setPanel('half');
  hideBar();
  const el = document.createElement('div'); el.className = 'rg'; el.innerHTML = '<div class="rg-spot"></div><div class="rg-tip" role="dialog" aria-modal="true" aria-labelledby="rgTitle" tabindex="-1"></div>';
  document.body.append(el);
  rg = {steps: RUNDGANG_STEPS, i: -1, el, spot: el.firstChild, tip: el.lastChild, opener: document.activeElement};
  store.set(RUNDGANG_KEY, 1);
  setTimeout(() => { if(rg) rgGo(1); }, 420);   // das Panel braucht einen Moment, bis es die Höhe hat
}
function rgEnd(done){
  if(!rg) return;
  const o = rg.opener; rg.el.remove(); rg = null;
  if(o?.isConnected && o !== document.body) o.focus({preventScroll: true});
  if(done) toast('Fertig. Du findest den Rundgang jederzeit in den Einstellungen.');
}
// Einmaliges, leises Angebot nach der ersten erfolgreichen Suche
function offerRundgang(){
  if(store.get(RUNDGANG_KEY, 0) || !state.route || !state.results.length || !$('updateBar').hidden || state.sheet) return;
  store.set(RUNDGANG_KEY, 1);
  showBar('Kurzer Rundgang durch Lodestar? Dauert eine halbe Minute.', 'Los geht’s', startRundgang, 15000);
}
document.addEventListener('click', e => {
  if(!rg) return;
  const b = e.target.closest('[data-rg]');
  if(b) b.dataset.rg === 'next' ? rgGo(1) : rgEnd(false);
  e.stopPropagation();
}, true);
document.addEventListener('keydown', e => {
  if(!rg) return;
  if(e.key === 'Escape'){ e.stopPropagation(); rgEnd(false); return; }
  if(e.key === 'ArrowRight'){ rgGo(1); return; }
  if(e.key === 'ArrowLeft' && rg.i > 0){ rgGo(-1); return; }
  if(e.key === 'Tab'){   // Tab bleibt in der Karte
    const f = [...rg.tip.querySelectorAll('button')], at = f.indexOf(document.activeElement);
    e.preventDefault(); f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
}, true);
addEventListener('resize', () => { if(rg && rg.i >= 0) rgPlace(); });
