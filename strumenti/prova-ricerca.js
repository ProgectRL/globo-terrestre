// Prove della ricerca di Stati e città di index.html, e di capitali e status della scheda, sui dati veri di data/. Non serve al sito.
// Uso: node strumenti/prova-ricerca.js
// Prende da index.html il testo fra i commenti «==== ricerca» e «==== fine ricerca» e lo esegue.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');

const radice = path.join(__dirname, '..'), leggi = f => fs.readFileSync(path.join(radice, f), 'utf8');
const src = leggi('index.html'), a = src.indexOf('// ==== ricerca'), b = src.indexOf('// ==== fine ricerca');
const nomi = ['indiceLuoghi', 'cercaLuogo', 'testoCapitale', 'testoStatus', 'statusConteso'];
const R = new Function((a < 0 || b < a ? '' : src.slice(a, b)) + '\nreturn {' + nomi.map(n => n + ': typeof ' + n + " === 'undefined' ? undefined : " + n).join(', ') + '};')();

const tp = JSON.parse(leggi('data/paesi.json')), et = JSON.parse(leggi('data/etichette.json'));
const stati = tp.objects[Object.keys(tp.objects)[0]].geometries.map(g => g.properties);
let indice = null;
const cerca = q => { indice = indice || R.indiceLuoghi(stati, et.capitali, et.citta); return R.cercaLuogo(q, indice) };
const trovato = q => { const r = cerca(q); return r ? r.e.tipo + ': ' + r.e.n : 'niente' };

let errori = 0;
function prova(nome, casi) {
  try { for (const q in casi) assert.equal(trovato(q), casi[q], '«' + q + '»: atteso «' + casi[q] + '», ottenuto «' + trovato(q) + '»'); console.log('ok      ' + nome) }
  catch (e) { errori++; console.log('ERRORE  ' + nome + '\n        ' + String(e && e.message || e)) }
}
function prova1(nome, f) { try { f(); console.log('ok      ' + nome) } catch (e) { errori++; console.log('ERRORE  ' + nome + '\n        ' + String(e && e.message || e)) } }

prova('nome esatto di uno Stato', { 'Italia': 'stato: Italia', '  italia ': 'stato: Italia', 'Guinea': 'stato: Guinea', 'Niger': 'stato: Niger' });
// il nome intero di una capitale vince sull'inizio del nome di uno Stato: «Roma» non è la Romania
prova('le capitali non diventano Stati', { 'Roma': 'capitale: Roma', 'Tunisi': 'capitale: Tunisi', 'Algeri': 'capitale: Algeri', 'Parigi': 'capitale: Parigi' });
prova('città', { 'Milano': 'citta: Milano', 'new york': 'citta: New York' });
// l'iPhone scrive l'apostrofo tipografico; accenti e trattini si possono dimenticare
prova('apostrofi, accenti e trattini', { 'Costa d’Avorio': "stato: Costa d'Avorio", 'costa d avorio': "stato: Costa d'Avorio", 'Citta del Vaticano': 'stato: Città del Vaticano',
  'peru': 'stato: Perù', 'Guinea Bissau': 'stato: Guinea-Bissau' });
prova('sigle, nomi inglesi e nomi comuni', { 'USA': "stato: Stati Uniti d'America", 'Germany': 'stato: Germania', 'Olanda': 'stato: Paesi Bassi', 'Inghilterra': 'stato: Regno Unito', 'Gran Bretagna': 'stato: Regno Unito', 'Myanmar': 'stato: Birmania' });
prova('inizio del nome, prima gli Stati più popolosi', { 'rom': 'stato: Romania', 'stati': "stato: Stati Uniti d'America", 'corea': 'stato: Corea del Sud', 'mila': 'citta: Milano' });
prova('parola interna al nome', { 'vaticano': 'stato: Città del Vaticano', 'emirati': 'stato: Emirati Arabi Uniti', 'ceca': 'stato: Repubblica Ceca' });
prova('niente', { 'Atlantide': 'niente', '': 'niente', '   ': 'niente', "'": 'niente' });
prova('omonimi: la città più importante', { 'Barcelona': 'citta: Barcellona', 'Sydney': 'citta: Sydney' });
prova('città in italiano', { 'Barcellona': 'citta: Barcellona', 'Monaco di Baviera': 'citta: Monaco di Baviera', 'Leopoli': 'citta: Leopoli', 'Nizza': 'citta: Nizza', 'san pietroburgo': 'citta: San Pietroburgo',
  'Ginevra': 'citta: Ginevra', 'Danzica': 'citta: Danzica', 'La Mecca': 'citta: La Mecca', 'San Paolo': 'citta: San Paolo', 'Smirne': 'citta: Smirne', 'Napoli': 'citta: Napoli', 'Livorno': 'citta: Livorno' });
prova('il nome inglese o locale si può ancora cercare', { 'Munich': 'citta: Monaco di Baviera', 'Lviv': 'citta: Leopoli', 'Gdansk': 'citta: Danzica', 'Geneva': 'citta: Ginevra', 'Beijing': 'capitale: Pechino', 'London': 'capitale: Londra',
  'Rome': 'capitale: Roma', 'The Hague': "citta: L'Aia", 'Cologne': 'citta: Colonia', 'Naples': 'citta: Napoli', 'Florence': 'citta: Firenze', 'Ho Chi Minh City': 'citta: Ho Chi Minh' });
// lo Stato viene prima della capitale con lo stesso nome inglese; le capitali dei territori contano come città
prova('nomi uguali di Stati, capitali e territori', { 'Luxembourg': 'stato: Lussemburgo', 'Djibouti': 'stato: Gibuti', 'Gibraltar': 'stato: Gibilterra', 'Plymouth': 'citta: Plymouth', 'Kingston': 'capitale: Kingston', 'Nuuk': 'capitale: Nuuk' });
prova('grandi città che mancavano', { 'Lagos': 'citta: Lagos', 'Johannesburg': 'citta: Johannesburg', 'Delhi': 'citta: Delhi', 'Yangon': 'citta: Yangon', 'Tel Aviv': 'citta: Tel Aviv', 'Kyoto': 'citta: Kyoto', "L’Aia": "citta: L'Aia", 'Giza': 'citta: Giza' });
prova1('gli altri nomi di una capitale sono suoi', () => { const n = new Map(et.capitali.map(c => [R.indiceLuoghi([], [c], [])[0].u, c])); for (const c of et.capitali) for (const x of c.a || []) { const k = n.get(R.indiceLuoghi([], [{ ...c, n: x }], [])[0].u); assert(!k || k === c, c.n + ' = ' + x); } });
prova1('i nomi cominciano con la maiuscola', () => assert.deepEqual(et.citta.filter(c => /^\p{Ll}/u.test(c.n)).map(c => c.n), []));
// nomi italiani di Natural Earth sbagliati, amministrativi o fuorvianti
prova('nomi italiani scartati', { 'Pyongsan': 'citta: Pyongsan', 'Dubrovnik': 'citta: Dubrovnik', 'Capitol Hill': 'capitale: Capitol Hill', 'Xigaze': 'citta: Shigatse', 'Mazatlán': 'citta: Mazatlán', 'Kharkiv': 'citta: Kharkiv', 'Al Khums': 'citta: Al Khums', 'Bose': 'citta: Bose' });
prova1('nessun nome amministrativo fra le città', () => { const v = et.citta.filter(c => /^(prefettura|distretto|contea|bandiera|comune|regione|reggenza|parco|provincia|dipartimento|città) (di|del|della|dell|autonoma|nazionale|posteriore|sinistra|destra)\b/.test(c.n) || /^(Prefettura|Distretto|Contea|Bandiera|Reggenza|Parco)\b/.test(c.n) || /[()]|County$/.test(c.n)).map(c => c.n); assert.deepEqual(v, []); });
prova1('nessuna città ripetuta', () => { const m = new Map(); for (const c of et.citta) { const v = m.get(c.n) || []; assert(!v.some(x => Math.abs(x.lon - c.lon) < .3 && Math.abs(x.lat - c.lat) < .3), 'due volte: ' + c.n); v.push(c); m.set(c.n, v); } });
prova1('omonimi: Sydney è quella australiana', () => assert(cerca('Sydney').e.lon > 150));
prova1('nomi ambigui: si dicono anche gli altri', () => { assert.deepEqual(cerca('corea').altri, ['Corea del Nord']); assert(cerca('rom').altri.includes('Roma'));
  assert.deepEqual(cerca('congo').altri.length, 1); assert.deepEqual(cerca('Italia').altri, []); });
prova1('ogni Stato e ogni capitale si trova con il proprio nome', () => { for (const p of stati) assert.equal(trovato(p.n), 'stato: ' + p.n);
  for (const c of et.capitali) assert(trovato(c.n).endsWith(': ' + c.n), c.n + ' → ' + trovato(c.n)); });
prova1('di una capitale si conosce lo Stato', () => { assert.equal(cerca('Roma').e.a3, 'ITA'); });
// capitali: confrontate con Wikidata (P36) il 23 dicembre 2026
const capitale = nome => R.testoCapitale(et.capitali.filter(c => c.a3 === stati.find(p => p.n === nome).a3));
prova1('capitali cambiate o sbagliate in Natural Earth', () => { const v = { 'Italia': 'Roma', 'Tanzania': 'Dodoma', 'Burundi': 'Gitega', 'Kazakistan': 'Astana', 'Sudan del Sud': 'Giuba',
  'Palau': 'Ngerulmud', 'Nauru': 'Yaren (di fatto)', 'Guinea Equatoriale': 'Ciudad de la Paz' }; for (const n in v) assert.equal(capitale(n), v[n]); });
prova1('Stati con più sedi', () => { const v = { 'Sudafrica': 'Pretoria (governo), Città del Capo (parlamento), Bloemfontein (giustizia)', 'Bolivia': 'Sucre, La Paz (sede del governo)',
  "Costa d'Avorio": 'Yamoussoukro, Abidjan (sede del governo)', 'Benin': 'Porto-Novo, Cotonou (sede del governo)', 'Sri Lanka': 'Colombo (governo), Sri Jayawardenapura Kotte (parlamento)' };
  for (const n in v) assert.equal(capitale(n), v[n]); });
prova1('senza capitale solo i casi noti', () => { const senza = stati.filter(p => p.ty.startsWith('Sovereign') && !et.capitali.some(c => c.a3 === p.a3)).map(p => p.n);
  assert.deepEqual(senza, ['Cipro del Nord']); assert.equal(R.testoCapitale([]), '—'); });
prova1('capitali dei territori', () => { const v = { 'Groenlandia': 'Nuuk', 'Porto Rico': 'San Juan', 'Polinesia francese': 'Papeete', 'Nuova Caledonia': 'Numea', 'Fær Øer': 'Tórshavn', 'Isole Falkland': 'Stanley', 'Gibilterra': 'Gibilterra',
  'Montserrat': 'Plymouth (ufficiale, abbandonata), Brades (di fatto)' }; for (const n in v) assert.equal(capitale(n), v[n]); });
// contesi, disabitati o senza una sede propria: la scheda mostra un trattino
prova1('territori senza capitale: solo i casi noti', () => { const senza = stati.filter(p => !p.ty.startsWith('Sovereign') && !et.capitali.some(c => c.a3 === p.a3)).map(p => p.n).sort((a, b) => a.localeCompare(b, 'it'));
  
  assert.deepEqual(senza, ['Akrotiri', 'Antartide', 'Australian Indian Ocean Territories', 'Bajo Nuevo Bank', 'Base di Dhekelia', 'base navale di Guantanamo', 'Bayqoñyr', 'Bir Tawil', 'campo di ghiaccio Patagonico Sud', 'Clipperton',
  'ghiacciaio Siachen', 'Hong Kong', 'Isola brasiliana', 'isola di Wake', 'isola Serranilla', 'Isole Ashmore e Cartier', 'Isole del Mar dei Coralli', 'Isole Heard e McDonald',
  "Isole minori esterne degli Stati Uniti d'America", 'Linea Verde', 'Macao', 'Palestina', 'Sahara Occidentale', 'Scarborough Shoal', 'Terre australi e antartiche francesi', "Territorio britannico dell'oceano Indiano"]); });
prova1('ogni capitale sta nel suo Stato o lì accanto', () => { const L = {}; stati.forEach(p => L[p.a3] = p); for (const c of et.capitali) { const p = L[c.a3]; assert(p, c.n + ' ' + c.a3);
  const d = Math.hypot(((c.lon - p.lx + 540) % 360 - 180) * Math.cos(c.lat * Math.PI / 180), c.lat - p.ly); assert(d < 62, c.n + ' a ' + d.toFixed(0) + '° da ' + p.n); } });
prova1('status nella scheda', () => { const v = { 'Italia': 'Stato sovrano', 'Danimarca': 'Stato sovrano', "Stati Uniti d'America": 'Stato sovrano', 'Cuba': 'Stato sovrano', 'Norvegia': 'Stato sovrano',
  'Groenlandia': 'Territorio autonomo (Danimarca)', 'Aruba': 'Territorio autonomo (Paesi Bassi)', 'Hong Kong': 'Territorio autonomo (Cina)', 'Isole Åland': 'Territorio autonomo (Finlandia)', 'Porto Rico': "Territorio dipendente (Stati Uniti d'America)" };
  for (const n in v) assert.equal(R.testoStatus(stati.find(p => p.n === n), stati), v[n], n);
  const autonomi = stati.filter(p => R.testoStatus(p, stati).startsWith('Territorio autonomo')).map(p => p.a3).sort(); assert.deepEqual(autonomi, ['ABW', 'ALD', 'CUW', 'FRO', 'GGY', 'GRL', 'HKG', 'IMN', 'JEY', 'MAC', 'SXM']); });
prova1("l'avviso di status conteso non compare a sproposito", () => { const c = n => R.statusConteso(stati.find(p => p.n === n)); for (const n of ['Norvegia', 'Italia', 'Clipperton', 'Saint Vincent e Grenadine']) assert.equal(c(n), false, n);
  for (const n of ['Kosovo', 'Somaliland', 'Cipro del Nord', 'Sahara Occidentale', 'Isole Falkland']) assert.equal(c(n), true, n); });
prova1('le vecchie capitali restano fra le città', () => { for (const q of ['Dar es Salaam', 'Bujumbura', 'Malabo']) assert.equal(trovato(q), 'citta: ' + q);
  for (let i = 1; i < et.citta.length; i++) assert(et.citta[i].z >= et.citta[i - 1].z, 'ordine: ' + et.citta[i].n);
  for (const c of et.capitali) assert(!et.citta.some(x => (x.n === c.n || (c.a || []).includes(x.n)) && Math.abs(x.lon - c.lon) < .3 && Math.abs(x.lat - c.lat) < .3), 'doppione: ' + c.n); });

console.log(errori ? '\n' + errori + ' prove fallite' : '\nTutte le prove sono passate');
process.exit(errori ? 1 : 0);
