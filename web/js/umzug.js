'use strict';
// Lodestar by Ottaris · Umzug von der alten Adresse (Sidequest)
// Klassisches Skript ohne Build-Werkzeug: Reihenfolge und gemeinsamer Gültigkeitsbereich siehe docs/aufbau.md.
// ===================== Umzug von der alten Adresse =====================
// Die App hieß früher „Sidequest“ und lag unter cyb3rshade.github.io/sidequest. Die alte Seite leitet hierher weiter und hängt Merkliste,
// Einstellungen, Plan und letzte Route als #umzug=<base64url(JSON)> an die Adresse (der Teil hinter dem # geht nie an einen Server).
// Hing an der alten Adresse ein Teilen-Link, folgt er nach einem &: #umzug=<Daten>&s=Hannover|Köln&…
// Wie jede fremde Eingabe: nur bekannte Schlüssel, streng geprüft, nichts Vorhandenes überschreiben, sofort aus Adresse und Verlauf nehmen.
let movedKeys = 0;
(function importMove(){
  const m = /^#umzug=([A-Za-z0-9_-]{1,200000})(?:&(.*))?$/.exec(location.hash); if(!m) return;
  history.replaceState(null, '', location.pathname + location.search + (m[2] ? '#' + m[2] : ''));   // ein alter Teilen-Link (#s=…) bleibt als Rest stehen
  let data;
  try{
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    data = JSON.parse(new TextDecoder().decode(bytes));
  }catch(e){ return; }
  if(!data || data.v !== 1 || !data.d || typeof data.d !== 'object' || Array.isArray(data.d)) return;
  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  const idOk = id => typeof id === 'string' && /^[A-Za-z0-9_.-]{1,40}$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id);
  const clean = {
    'af-settings': v => {
      if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
      const o = {};
      if(['auto', 'light', 'dark'].includes(v.theme)) o.theme = v.theme;
      if(typeof v.stay === 'boolean') o.stay = v.stay;
      if(typeof v.named === 'boolean') o.named = v.named;
      if(num(v.radius, 2, 25)) o.radius = v.radius;
      return Object.keys(o).length ? o : null;
    },
    'af-favs': v => {
      if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
      const o = {}; let n = 0;
      for(const id of Object.keys(v)){
        const f = v[id]; if(n >= 500) break;
        if(!idOk(id) || !f || typeof f !== 'object' || f.id !== id || typeof f.name !== 'string' || f.name.length > 200) continue;
        if(!num(f.lat, -90, 90) || !num(f.lon, -180, 180) || typeof f.sid !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(f.sid)) continue;
        o[id] = {id, name: f.name, lat: f.lat, lon: f.lon, sid: f.sid, web: typeof f.web === 'string' && f.web.length <= 300 && /^https?:\/\//i.test(f.web) ? f.web : '', added: num(f.added, 0, 4e12) ? f.added : Date.now()};
        n++;
      }
      return n ? o : null;
    },
    'af-plan': v => {
      if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
      const o = {dep: typeof v.dep === 'string' && /^\d\d:\d\d$/.test(v.dep) ? v.dep : '09:00', stay: {}};
      if(v.stay && typeof v.stay === 'object') for(const id of Object.keys(v.stay).slice(0, 500)) if(idOk(id) && num(v.stay[id], 0, 1440)) o.stay[id] = v.stay[id];
      return o;
    },
    'af-last': v => (v && typeof v === 'object' && num(v.t, 0, 4e12) && typeof v.h === 'string' && v.h.length <= 4000) ? {t: v.t, h: v.h} : null,
  };
  for(const k of Object.keys(clean)){
    if(!Object.prototype.hasOwnProperty.call(data.d, k) || store.get(k, null) !== null) continue;   // Vorhandenes bleibt
    const v = clean[k](data.d[k]); if(v){ store.set(k, v); movedKeys++; }
  }
})();
