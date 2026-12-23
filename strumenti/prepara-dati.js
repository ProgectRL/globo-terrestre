// Rigenera data/paesi.json, data/idrografia.json e i nomi di città, fiumi, laghi, mari, regioni e vette
// in data/etichette.json dai file GeoJSON di Natural Earth a scala 1:10 milioni (le capitali restano come sono).
//
// Uso:   node strumenti/prepara-dati.js <cartella con i file ne_10m_*.geojson>
// Serve mapshaper: `npm i -g mapshaper`, oppure la variabile MAPSHAPER con il percorso di bin/mapshaper.
// File richiesti (https://github.com/nvkelso/natural-earth-vector/tree/master/geojson):
//   ne_10m_admin_0_countries, ne_10m_rivers_lake_centerlines, ne_10m_rivers_europe,
//   ne_10m_lakes, ne_10m_lakes_europe, ne_10m_populated_places_simple,
//   ne_10m_geography_marine_polys, ne_10m_geography_regions_polys, ne_10m_geography_regions_points,
//   ne_10m_geography_regions_elevation_points
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');

const NE = path.resolve(process.argv[2] || '.');
const DATA = path.join(__dirname, '..', 'data');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'globo-'));
const carica = f => JSON.parse(fs.readFileSync(path.join(NE, f), 'utf8')).features;
const salva = (f, feats) => { const p = path.join(TMP, f); fs.writeFileSync(p, JSON.stringify({ type: 'FeatureCollection', features: feats })); return p };
const feat = (geometry, properties) => ({ type: 'Feature', geometry, properties });
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
function mapshaper(args) {
  if (process.env.MAPSHAPER) execFileSync(process.execPath, [process.env.MAPSHAPER, ...args], { stdio: 'inherit' });
  else execFileSync('mapshaper', args.map(a => /[\s"]/.test(a) ? JSON.stringify(a) : a), { stdio: 'inherit', shell: true });
}

// ---------- geometria piana minima (sufficiente per confronti locali) ----------
const linee = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
const anelli = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [];
const dist = (a, b) => { const k = Math.cos((a[1] + b[1]) / 2 * Math.PI / 180); return Math.hypot((a[0] - b[0]) * k, a[1] - b[1]) };
const lung = l => { let s = 0; for (let i = 1; i < l.length; i++) s += dist(l[i - 1], l[i]); return s };
function bbox(g) { const b = [180, 90, -180, -90]; const w = c => { if (typeof c[0] === 'number') { b[0] = Math.min(b[0], c[0]); b[1] = Math.min(b[1], c[1]); b[2] = Math.max(b[2], c[0]); b[3] = Math.max(b[3], c[1]) } else c.forEach(w) }; w(g.coordinates); return b }
const dentroBox = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
function dentroAnello(p, r) { let ok = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) ok = !ok } return ok }
function baricentro(r) { let a = 0, x = 0, y = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; x += (r[j][0] + r[i][0]) * f; y += (r[j][1] + r[i][1]) * f } return a ? [x / (3 * a), y / (3 * a)] : r[0] }
// punto a metà lunghezza della parte più lunga di una linea
function meta(g) {
  const l = linee(g).sort((a, b) => lung(b) - lung(a))[0]; if (!l) return null;
  let s = lung(l) / 2;
  for (let i = 1; i < l.length; i++) { const d = dist(l[i - 1], l[i]); if (d >= s) { const t = d ? s / d : 0; return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t] } s -= d }
  return l[0];
}

// ---------- nomi ----------
// fiumi del file mondiale: Natural Earth non ha il nome italiano, uso gli esonimi correnti
const FIUMI_IT = {
  'Nile': 'Nilo', 'Victoria Nile': 'Nilo Vittoria', 'Albert Nile': 'Nilo Alberto', 'El Bahr el Abyad': 'Nilo Bianco', 'White Nile': 'Nilo Bianco',
  'El Bahr el Azraq': 'Nilo Azzurro', 'Abay': 'Nilo Azzurro', 'Blue Nile': 'Nilo Azzurro', 'Rosetta Branch': 'Ramo di Rosetta', 'Damietta Branch': 'Ramo di Damietta',
  'Danube': 'Danubio', 'Donau': 'Danubio', 'Duna': 'Danubio', 'Dunav': 'Danubio', 'Dunărea': 'Danubio',
  'Yangtze': 'Fiume Azzurro', 'Chang Jiang': 'Fiume Azzurro', 'Huang': 'Fiume Giallo', 'Huang He': 'Fiume Giallo',
  'Amazonas': 'Rio delle Amazzoni', 'Amazon': 'Rio delle Amazzoni', 'Negro': 'Rio Negro', 'Grande': 'Rio Grande', 'Rio Grande': 'Rio Grande',
  'Ganges': 'Gange', 'Ganga': 'Gange', 'Indus': 'Indo', 'Euphrates': 'Eufrate', 'Firat': 'Eufrate', 'Al Furat': 'Eufrate',
  'Tigris': 'Tigri', 'Dicle': 'Tigri', 'Dijlah': 'Tigri', 'Shatt al Arab': 'Shatt al-Arab', 'Jordan': 'Giordano',
  'St. Lawrence': 'San Lorenzo', 'Saint Lawrence': 'San Lorenzo', 'Zambezi': 'Zambesi', 'Red': 'Fiume Rosso',
  'Rhine': 'Reno', 'Rhein': 'Reno', 'Rijn': 'Reno', 'Rhin': 'Reno', 'Rhône': 'Rodano', 'Rhone': 'Rodano', 'Loire': 'Loira', 'Seine': 'Senna',
  'Thames': 'Tamigi', 'Elbe': 'Elba', 'Vistula': 'Vistola', 'Wisła': 'Vistola', 'Dnieper': 'Dnepr', 'Dnipro': 'Dnepr',
  'Dniester': 'Dnestr', 'Dnister': 'Dnestr', 'Tagus': 'Tago', 'Tajo': 'Tago', 'Tejo': 'Tago', 'Douro': 'Duero',
  'Tiber': 'Tevere', 'Yenisey': 'Enisej', 'Heilong Jiang': 'Amur', 'Lancang': 'Mekong', 'Ayeyarwady': 'Irrawaddy',
  'Ertis': 'Irtyš', 'Ertix': 'Irtyš', 'Irtysh': 'Irtyš', 'Syr Darya': 'Syr Darya', 'Amu Darya': 'Amu Darya',
};
// città italiane: Natural Earth usa la forma inglese, il nome locale è quello italiano
const CITTA_IT = { 'Naples': 'Napoli', 'Milan': 'Milano', 'Genoa': 'Genova', 'Venice': 'Venezia', 'Florence': 'Firenze', 'Turin': 'Torino', 'Padua': 'Padova', 'Syracuse': 'Siracusa', 'Leghorn': 'Livorno', 'Mantua': 'Mantova' };
// per Natural Earth sono ancora capitali; quelle attuali sono in data/etichette.json, corrette a mano (vedi README)
const EX_CAPITALI = new Set(['Dar es Salaam', 'Bujumbura', 'Malabo']);
const LAGHI_IT = { 'Grande Orsi': 'Grande Lago degli Orsi', 'Grande Schiavi': 'Grande Lago degli Schiavi', 'Trasimeno': 'Lago Trasimeno', 'Costanza': 'Lago di Costanza' };
const PAROLA_LAGO = /^(lago|laghi|lac|lake|loch|lough|mar |bacino|invaso)|\b(lake|lac|nuur|hu|köl|kul|göl|gölü|ozero|järvi|jarvi|sjön|vatn|see|meer)$/i;
function nomeLago(p) {
  const n = p.name, it = p.name_it;
  if (n && /^Lago d/.test(n)) return n; // laghi italiani: «Lago di Como», non «Lago Como»
  if (!it) return n || null;
  if (LAGHI_IT[it]) return LAGHI_IT[it];
  if (it === n || PAROLA_LAGO.test(it)) return it;
  return 'Lago ' + it;
}

// ---------- Stati ----------
const paesi = carica('ne_10m_admin_0_countries.geojson').map(f => {
  const p = f.properties;
  return feat(f.geometry, { n: p.NAME_IT || p.NAME, en: p.NAME, iso: p.ISO_A3_EH !== '-99' ? p.ISO_A3_EH : p.ADM0_A3, sov: p.SOVEREIGNT, ty: p.TYPE, cont: p.CONTINENT, sub: p.SUBREGION, pop: p.POP_EST, popy: p.POP_YEAR, mc: p.MAPCOLOR7, lr: p.LABELRANK, ml: p.MIN_LABEL, lx: p.LABEL_X, ly: p.LABEL_Y, fc: p.FCLASS_ISO, a3: p.ADM0_A3 });
});
mapshaper(['-i', salva('paesi.geojson', paesi), '-simplify', 'weighted', '30%', 'keep-shapes', '-o', path.join(DATA, 'paesi.json'), 'format=topojson', 'quantization=100000']);

// ---------- fiumi ----------
const fm = carica('ne_10m_rivers_lake_centerlines.geojson').filter(f => f.geometry && f.properties.featurecla === 'River');
const fe = carica('ne_10m_rivers_europe.geojson').filter(f => f.geometry && /River/.test(f.properties.featurecla));
// scarta i tratti europei che ricalcano un fiume già presente nel file mondiale con lo stesso nome
const perNome = {}; fm.forEach(f => (perNome[f.properties.name] = perNome[f.properties.name] || []).push(...linee(f.geometry).flat()));
const doppio = f => {
  const ref = perNome[f.properties.name]; if (!ref) return false;
  const pts = linee(f.geometry).flat(), passo = Math.max(1, Math.floor(pts.length / 12));
  const d = []; for (let i = 0; i < pts.length; i += passo) d.push(Math.min(...ref.map(q => dist(pts[i], q))));
  d.sort((a, b) => a - b); return d[Math.floor(d.length / 2)] < 0.05;
};
const feOk = fe.filter(f => !doppio(f));
console.log(`fiumi: ${fm.length} mondiali, ${feOk.length} europei (${fe.length - feOk.length} doppioni scartati)`);
const fiumi = [...fm, ...feOk].map(f => feat(f.geometry, { z: r1(f.properties.min_zoom) }));

// ---------- laghi ----------
const lm = carica('ne_10m_lakes.geojson').filter(f => f.geometry);
const le = carica('ne_10m_lakes_europe.geojson').filter(f => f.geometry);
const lmA = lm.map(f => ({ b: bbox(f.geometry), r: anelli(f.geometry), n: f.properties.name }));
const leOk = le.filter(f => {
  const b = bbox(f.geometry), c = baricentro(anelli(f.geometry)[0]);
  return !lmA.some(q => (dentroBox(c, q.b) && q.r.some(r => dentroAnello(c, r))) || (q.n && q.n === f.properties.name && b[0] < q.b[2] && b[2] > q.b[0] && b[1] < q.b[3] && b[3] > q.b[1]));
});
console.log(`laghi: ${lm.length} mondiali, ${leOk.length} europei (${le.length - leOk.length} doppioni scartati)`);
const laghiTutti = [...lm, ...leOk];
const laghi = laghiTutti.map(f => feat(f.geometry, { z: r1(f.properties.min_zoom) }));
mapshaper(['-i', salva('fiumi.geojson', fiumi), salva('laghi.geojson', laghi), 'combine-files', '-simplify', 'weighted', '35%', 'keep-shapes', '-o', path.join(DATA, 'idrografia.json'), 'format=topojson', 'quantization=100000', 'target=*']);

// ---------- nomi di città, fiumi e laghi ----------
const et = JSON.parse(fs.readFileSync(path.join(DATA, 'etichette.json'), 'utf8'));

const vicinoCapitale = (lon, lat) => et.capitali.some(c => Math.abs(c.lon - lon) < 0.15 && Math.abs(c.lat - lat) < 0.15);
et.citta = carica('ne_10m_populated_places_simple.geojson')
  .filter(f => (!/Admin-0 capital|Station/i.test(f.properties.featurecla) || EX_CAPITALI.has(f.properties.name)) && f.properties.min_zoom <= 7)
  .map(f => { const p = f.properties, [lon, lat] = f.geometry.coordinates; return { n: ((p.adm0_a3 === 'ITA' && CITTA_IT[p.name]) || p.name).replace(/\s+/g, ' '), z: r1(p.min_zoom), pop: p.pop_max, lon: r2(lon), lat: r2(lat) } })
  .filter(c => !vicinoCapitale(c.lon, c.lat))
  .sort((a, b) => a.z - b.z || b.pop - a.pop)
  .map(({ pop, ...c }) => c);

const gruppi = new Map();
const aggiungi = (chiave, n, z, g) => { if (!n) return; const k = chiave + '|' + n; const x = gruppi.get(k) || { n, z, g: [] }; x.z = Math.min(x.z, z); x.g.push(g); gruppi.set(k, x) };
fm.forEach(f => { const p = f.properties; aggiungi('m' + p.rivernum, FIUMI_IT[p.name] || p.name, p.min_label, f.geometry) });
feOk.forEach(f => { const p = f.properties; aggiungi('e' + p.rivernum, FIUMI_IT[p.name_it] || FIUMI_IT[p.name] || p.name_it || p.name, p.min_label, f.geometry) });
et.fiumi = [...gruppi.values()].map(x => {
  const g = x.g.sort((a, b) => linee(b).reduce((s, l) => s + lung(l), 0) - linee(a).reduce((s, l) => s + lung(l), 0))[0];
  const p = meta(g); return p && { n: x.n, z: r1(x.z), lon: r2(p[0]), lat: r2(p[1]) };
}).filter(Boolean).sort((a, b) => a.z - b.z);

const conNome = laghiTutti.map(f => feat(f.geometry, { n: nomeLago(f.properties), z: r1(f.properties.min_label) })).filter(f => f.properties.n);
const ptsFile = path.join(TMP, 'laghi-punti.json');
mapshaper(['-i', salva('laghi-nomi.geojson', conNome), '-points', 'inner', '-o', ptsFile, 'format=geojson']);
const visti = [];
et.laghi = JSON.parse(fs.readFileSync(ptsFile, 'utf8')).features.filter(f => f.geometry)
  .map(f => ({ n: f.properties.n, z: f.properties.z, lon: r2(f.geometry.coordinates[0]), lat: r2(f.geometry.coordinates[1]) }))
  .sort((a, b) => a.z - b.z)
  .filter(l => { if (visti.some(v => v.n === l.n && Math.abs(v.lon - l.lon) < 1 && Math.abs(v.lat - l.lat) < 1)) return false; visti.push(l); return true });

// ---------- nomi fisici: mari, regioni, vette ----------
// Le voci già presenti conservano la loro posizione; si aggiunge z, il livello di zoom da cui il nome compare
// (min_label o min_zoom di Natural Earth). Le voci nuove prendono un punto interno all'area.
const chiave = x => x.t + '|' + x.n;
function puntiInterni(nome, feats) {
  const f = path.join(TMP, nome + '-punti.json');
  mapshaper(['-i', salva(nome + '.geojson', feats), '-points', 'inner', '-o', f, 'format=geojson']);
  return JSON.parse(fs.readFileSync(f, 'utf8')).features.filter(f => f.geometry);
}
function unisci(vecchie, nuove) {
  const per = new Map(vecchie.map(x => [chiave(x), x]));
  return nuove.map(x => { const v = per.get(chiave(x)); return v ? { ...v, z: x.z } : x });
}

const mariNE = carica('ne_10m_geography_marine_polys.geojson').filter(f => f.geometry && (f.properties.name_it || f.properties.name))
  .map(f => { const p = f.properties; return feat(f.geometry, { n: (p.name_it || p.name).replace(/\s+/g, ' '), t: p.featurecla, s: p.scalerank, z: r1(p.min_label) }) });
et.mari = unisci(et.mari, puntiInterni('mari', mariNE).map(f => { const p = f.properties; return { n: p.n, t: p.t, s: p.s, z: p.z, lon: r2(f.geometry.coordinates[0]), lat: r2(f.geometry.coordinates[1]) } }))
  .sort((a, b) => a.z - b.z);

const regNE = carica('ne_10m_geography_regions_polys.geojson').filter(f => f.geometry && f.properties.FEATURECLA !== 'Dragons-be-here')
  .map(f => { const p = f.properties; return feat(f.geometry, { n: (p.NAME_IT || p.NAME).replace(/\s+/g, ' '), t: p.FEATURECLA, s: p.SCALERANK, z: r1(p.MIN_LABEL) }) });
const regioni = unisci(et.regioni, puntiInterni('regioni', regNE).map(f => { const p = f.properties; return { n: p.n, t: p.t, s: p.s, z: p.z, lon: r2(f.geometry.coordinates[0]), lat: r2(f.geometry.coordinates[1]) } }));
// isole, capi, cascate e poli che esistono solo come punti; si scarta chi ripete un nome vicino
const TIPO_PUNTO = { 'island': 'Island', 'island group': 'Island group', 'cape': 'Pen/cape', 'waterfall': 'Waterfall', 'pole': 'Pole', 'plain': 'Plain' };
carica('ne_10m_geography_regions_points.geojson').forEach(f => {
  const p = f.properties, [lon, lat] = f.geometry.coordinates, n = (p.name_it || p.name).replace(/\s+/g, ' ');
  if (!TIPO_PUNTO[p.featurecla] || regioni.some(r => r.n === n && Math.abs(r.lon - lon) < 2 && Math.abs(r.lat - lat) < 2)) return;
  regioni.push({ n, t: TIPO_PUNTO[p.featurecla], s: p.scalerank, z: r1(p.min_zoom), lon: r2(lon), lat: r2(lat) });
});
et.regioni = regioni.sort((a, b) => a.z - b.z);

const TIPO_VETTA = new Set(['mountain', 'spot elevation', 'pass', 'depression']);
et.vette = unisci(et.vette, carica('ne_10m_geography_regions_elevation_points.geojson')
  .filter(f => TIPO_VETTA.has(f.properties.featurecla) && (f.properties.name_it || f.properties.name) && f.properties.elevation != null)
  .map(f => { const p = f.properties, [lon, lat] = f.geometry.coordinates; return { n: (p.name_it || p.name).replace(/\s+/g, ' '), t: p.featurecla, s: p.scalerank, e: p.elevation, z: r1(p.min_zoom), lon: r2(lon), lat: r2(lat) } }))
  .sort((a, b) => a.z - b.z || b.e - a.e);

fs.writeFileSync(path.join(DATA, 'etichette.json'), JSON.stringify(et));
console.log(`nomi: ${et.citta.length} città, ${et.fiumi.length} fiumi, ${et.laghi.length} laghi, ${et.mari.length} mari, ${et.regioni.length} regioni, ${et.vette.length} vette`);
fs.rmSync(TMP, { recursive: true, force: true });
