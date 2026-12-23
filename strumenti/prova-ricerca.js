// Prove della ricerca di Stati e città di index.html, e delle capitali della scheda, sui dati veri di data/. Non serve al sito.
// Uso: node strumenti/prova-ricerca.js
// Prende da index.html il testo fra i commenti «==== ricerca» e «==== fine ricerca» e lo esegue.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');

const radice = path.join(__dirname, '..'), leggi = f => fs.readFileSync(path.join(radice, f), 'utf8');
const src = leggi('index.html'), a = src.indexOf('// ==== ricerca'), b = src.indexOf('// ==== fine ricerca');
const nomi = ['indiceLuoghi', 'cercaLuogo', 'testoCapitale'];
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
prova('omonimi: la città più importante', { 'Barcelona': 'citta: Barcelona', 'Sydney': 'citta: Sydney' });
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
prova1('le vecchie capitali restano fra le città', () => { for (const q of ['Dar es Salaam', 'Bujumbura', 'Malabo']) assert.equal(trovato(q), 'citta: ' + q);
  for (let i = 1; i < et.citta.length; i++) assert(et.citta[i].z >= et.citta[i - 1].z, 'ordine: ' + et.citta[i].n);
  for (const c of et.capitali) assert(!et.citta.some(x => x.n === c.n && Math.abs(x.lon - c.lon) < .3 && Math.abs(x.lat - c.lat) < .3), 'doppione: ' + c.n); });

console.log(errori ? '\n' + errori + ' prove fallite' : '\nTutte le prove sono passate');
process.exit(errori ? 1 : 0);
