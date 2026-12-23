// Rifà i nomi delle città e le capitali dei territori in data/etichette.json. Non serve al sito.
// Uso: node strumenti/prepara-citta.js <ne_10m_populated_places.geojson>
// Il file viene da Natural Earth (vedi README). Le capitali degli Stati sovrani restano come sono, corrette a mano;
// qui ricevono solo gli altri nomi con cui si possono cercare.
'use strict';
const fs = require('fs'), path = require('path');
const file = process.argv[2];
if (!file) { console.error('Uso: node strumenti/prepara-citta.js <ne_10m_populated_places.geojson>'); process.exit(1) }
const DEST = path.join(__dirname, '..', 'data', 'etichette.json');
const luoghi = JSON.parse(fs.readFileSync(file, 'utf8')).features, et = JSON.parse(fs.readFileSync(DEST, 'utf8'));
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;

// ---------- nome italiano ----------
// Il nome italiano di Natural Earth (NAME_IT) viene da Wikidata: di solito è quello giusto, ma a volte è di un altro luogo,
// di una provincia o di un distretto, oppure è un nome d'epoca. Le tabelle sono il frutto di una revisione a mano.
const elenco = t => new Set(t.trim().split(/\s*[\n;]\s*/));
// Paesi dove il nome italiano è una traslitterazione poco leggibile o incostante: si tiene quello di Natural Earth
const TIENI_PAESE = new Set(['UKR', 'KAZ', 'UZB', 'TJK', 'MNG', 'AZE']);
// nome italiano sbagliato, superato o fuorviante: si tiene quello di Natural Earth
const TIENI = elenco(`
  TUR|Manisa; TUR|Antalya; TUR|İskenderun; SYR|Latakia; GRC|Iraklio; HRV|Dubrovnik; DEU|Ulm; DEU|Flensburg; CIV|Toumodi; DOM|Hato Mayor
  IRQ|Duhok; IRQ|Tall Afar; SAU|Al Jubayl; SAU|Hafar al Batin; KWT|Al Jahra; ISR|Nazareth; AFG|Zareh Sharan
  LBY|Al Khums; LBY|Al Bayda; LBY|Al Marj; LBY|Al Jawf; LBY|Birak; LBY|Ghat; MAR|Er Rachidia; MAR|Fez; DZA|El Goléa; EGY|Asyut; EGY|Kom Ombo
  ETH|Nekemte; ETH|Shashemene; ETH|Dolo Bay; ZAF|Mbombela; RWA|Ruhengeri; MLI|Aguelhok; SEN|Kaédi; MOZ|Quissico
  AGO|Moçâmedes; AGO|Quibala; AGO|Tômbua; AGO|Camabatela
  CHN|Qingdao; CHN|Tianjin; CHN|Hami; CHN|Beipiao; CHN|Jianmen; CHN|Hangu; CHN|Bose; KOR|Busan; KOR|Daegu; PRK|Pyongsan; PRK|Munchon
  VNM|Đồng Hới; IDN|Kuta; PAK|Rahim Yar Khan; RUS|Teeli; BLR|Brest
  CAN|Naujaat; CAN|New Liskeard; CAN|Igloolik; USA|Denali Park; MEX|Mazatlán; PRY|Rosario; AUS|Kingston South East; AUS|Forster-Tuncurry
`);
// nome italiano intero, anche se quello di Natural Earth ne è una parte (o viceversa): è il nome d'uso, o distingue due omonimi
const INTERO = elenco(`
  RUS|Rostov; ESP|Palma; GBR|Newcastle; GBR|Stoke; GHA|Sekondi; EGY|Matruh; EGY|Bur Safaga; EGY|Qasr Farafra; IRQ|Ar Ramadi; IRN|Bandar-e Bushehr
  BOL|Santa Cruz; DOM|Santiago; DOM|San Juan; PAN|Santiago; ARG|Tucumán; ARG|Mercedes; ARG|Paso Río Mayo; BRA|Campos; BRA|Santissima Trindade
  MOZ|Mocimboa; MAR|Ad Dakhla; VNM|Ho Chi Minh City; PSX|Gaza City
`);
// nomi scritti a mano: errori di Natural Earth, nomi cambiati, forme italiane che mancano
const CORRETTI = {
  'UKR|Lviv': 'Leopoli', 'UKR|Odessa': 'Odessa', 'UKR|Kirovohrad': 'Kropyvnytskyi', 'UKR|Illichivsk': 'Chornomorsk',
  'UZB|Samarkand': 'Samarcanda', 'UZB|Khiwa': 'Khiva', 'UZB|Guliston': 'Gulistan', 'UZB|Termiz': 'Termez', 'UZB|Fargona': 'Fergana', 'UZB|Urgentch': 'Urgench', 'UZB|Qoqon': 'Kokand',
  'KAZ|Qaraghandy': 'Karaganda', 'KAZ|Oostanay': 'Qostanay', 'KAZ|Baykonur': 'Bajkonur', 'KAZ|Qapshaghay': 'Qonaev', 'KAZ|Semey': 'Semej', 'KAZ|Petropavlovsk': 'Petropavl',
  'TJK|Qurghonteppa': 'Bohtar', 'KGZ|Jalal Abad': 'Manas', 'MNG|Öndörkhaan': 'Chinggis', 'MNG|Dund-Us': 'Hovd', 'MNG|Buyant-Uhaa': 'Sajnšand', 'AZE|Stepanakert': 'Stepanakert',
  'SAU|Arar': 'Arar', 'CHN|Xigaze': 'Shigatse', 'CHN|Chamdo': 'Qamdo', 'CHN|Ninde': 'Ningde', 'CHN|Orongen Zizhiqi': 'Oroqen', 'IRQ|Irbil': 'Erbil', 'TUR|Icel': 'Mersin', 'TUN|Qairouan': 'Kairouan', 'IRN|Isfahan': 'Isfahan', 'IND|Puducherry': 'Pondicherry',
  'AGO|Cuito Caunavale': 'Cuito Cuanavale', 'CAN|Doline': 'Déline', 'CAN|Lutselke': 'Lutselk\'e', 'RUS|Severnyy': 'Severnyj', 'RUS|Dombarovskiy': 'Dombarovskij',
  'RUS|Bol\'sheretsk': 'Ust\'-Bol\'šereck', 'RUS|Shalaurova': 'Šalaurova', 'BRA|Guaira': 'Guaíra',
};
const AMMINISTRATIVO = /^(prefettura|distretto|contea|bandiera|comune|regione|reggenza|parco|provincia|dipartimento|governatorato|citt[àa] d)|\b(county|city|town|rajon)$/i;

const spazi = t => t.replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').replace(/’/g, "'").trim();
const maiuscola = t => t[0].toUpperCase() + t.slice(1); // «al-Qamishli» → «Al-Qamishli»
const semplice = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[ø]/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, '');
const parole = t => [...t.matchAll(/[\p{L}\p{M}\p{N}']+/gu)].map(m => ({ p: semplice(m[0]), da: m.index, a: m.index + m[0].length }));
// posizione delle parole di «corto» dentro «lungo», o -1
const dentro = (corto, lungo) => lungo.findIndex((_, i) => corto.every((x, j) => lungo[i + j] && lungo[i + j].p === x.p));

function nomeCitta(p) {
  const n = spazi(p.NAME), it = maiuscola(spazi(p.NAME_IT || n)), k = p.ADM0_A3 + '|' + n;
  if (CORRETTI[k]) return CORRETTI[k];
  if (TIENI.has(k) || TIENI_PAESE.has(p.ADM0_A3)) return n;
  if (INTERO.has(k)) return it;
  const a = parole(n), b = parole(it);
  if (b.length > a.length) { const i = dentro(a, b); if (i >= 0) return maiuscola(it.slice(b[i].da, b[i + a.length - 1].a)) } // «Puebla de Zaragoza» → «Puebla», «Autlán de Navarro» → «Autlán»
  if (a.length > b.length && dentro(b, a) >= 0) return n; // «Barra do Corda», non «Corda»
  return AMMINISTRATIVO.test(it) ? n : it;
}
// gli altri nomi con cui la si può cercare: quello di Natural Earth e quello inglese
const altriNomi = (n, p) => { const v = []; for (const x of [p.NAME, p.NAME_EN]) { const y = x && spazi(x); if (y && semplice(y) !== semplice(n) && !v.some(z => semplice(z) === semplice(y))) v.push(y) } return v };
const conAltri = (x, v) => { const { a, ...y } = x; return v.length ? { ...y, a: v } : y };

// ---------- capitali dei territori ----------
// Nome, posizione, eventuale ruolo, eventuali altri nomi. Da Wikidata (P36), 23 dicembre 2026. Restano senza capitale i territori contesi, disabitati o senza una sede propria.
const TERRITORI = {
  GRL: ['Nuuk', -51.73, 64.18], PRI: ['San Juan', -66.12, 18.47], PYF: ['Papeete', -149.57, -17.54], NCL: ['Numea', 166.45, -22.27], FRO: ['Tórshavn', -6.77, 62.01],
  FLK: ['Stanley', -57.85, -51.69], GIB: ['Gibilterra', -5.35, 36.14], CUW: ['Willemstad', -68.93, 12.11], ABW: ['Oranjestad', -70.04, 12.52], TCA: ['Cockburn Town', -71.14, 21.46],
  CYM: ['George Town', -81.38, 19.3], IMN: ['Douglas', -4.48, 54.15], ALD: ['Mariehamn', 19.94, 60.1], COK: ['Avarua', -159.77, -21.21], NIU: ['Alofi', -169.92, -19.06],
  ASM: ['Pago Pago', -170.7, -14.28], GUM: ['Hagåtña', 144.75, 13.48], MNP: ['Capitol Hill', 145.75, 15.21], SGS: ['King Edward Point', -36.49, -54.28, null, ['Grytviken']],
  MAF: ['Marigot', -63.08, 18.07], SXM: ['Philipsburg', -63.04, 18.02], SPM: ['Saint-Pierre', -56.18, 46.78], PCN: ['Adamstown', -130.1, -25.07], VIR: ['Charlotte Amalie', -64.95, 18.35],
  BLM: ['Gustavia', -62.85, 17.9], AIA: ['The Valley', -63.05, 18.22], VGB: ['Road Town', -64.62, 18.43], SHN: ['Jamestown', -5.72, -15.93], JEY: ['Saint Helier', -2.11, 49.19],
  GGY: ['Saint Peter Port', -2.55, 49.46], NFK: ['Kingston', 167.97, -29.05], WLF: ['Mata-Utu', -176.17, -13.28],
  MSR: [['Plymouth', -62.22, 16.71, 'ufficiale, abbandonata'], ['Brades', -62.21, 16.79, 'di fatto']],
};
const vicino = (a, b, g) => Math.abs(a.lon - b.lon) < g && Math.abs(a.lat - b.lat) < g;
const NE = luoghi.map(f => { const p = f.properties, [lon, lat] = f.geometry.coordinates; return { p, n: nomeCitta(p), lon: r2(lon), lat: r2(lat) } });

// z segna le capitali dei territori: è il livello di zoom da cui conterebbero come città, e nella ricerca valgono come città
const territori = Object.entries(TERRITORI).flatMap(([a3, v]) => (Array.isArray(v[0]) ? v : [v]).map(([n, lon, lat, r, a]) => {
  const x = NE.find(q => vicino(q, { lon, lat }, .15) && [q.n, q.p.NAME, q.p.NAME_IT, q.p.NAME_EN].some(m => m && semplice(m) === semplice(n)));
  return { n, a3, s: x ? x.p.SCALERANK : 8, lon, lat, ...(r && { r }), ...(a && { a }), z: x ? r1(x.p.MIN_ZOOM) : 8 };
}));
const capitali = [...et.capitali.filter(c => c.z === undefined), ...territori];
// il luogo di Natural Earth che corrisponde a una capitale: stesso nome lì vicino, o la capitale più vicina che non sia un'altra (Roma per il Vaticano, Kinshasa per Brazzaville)
const nomiNE = x => [x.n, x.p.NAME, x.p.NAME_IT, x.p.NAME_EN].filter(Boolean).map(semplice);
const dist = (x, c) => Math.hypot(x.lon - c.lon, x.lat - c.lat);
et.capitali = capitali.map(c => {
  const v = NE.filter(x => vicino(x, c, .3)).sort((x, y) => dist(x, c) - dist(y, c));
  const x = v.find(q => nomiNE(q).includes(semplice(c.n))) || v.find(q => /Admin-0/.test(q.p.FEATURECLA) && !capitali.some(k => k !== c && nomiNE(q).includes(semplice(k.n))));
  return conAltri(c, x ? altriNomi(c.n, x.p) : c.a || []);
});

// ---------- città ----------
const stessa = (x, c) => vicino(x, c, .3) && (semplice(x.n) === semplice(c.n) || [x.p.NAME, x.p.NAME_EN].some(m => m && [c.n, ...(c.a || [])].some(y => semplice(y) === semplice(m))));
const citta = [];
NE.filter(x => x.p.MIN_ZOOM <= 7 && !/station/i.test(x.p.FEATURECLA) && !et.capitali.some(c => stessa(x, c) || vicino(x, c, .05)))
  .sort((a, b) => r1(a.p.MIN_ZOOM) - r1(b.p.MIN_ZOOM) || b.p.POP_MAX - a.p.POP_MAX)
  .forEach(x => { if (!citta.some(c => c.n === x.n && vicino(c, x, .3))) citta.push(conAltri({ n: x.n, z: r1(x.p.MIN_ZOOM), lon: x.lon, lat: x.lat }, altriNomi(x.n, x.p))) });

const prima = et.citta;
et.citta = citta;
fs.writeFileSync(DEST, JSON.stringify(et));
console.log('città', prima.length, '→', citta.length, '· capitali', et.capitali.length, '· con altri nomi', citta.filter(c => c.a).length);
// voci delle tabelle che non trovano più riscontro nel file: errori di battitura, o Natural Earth che cambia
const chiavi = new Set(NE.map(x => x.p.ADM0_A3 + '|' + spazi(x.p.NAME)));
const orfane = [...TIENI, ...INTERO, ...Object.keys(CORRETTI)].filter(k => !chiavi.has(k));
if (orfane.length) console.log('senza riscontro:', orfane.join('; '));
