// Prove dei calcoli astronomici di index.html (Sole e Luna). Non serve al sito.
// Uso: node strumenti/prova-astronomia.js
// Prende da index.html il testo fra i commenti «==== astronomia» e «==== fine astronomia», lo esegue e controlla i
// risultati con gli esempi di Meeus (Astronomical Algorithms, 2ª ed.) e con istanti di fasi pubblicati.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');

const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = src.indexOf('// ==== astronomia'), b = src.indexOf('// ==== fine astronomia');
if (a < 0 || b < a) { console.error('Sezione astronomica non trovata in index.html'); process.exit(1); }
const nomi = ['K', 'giro', 'astro', 'istante', 'DT', 'eclEq', 'angoloPosizione', 'luna', 'faseLuna', 'cieloLuna',
  'istanteFase', 'lunazione', 'nomeFase', 'direzione', 'alPercento'];
const A = new Function(src.slice(a, b) + '\nreturn {' + nomi.map(n => n + ': typeof ' + n + " === 'undefined' ? undefined : " + n).join(', ') + '};')();
const { K, astro, DT, eclEq, luna, faseLuna, cieloLuna, istanteFase, lunazione, nomeFase, direzione, alPercento } = A;

let errori = 0;
function prova(nome, f) {
  try { f(); console.log('ok      ' + nome); }
  catch (e) { errori++; console.log('ERRORE  ' + nome + '\n        ' + String(e && e.message || e).split('\n').join('\n        ')); }
}
function vicino(x, y, tol) {
  if (!(Math.abs(x - y) <= tol)) throw new Error('atteso ' + y + ' ± ' + tol + ', ottenuto ' + x);
}
const utc = (...v) => Date.UTC(...v), min = 60e3;

// Meeus, esempio 47.a: 12 aprile 1992, 0h TD
prova('eclEq', () => { const q = eclEq(133.167265, -3.229126, 23.440636);
  vicino(q.ra, 134.688470, 1e-5); vicino(q.dec, 13.768368, 1e-5); });
const t47 = utc(1992, 3, 12) - DT;
prova('luna 47.a', () => { const l = luna(t47);
  vicino(l.lam, 133.162655, 1e-5); vicino(l.bet, -3.229126, 1e-5); vicino(l.dist, 368409.7, 0.1); });
// Meeus, esempio 48.a, stesso istante
prova('fase 48.a', () => { const f = faseLuna(luna(t47), astro(t47));
  vicino(f.k, 0.6786, 5e-4); vicino(f.chi, 285.0, 0.3); assert(f.cresc); });
// Meeus, esempio 49.a: Luna nuova 18 febbraio 1977, 3h37m42s TD
prova('Luna nuova 1977', () => vicino(istanteFase(utc(1977, 1, 18), 0), utc(1977, 1, 18, 3, 37, 42) - DT, 3 * min));
// fasi pubblicate (UTC)
const lz = (() => { try { return lunazione(utc(2024, 0, 20)); } catch (e) { return null; } })();
prova('lunazione gennaio 2024', () => {
  vicino(lz.t[0], utc(2024, 0, 11, 11, 57), 3 * min); vicino(lz.t[1], utc(2024, 0, 18, 3, 53), 3 * min);
  vicino(lz.t[2], utc(2024, 0, 25, 17, 54), 3 * min); vicino(lz.t[3], utc(2024, 1, 2, 23, 18), 3 * min);
  vicino(lz.fine, utc(2024, 1, 9, 22, 59), 3 * min); });
prova('eclissi 8 aprile 2024', () => { const t = istanteFase(utc(2024, 3, 8), 0);
  vicino(t, utc(2024, 3, 8, 18, 21), 3 * min); assert(Math.abs(luna(t).bet) < 0.5); });
// un pulsante delle fasi premuto non cambia i pulsanti
prova('lunazione stabile sulle fasi', () => {
  for (const t of lz.t) vicino(lunazione(t).t[0], lz.t[0], 1e3);
  vicino(lunazione(lz.t[0] - 1 * min).t[0], lz.t[0], 1e3);
  assert(lunazione(lz.t[0] - 10 * min).t[0] < lz.t[0] - 20 * 864e5); });
// a cavallo di Capodanno
prova('lunazione di fine anno', () => { const m = utc(2026, 11, 31, 12), x = lunazione(m);
  assert(x.t[0] <= m && m < x.fine); const g = (x.fine - x.t[0]) / 864e5; assert(g > 29.2 && g < 29.9);
  for (let k = 1; k < 4; k++) { const d = (x.t[k] - x.t[k - 1]) / 864e5; assert(d > 6.5 && d < 8.3); } });
// falce crescente la sera: in basso a destra da Roma, in basso a sinistra da Sydney
const sera = (t, lat, lng) => cieloLuna(luna(t), astro(t), lat, lng);
prova('falce da Roma', () => { const c = sera(utc(2024, 0, 13, 16, 30), 41.9, 12.5);
  assert(c.alt > 0, 'altezza ' + c.alt); assert(c.rot > 180 && c.rot < 270, 'rot ' + c.rot); });
prova('falce da Sydney', () => { const c = sera(utc(2024, 0, 13, 9, 40), -33.87, 151.21);
  assert(c.alt > 0, 'altezza ' + c.alt); assert(c.rot > 90 && c.rot < 180, 'rot ' + c.rot); });
// poli e antimeridiano
prova('poli e antimeridiano', () => { const t = utc(2026, 11, 5), l = luna(t), s = astro(t);
  for (const la of [90, -90]) for (const v of Object.values(cieloLuna(l, s, la, 0))) assert(Number.isFinite(v));
  const p = cieloLuna(l, s, 0, 180), q = cieloLuna(l, s, 0, -180); for (const k in p) vicino(p[k], q[k], 1e-9); });
// l'anello disegnato passa per la Luna
prova('Luna sul piano della sua orbita', () => { for (let g = 0; g < 360; g += 36) {
  const t = utc(2026, 0, 1) + g * 864e5, l = luna(t), s = astro(t), p = eclEq(l.om - 90, 90 - 5.145, s.eps);
  const u = (ra, dec) => [Math.cos(dec * K) * Math.cos(ra * K), Math.cos(dec * K) * Math.sin(ra * K), Math.sin(dec * K)];
  const x = u(l.ra, l.dec), y = u(p.ra, p.dec);
  assert(Math.abs(Math.asin(x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) / K) < 0.5); } });
prova('nomeFase', () => { const n = { 0: 'Luna nuova', 5.9: 'Luna nuova', 6.1: 'Falce crescente', 90: 'Primo quarto',
  120: 'Gibbosa crescente', 180: 'Luna piena', 200: 'Gibbosa calante', 270: 'Ultimo quarto', 300: 'Falce calante', 355: 'Luna nuova' };
  for (const e in n) assert.equal(nomeFase(+e), n[e]); });
prova('direzione', () => { const d = { 0: 'nord', 44: 'nord-est', 135: 'sud-est', 180: 'sud', 225: 'sud-ovest', 270: 'ovest', 337.6: 'nord' };
  for (const z in d) assert.equal(direzione(+z), d[z]); });
// articolo davanti alla percentuale: «all'» davanti a vocale (uno, otto, undici, ottanta…), «allo» davanti a zero
prova('alPercento', () => { const p = { 0: 'allo 0%', 1: "all'1%", 2: 'al 2%', 8: "all'8%", 11: "all'11%", 12: 'al 12%', 18: 'al 18%',
  80: "all'80%", 85: "all'85%", 89: "all'89%", 90: 'al 90%', 100: 'al 100%' };
  for (const n in p) assert.equal(alPercento(+n), p[n]); });

console.log(errori ? '\n' + errori + ' prove fallite' : '\nTutte le prove sono passate');
process.exit(errori ? 1 : 0);
