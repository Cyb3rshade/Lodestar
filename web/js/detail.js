'use strict';
// Lodestar by Ottaris · Detail
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Detail =====================
const CUISINE = {italian:'Italienisch', pizza:'Pizza', german:'Deutsch', regional:'Regional', bavarian:'Bayerisch', austrian:'Österreichisch', swiss:'Schweizerisch',
  dutch:'Niederländisch', danish:'Dänisch', polish:'Polnisch', czech:'Tschechisch', belgian:'Belgisch', greek:'Griechisch', mediterranean:'Mediterran', balkan:'Balkan',
  croatian:'Kroatisch', asian:'Asiatisch', chinese:'Chinesisch', thai:'Thailändisch', vietnamese:'Vietnamesisch', japanese:'Japanisch', sushi:'Sushi', korean:'Koreanisch',
  ramen:'Ramen', indian:'Indisch', pakistani:'Pakistanisch', nepalese:'Nepalesisch', sri_lankan:'Sri-lankisch', turkish:'Türkisch', kebab:'Kebab', lebanese:'Libanesisch',
  arab:'Arabisch', persian:'Persisch', syrian:'Syrisch', oriental:'Orientalisch', burger:'Burger', american:'Amerikanisch', steak_house:'Steakhaus', barbecue:'Barbecue',
  grill:'Grill', fish:'Fisch', seafood:'Meeresfrüchte', spanish:'Spanisch', tapas:'Tapas', mexican:'Mexikanisch', 'tex-mex':'Tex-Mex', latin_american:'Lateinamerikanisch',
  argentinian:'Argentinisch', peruvian:'Peruanisch', french:'Französisch', vegetarian:'Vegetarisch', vegan:'Vegan', international:'International', coffee_shop:'Café',
  cake:'Kuchen', ice_cream:'Eis', breakfast:'Frühstück', local:'Regional', fine_dining:'Gehobene Küche'};
const cuisineText = c => (c || '').split(';').map(x => x.trim()).filter(Boolean).map(x => CUISINE[x] || x.replace(/_/g, ' ').replace(/^./, m => m.toUpperCase())).join(', ');
const WMO = c => c === 0 ? ['sunny','Sonnig'] : c <= 2 ? ['sunny','Heiter'] : c === 3 ? ['cloud','Bewölkt'] : c <= 48 ? ['fog','Nebel'] : c <= 67 ? ['rain','Regen']
  : c <= 77 ? ['snow','Schnee'] : c <= 82 ? ['rain','Schauer'] : c <= 86 ? ['snow','Schneeschauer'] : ['storm','Gewitter'];
const infoCache = new Map();
function wikiInfo(t){
  const key = t.wikidata || t.wikipedia; if(!key) return Promise.resolve(null);
  if(infoCache.has(key)) return infoCache.get(key);
  const p = (async () => {
    let lang = 'de', title = null, img = null, file = null, category = null;
    if(t.wikipedia){ const i = t.wikipedia.indexOf(':'); if(i > 0 && i < 4){ lang = t.wikipedia.slice(0, i); title = t.wikipedia.slice(i+1); } else title = t.wikipedia; }
    if(t.wikidata && /^Q\d+$/.test(t.wikidata)){
      try{
        const e = (await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${t.wikidata}&props=sitelinks|claims&sitefilter=dewiki|enwiki&format=json&origin=*`, 'Wikidata')).entities?.[t.wikidata];
        const de = e?.sitelinks?.dewiki, en = e?.sitelinks?.enwiki;
        if(de){ title = de.title; lang = 'de'; } else if(!title && en){ title = en.title; lang = 'en'; }
        file = e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value || null;
        category = e?.claims?.P373?.[0]?.mainsnak?.datavalue?.value || null;
      }catch(e){}
    }
    let extract = null, url = null;
    if(title){ try{ const s = await getJSON(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${enc(title.replace(/ /g, '_'))}`, 'Wikipedia');
      extract = s.extract || null; url = s.content_urls?.desktop?.page || null; if(!img && s.thumbnail?.source) img = s.thumbnail.source.replace(/\/\d+px-/, '/760px-'); }catch(e){} }
    return {img, extract, url, file, category};
  })();
  infoCache.set(key, p); return p;
}
// Bilder, in dieser Reihenfolge der Verlässlichkeit (alle ohne API-Schlüssel, alle von Wikimedia):
//   1. was OSM-Mitwirkende am Objekt hinterlegt haben (Tag wikimedia_commons oder image mit Commons-Adresse)
//   2. Hauptbild aus Wikidata (P18), 3. Bildersammlung (Commons-Kategorie, P373 oder OSM), 4. geotaggte Fotos im Umkreis,
//   5. Vorschaubild des Wikipedia-Artikels. Die Abfragen laufen gleichzeitig, das Foto erscheint nicht erst nach drei Wartezeiten.
const galleryCache = new Map();
const COMMONS = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&iiextmetadatafilter=Artist|LicenseShortName&';
const SKIP_FILE = /map|karte|plan|logo|wappen|coat.of.arms|diagram|grundriss|schild|sign\b|flag|fahne|icon|svg$|\.tif|\.pdf/i;
const stripHtml = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return (d.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80); };
function galleryRadius(r){
  if(['see', 'heath', 'tpark', 'zoo', 'wild', 'open', 'garden'].includes(r.s.id)) return 600;
  return r.id[0] === 'n' ? 150 : 350;   // Punkte eng, Flächen weiter
}
// Dateiname bzw. Kategorie aus den OSM-Tags. Alles kommt von außen: nur kurze Namen ohne Steuerzeichen, Adressen nur von Commons.
function osmCommons(t){
  const ok = v => typeof v === 'string' && v.length > 0 && v.length <= 200 && !/[\u0000-\u001f|]/.test(v);
  const out = {file: null, category: null}, wc = t.wikimedia_commons || '';
  if(/^(File|Datei):/i.test(wc) && ok(wc.replace(/^[^:]+:/, ''))) out.file = wc.replace(/^[^:]+:/, '').replace(/_/g, ' ');
  else if(/^(Category|Kategorie):/i.test(wc) && ok(wc.replace(/^[^:]+:/, ''))) out.category = wc.replace(/^[^:]+:/, '').replace(/_/g, ' ');
  const im = t.image || '';
  if(!out.file){
    let m = /^https?:\/\/commons\.wikimedia\.org\/wiki\/(?:File|Datei):([^?#]+)/i.exec(im) || /^https?:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/i.exec(im);
    if(m){ try{ const f = decodeURIComponent(m[1]).replace(/_/g, ' '); if(ok(f)) out.file = f; }catch(e){} }
  }
  return out;
}
const galleryFile = pg => { const ii = pg.imageinfo?.[0]; if(!ii?.thumburl || SKIP_FILE.test(pg.title)) return null;
  return {key: pg.title, src: ii.thumburl, page: ii.descriptionurl, artist: stripHtml(ii.extmetadata?.Artist?.value), license: ii.extmetadata?.LicenseShortName?.value || ''}; };
async function commonsAsk(q){
  try{ const pages = (await getJSON(COMMONS + q, 'Wikimedia Commons', 12000)).query?.pages;
    return Object.values(pages || {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map(galleryFile).filter(Boolean); }catch(e){ return []; }
}
const byFile = f => f ? commonsAsk(`titles=${enc('File:' + f)}`) : Promise.resolve([]);
const byCategory = c => c ? commonsAsk(`generator=categorymembers&gcmtitle=${enc('Category:' + c)}&gcmtype=file&gcmlimit=12`) : Promise.resolve([]);
function gallery(r, infoP){
  if(galleryCache.has(r.id)) return galleryCache.get(r.id);
  const p = (async () => {
    const osm = osmCommons(r.t || {});
    const infoParts = infoP.then(info => Promise.all([byFile(info?.file), byCategory(info?.category && info.category !== osm.category ? info.category : null)]).then(([f, c]) => ({f, c, img: info?.img, url: info?.url})));
    const [own, ownCat, wd, geo] = await Promise.all([
      byFile(osm.file), byCategory(osm.category), infoParts,
      commonsAsk(`generator=geosearch&ggscoord=${r.lat.toFixed(5)}|${r.lon.toFixed(5)}&ggsradius=${galleryRadius(r)}&ggsnamespace=6&ggslimit=12`)]);
    const files = new Map();
    [...own, ...wd.f, ...ownCat, ...wd.c, ...geo].forEach(f => { if(!files.has(f.key)) files.set(f.key, f); });
    if(!files.size && wd.img) files.set('wiki', {key: 'wiki', src: wd.img, page: wd.url, artist: '', license: ''});
    return [...files.values()].slice(0, 10);
  })();
  galleryCache.set(r.id, p); return p;
}
function renderGallery(imgs, r){
  const hero = $('dHero'); if(!hero) return;
  hero.classList.remove('loading');
  if(!imgs.length){ renderPlaceholder(r); return; }
  hero.classList.remove('ph');
  hero.innerHTML = `<div class="gal" id="gal">${imgs.map((im, i) => `<figure><img src="${esc(im.src)}" alt="" loading="${i ? 'lazy' : 'eager'}" decoding="async"></figure>`).join('')}</div>
    ${imgs.length > 1 ? `<div class="gal-dots" aria-hidden="true">${imgs.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div>
      <button type="button" class="gal-nav prev" aria-label="Vorheriges Bild">${icon('back', 18, 2.4)}</button><button type="button" class="gal-nav next" aria-label="Nächstes Bild">${icon('chev', 18, 2.4)}</button>` : ''}
    <a class="credit" id="galCredit" target="_blank" rel="noopener noreferrer"></a>`;
  const gal = $('gal'), credit = $('galCredit');
  // Ein Bild, das nicht lädt (gelöscht, zu groß, kein Netz), fliegt raus; ohne Rest erscheint der Platzhalter.
  gal.querySelectorAll('img').forEach((img, i) => {
    img.addEventListener('load', () => img.classList.add('loaded'), {once: true});
    img.addEventListener('error', () => { if(!$('gal') || $('gal') !== gal) return; renderGallery(imgs.filter((_, k) => k !== i), r); }, {once: true});
  });
  const show = i => { const im = imgs[i]; if(!im) return; credit.href = im.page || '#'; credit.textContent = im.artist || im.license ? `Foto: ${[im.artist, im.license].filter(Boolean).join(', ')}` : 'Foto: Wikimedia Commons';
    hero.querySelectorAll('.gal-dots span').forEach((d, k) => d.classList.toggle('on', k === i)); };
  show(0);
  gal.addEventListener('scroll', () => show(Math.round(gal.scrollLeft / gal.clientWidth)), {passive: true});
  hero.querySelectorAll('.gal-nav').forEach(b => b.addEventListener('click', () => gal.scrollBy({left: (b.classList.contains('next') ? 1 : -1) * gal.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth'})));
}
// Kein Foto: statt einer grauen Fläche ein ruhiges Titelbild in der Kategoriefarbe mit einem nächsten Schritt (Styleguide: kein leerer Bildschirm ohne Aktion).
function renderPlaceholder(r){
  const hero = $('dHero'); if(!hero) return;
  hero.classList.add('ph');
  const q = enc([r.name, (r.t || {})['addr:city']].filter(Boolean).join(' ') || `${r.lat},${r.lon}`);
  hero.innerHTML = `<span class="ph-icon" aria-hidden="true">${icon(catIcon(r.m), 72, 1.1)}</span>
    <span class="ph-text">Noch kein Foto hinterlegt</span>
    <a class="ph-link" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener noreferrer">Fotos auf Google Maps ansehen</a>`;
}
async function weather(lat, lon){
  const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`, 'Wetter', 10000);
  return j.daily.time.map((d, i) => ({code: j.daily.weather_code[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_probability_max[i]}));
}
const findEntry = id => state.byId.get(id) || favEntries().find(f => f.id === id);
function detailActions(r){
  const inTour = state.tour.includes(r.id), fav = !!state.favs[r.id], noTour = r.offRoute || isNear();
  const nav = `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}&travelmode=driving`;
  // Eine Hauptaktion: auf der Route „Zur Tour“, sonst („Nicht auf der Route“, Umkreis) „Hierhin navigieren“. Der Rest ist leise.
  return `${noTour ? `<a class="main" href="${nav}" target="_blank" rel="noopener">${icon('nav', 18, 2.3)}Hierhin navigieren</a>`
      : `<button type="button" class="main" data-tour="${esc(r.id)}" aria-pressed="${inTour}">${icon(inTour ? 'check' : 'plus', 18, 2.3)}${inTour ? 'In deiner Tour' : 'Zur Tour'}</button>`}
    <button type="button" class="icon-btn" data-fav="${esc(r.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Nicht mehr merken' : 'Merken'}">${icon('star')}</button>
    ${noTour ? '' : `<a class="icon-btn" href="${nav}" target="_blank" rel="noopener" aria-label="Nur hierhin navigieren">${icon('nav')}</a>`}`;
}
let detailSeq = 0;
async function openDetail(id){
  const r = findEntry(id); if(!r) return;
  const seq = ++detailSeq; state.activeId = id;
  highlightPin(id);
  document.querySelectorAll('.hit.active').forEach(h => h.classList.remove('active'));
  document.querySelector(`[data-open="${CSS.escape(id)}"]`)?.closest('.hit')?.classList.add('active');
  const t = r.t || {}, web = t.website || t['contact:website'];
  const isFood = r.s.id.startsWith('r_') || ['cafe', 'beer'].includes(r.s.id);
  const menu = t['website:menu'] || t['menu:url'], phone = t.phone || t['contact:phone'];
  const menuSearch = `https://www.google.com/search?q=${enc([r.name, t['addr:city'], 'Speisekarte'].filter(Boolean).join(' '))}`;
  const gQuery = [r.name, t['addr:city']].filter(Boolean).join(', ') || `${r.lat},${r.lon}`;
  const row = (href, ic, text, ext = true) => `<a class="link-item" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${icon(ic, 20)}<span>${text}</span>${icon('chev', 18)}</a>`;
  const linkRows = [
    r.name && row(`https://www.google.com/maps/search/?api=1&query=${enc(r.name + ' ' + (t['addr:city'] || ''))}`, 'star', 'Bewertungen auf Google'),
    r.name && isFood && row(esc(menu || menuSearch), menu ? 'menu' : 'search', menu ? 'Speisekarte' : 'Speisekarte suchen'),
    r.name && phone && row(`tel:${esc(phone.split(';')[0].replace(/[^+\d]/g, ''))}`, 'phone', 'Anrufen', false),
  ].filter(Boolean);
  const foodRow = linkRows.length ? `<div class="linklist">${linkRows.join('')}</div>` : '';
  const kidsBits = [t.kids_area && t.kids_area !== 'no' && 'Spielecke', t.highchair === 'yes' && 'Hochstuhl', t.changing_table && t.changing_table !== 'no' && 'Wickeltisch'].filter(Boolean);
  const facts = [
    t.cuisine && ['utensils', esc(cuisineText(t.cuisine))],
    kidsBits.length && ['paw', 'Für Kinder: ' + kidsBits.join(', ')],
    t.outdoor_seating && t.outdoor_seating !== 'no' && ['sunny', 'Mit Außenbereich'],
    t.opening_hours && ['clock', esc(t.opening_hours)],
    t.fee && ['euro', t.fee === 'no' ? 'Eintritt frei' : t.fee === 'yes' ? 'Eintritt kostenpflichtig' : esc(t.fee)],
    t.wheelchair && ['wheelchair', {yes: 'Rollstuhlgerecht', limited: 'Eingeschränkt rollstuhlgerecht', no: 'Nicht rollstuhlgerecht'}[t.wheelchair] || esc(t.wheelchair)],
    t.dog && ['dog', {yes: 'Hunde erlaubt', leashed: 'Hunde an der Leine', no: 'Keine Hunde', outside: 'Hunde nur draußen'}[t.dog] || esc(t.dog)],
    web && ['web', `<a href="${esc(web)}" target="_blank" rel="noopener">${esc(web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`],
  ].filter(Boolean);
  $('detailBody').innerHTML = `
    <div class="hero loading" id="dHero" style="--catc:var(--c-${r.m.id})"><span class="ph-icon" aria-hidden="true">${icon(catIcon(r.m), 72, 1.1)}</span></div>
    <div class="d-body">
      <div><span class="d-cat" style="--catc:var(--c-${r.m.id})">${esc(r.s.label)}</span>
        <h2 id="detailTitle">${esc(r.name || r.s.label)}</h2>
        <p class="d-meta">${isNear() ? (r.km != null ? `${fmtKm(r.km)} km Luftlinie, ca. ${fmtMin(r.mins)} Fahrt` : 'Nicht im aktuellen Umkreis') : r.km != null ? `Bei km ${fmtKm(r.km)}, ca. ${r.mins} min Umweg` : 'Nicht auf der aktuellen Route'}${r.indoor ? ', drinnen' : ''}</p></div>
      <div class="d-actions" id="dActions">${detailActions(r)}</div>
      <div class="d-desc" id="dDesc"${t.wikipedia || t.wikidata ? '' : ' hidden'}><div class="shimmer" style="height:60px"></div></div>
      <div><div class="group-label" style="margin-top:0">Wetter vor Ort</div><div class="wx" id="dWx">${'<div class="shimmer" style="height:84px"></div>'.repeat(3)}</div></div>
      ${facts.length ? `<dl class="facts">${facts.map(([i, v]) => `<dt>${icon(i)}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      ${foodRow}
    </div>`;
  openSheet('detailSheet'); $('detailSheet').scrollTop = 0;
  if(r.lat != null){ const ll = L.latLng(r.lat, r.lon); if(!map.getBounds().pad(-.15).contains(ll)) map.panTo(ll, {animate: !reduceMotion}); }
  weather(r.lat, r.lon).then(days => { if(seq !== detailSeq) return;
    $('dWx').innerHTML = days.map((d, i) => { const [ic, txt] = WMO(d.code);
      return `<div>${icon(ic, 24, 1.6)}<b>${Math.round(d.max)}° / ${Math.round(d.min)}°</b>${['Heute', 'Morgen', 'Übermorgen'][i]}<span>${txt}, ${d.rain ?? 0} % Regen</span></div>`; }).join('');
  }).catch(() => { if(seq === detailSeq) $('dWx').innerHTML = '<p class="note">Wetter gerade nicht verfügbar.</p>'; });
  const infoP = wikiInfo(t);
  gallery(r, infoP).then(imgs => { if(seq === detailSeq) renderGallery(imgs, r); });   // läuft gleichzeitig mit Wikipedia, nicht danach
  const info = await infoP; if(seq !== detailSeq) return;
  const desc = $('dDesc');
  if(info?.extract) desc.innerHTML = `<p>${esc(info.extract)}</p>${info.url ? `<p style="margin-top:8px"><a class="text-btn" style="padding:0;min-height:0" href="${esc(info.url)}" target="_blank" rel="noopener">Weiterlesen auf Wikipedia</a></p>` : ''}`;
  else desc.hidden = true;
}
