'use strict';
// Lodestar by Ottaris · Filter
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Filter =====================
function passBase(r){
  if(state.mains.size && !state.mains.has(r.m.id)) return false;
  if(settings.named && !r.name) return false;
  if(r.off > state.maxOff) return false;
  if(state.kw && !r.name.toLowerCase().includes(state.kw)) return false;
  const picked = r.m.subs.filter(s => state.subs.has(s.id));
  return !picked.length || picked.includes(r.s);
}
const passExtras = r => EXTRAS.every(x => !state.extras.has(x.id) || !extraApplies(x, r) || x.test(r));
const named = r => !settings.named || r.name;
const visible = () => state.results.filter(r => passBase(r) && passExtras(r));
const refineCount = () => state.subs.size + state.extras.size + (state.kw ? 1 : 0) + (state.route && state.maxOff < state.route.radius ? 1 : 0);
const toggle = (set, id) => set.has(id) ? set.delete(id) : set.add(id);
const subsOpen = new Set(), subsClosed = new Set();   // „genauer“-Gruppen (Oberkategorie-IDs): zu, solange nichts darin gewählt ist, sonst offen, außer von Hand zugeklappt

function renderFilter(){
  const cnt = m => state.results.filter(r => r.m === m && named(r)).length;
  const R = state.route;
  let h = `<div class="searchbox"><span class="si" aria-hidden="true">${icon('search', 18, 2)}</span><input type="search" id="kw" value="${esc(state.kw)}" placeholder="Name suchen, z. B. Piraten, Burg" aria-label="Nach Namen suchen"></div>`;
  h += `<div class="group-label">Was möchtest du erleben?</div><div class="cat-grid">${state.MAIN.map(m => `
    <button type="button" class="cat-tile" data-main="${m.id}" aria-pressed="${state.mains.has(m.id)}">${tileHtml(m, 36, 20)}
      <span class="t"><b>${esc(m.label)}</b><small>${R ? cnt(m) + ' Ziele' : '&nbsp;'}</small></span><span class="chk">${icon('check', 13, 3)}</span></button>`).join('')}</div>
    <p class="note">${state.mains.size ? '' : 'Nichts gewählt heißt: alle Kategorien.'}</p>`;
  for(const m of state.MAIN.filter(m => state.mains.has(m.id))){
    let subs = m.subs.map(s => ({s, n: state.results.filter(r => r.s === s && named(r)).length}));
    if(R) subs = subs.filter(x => x.n > 0 || state.subs.has(x.s.id)).sort((a, b) => b.n - a.n);
    if(!subs.length) continue;
    const picked = m.subs.filter(s => state.subs.has(s.id)).length, open = subsOpen.has(m.id) || (picked > 0 && !subsClosed.has(m.id));
    h += `<div class="grp"><button type="button" class="grp-head" data-grp="${m.id}" aria-expanded="${open}"><span class="dotc" style="background:var(--c-${m.id})"></span><b>${esc(m.label)} genauer</b><small>${picked ? picked + ' gewählt' : 'alle'}</small><span class="chv">${icon('down', 18, 2)}</span></button>
      <div class="chips"${open ? '' : ' hidden'}>${subs.map(({s, n}) =>
      `<button type="button" class="chip" data-sub="${s.id}" aria-pressed="${state.subs.has(s.id)}">${esc(s.label)}${R ? ` <span class="n">${n}</span>` : ''}</button>`).join('')}</div></div>`;
  }
  const base = state.results.filter(passBase);
  const scope = x => { if(!x.cats) return ''; const names = state.MAIN.filter(m => x.cats.includes(m.id) && (!state.mains.size || state.mains.has(m.id))).map(m => m.label);
    return x.cats.length < 4 && names.length ? ` <span class="n">(${esc(names.join(', '))})</span>` : ''; };
  const exCount = x => base.filter(r => extraApplies(x, r) && x.test(r)).length;
  // Nach der Suche nur Extras zeigen, für die es Treffer gibt (aktive bleiben sichtbar)
  const exList = relevantExtras().filter(x => !R || state.extras.has(x.id) || exCount(x) > 0);
  if(exList.length) h += `<div class="group-label">Extras</div><div class="chips">${exList.map(x =>
    `<button type="button" class="chip" data-extra="${x.id}" aria-pressed="${state.extras.has(x.id)}">${x.label}${scope(x)}${R ? ` <span class="n">${exCount(x)}</span>` : ''}</button>`).join('')}</div>`;
  const max = R ? R.radius : state.radius;
  const opts = (isNear() ? [5000, 10000, 25000, 50000] : [2000, 5000, 10000]).filter(v => v < max).concat([max]);
  h += `<div class="group-label">Höchstens so weit ${isNear() ? 'vom Ort' : 'von der Route'}</div><div class="seg">${opts.map(v =>
    `<button type="button" data-dist="${v}" aria-pressed="${Math.min(state.maxOff, max) === v}">${v === max ? `Alle (${fmtKm(v)} km)` : fmtKm(v) + ' km'}</button>`).join('')}</div>`;
  $('filterBody').innerHTML = h;
  $('applyFilters').textContent = R ? `${visible().length} Ziele anzeigen` : 'Übernehmen';
}
$('filterBody').addEventListener('click', e => {
  const m = e.target.closest('[data-main]'), s = e.target.closest('[data-sub]'), x = e.target.closest('[data-extra]'), d = e.target.closest('[data-dist]'), g = e.target.closest('[data-grp]');
  if(g){ const id = g.dataset.grp; if(g.getAttribute('aria-expanded') === 'true'){ subsOpen.delete(id); subsClosed.add(id); } else { subsOpen.add(id); subsClosed.delete(id); } renderFilter(); return; }
  if(m){ toggle(state.mains, m.dataset.main); if(!state.mains.has(m.dataset.main)) state.MAIN.find(k => k.id === m.dataset.main).subs.forEach(su => state.subs.delete(su.id)); }
  else if(s) toggle(state.subs, s.dataset.sub);
  else if(x){ const ex = EXTRAS.find(k => k.id === x.dataset.extra); toggle(state.extras, ex.id); if(state.extras.has(ex.id) && ex.excl) state.extras.delete(ex.excl); }
  else if(d) state.maxOff = +d.dataset.dist;
  else return;
  const rel = new Set(relevantExtras().map(x => x.id)); [...state.extras].forEach(id => { if(!rel.has(id)) state.extras.delete(id); });
  render(); renderFilter();
});
$('filterBody').addEventListener('input', e => { if(e.target.id === 'kw'){ state.kw = e.target.value.trim().toLowerCase(); render(); $('applyFilters').textContent = state.route ? `${visible().length} Ziele anzeigen` : 'Übernehmen'; } });
$('resetFilters').addEventListener('click', () => { state.subs.clear(); state.extras.clear(); state.kw = ''; state.maxOff = state.route?.radius || state.radius;
  state.mains = new Set(state.MAIN.filter(m => m.on).map(m => m.id)); render(); renderFilter(); });
