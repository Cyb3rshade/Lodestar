'use strict';
// Lodestar by Ottaris · Zusatzfilter und Zustand
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Zusatzfilter =====================
// cats: für welche Oberkategorien ein Extra gilt (fehlt = alle). Andere Kategorien bleiben davon unberührt.
const LEISURE = ['action', 'fun', 'wellness', 'water', 'animals', 'culture'];
const EXTRAS = [
  {id:'in',     label:'Drinnen',             cats:LEISURE, test:r=>r.indoor, excl:'out'},
  {id:'out',    label:'Draußen',             cats:LEISURE, test:r=>!r.indoor, excl:'in'},
  {id:'wx',     label:'Wetterunabhängig',    cats:LEISURE, test:r=>r.indoor || r.t.covered==='yes'},
  {id:'free',   label:'Kostenlos',           cats:['action','fun','water','animals','nature','culture'], test:r=>r.t.fee==='no'},
  {id:'kids',   label:'Kinderfreundlich',    cats:['food'], test:r=>(r.t.kids_area && r.t.kids_area!=='no') || r.t.highchair==='yes' || (r.t.changing_table && r.t.changing_table!=='no')},
  {id:'terrace',label:'Außenbereich',        cats:['food'], test:r=>!!r.t.outdoor_seating && r.t.outdoor_seating!=='no'},
  {id:'veg',    label:'Vegetarisch oder vegan', cats:['food'], test:r=>['yes','only'].includes(r.t['diet:vegetarian']) || ['yes','only'].includes(r.t['diet:vegan']) || /vegetarian|vegan/.test(r.t.cuisine || '')},
  {id:'dog',    label:'Hundefreundlich',     test:r=>['yes','leashed','outside'].includes(r.t.dog)},
  {id:'wheel',  label:'Rollstuhlgerecht',    test:r=>['yes','limited'].includes(r.t.wheelchair)},
  {id:'pic',    label:'Mit Bild und Infos',  test:r=>!!(r.t.wikipedia || r.t.wikidata)},
];
const extraApplies = (x, r) => !x.cats || x.cats.includes(r.m.id);
// Extras, die zu den gewählten Kategorien passen (nichts gewählt = alle)
const relevantExtras = () => EXTRAS.filter(x => !x.cats || !state.mains.size || x.cats.some(c => state.mains.has(c)));
const LIST_LIMIT = 1000, LIST_STEP = 150;
const STAY = {tpark:300, zoo:180, wild:150, pet:60, bird:120, wpark:180, therme:180, lake:120, ski:120, golf:60, foot:90, bowl:90, escape:75,
  laser:60, tramp:90, kart:60, ropes:150, gym:120, skihall:180, paint:120, rodel:45, play:90, advplay:60, museum:90, tech:120, open:150,
  castle:60, abbey:45, treetop:90, tower:30, view:20, fall:30, heath:60, garden:60, icecream:20, beer:60, cafe:45, outlet:120, factory:45, farm:20, sauna:120};
const STAY_OPTS = [15, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480];

// ===================== Zustand =====================
const state = {
  MAIN: [], SUB: {}, meta: null, tileSet: new Set(),
  mode: 'route', near: {text: '', info: null, km: 30},   // mode: 'route' = entlang einer Strecke, 'near' = Tagesausflug rund um einen Ort
  stops: ['', ''], stopInfo: [null, null], radius: settings.radius * 1000,
  mains: new Set(), subs: new Set(), extras: new Set(), kw: '', maxOff: settings.radius * 1000,
  route: null, results: [], byId: new Map(), favs: store.get('af-favs', {}), tips: new Set(), favOnly: false,
  plan: Object.assign({dep: '09:00', stay: {}}, store.get('af-plan', {})),
  tour: [], tourRoute: null, tourBusy: false, pendingTour: null,
  activeId: null, lastSurprise: null, sheet: null, listShown: 150, lastCount: -1,
};
