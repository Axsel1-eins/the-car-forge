// Die Strecke: geschlossen, glatt, mit richtigen Radien, Höhen und Neigungen
import test from 'node:test'; import assert from 'node:assert';
import { Strecke, WERKSKURS, Ebene, BELAG } from '../src/kern/strecke.js';
const S = new Strecke(WERKSKURS), nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (±${tol})`);

test('Werkskurs: schließt sich auf den Zentimeter, ist rund 4,3 km lang, hat eine lange Gerade und kreuzt sich nirgends', () => {
  assert.ok(S.fehler < .01, 'Lücke ' + S.fehler); assert.ok(S.laenge > 4200 && S.laenge < 4400, S.laenge); assert.ok(S.ecken[0].s0 * S.ds + 260 > 1100); assert.equal(S.ecken.length, 9);
  let dreh = 0, eng = 1e9; for (let i = 0; i < S.N; i++) { dreh += S.k[i] * S.ds; const j = (i + 1) % S.N; nah(Math.hypot(S.x[j] - S.x[i], S.z[j] - S.z[i]), S.ds, .003, 'Abstand der Punkte'); nah(S.tx[i] * S.tx[j] + S.tz[i] * S.tz[j], 1, .001, 'kein Knick'); } nah(dreh * 180 / Math.PI, 360, .5, 'eine Runde');
  for (let i = 0; i < S.N; i += 5) for (let j = i + 140; j < Math.min(S.N, S.N - 140 + i); j += 5) eng = Math.min(eng, Math.hypot(S.x[i] - S.x[j], S.z[i] - S.z[j])); assert.ok(eng > 70, 'Abschnitte kommen sich nahe: ' + eng);
});

test('Boden: findet die Stelle wieder, Steigung und Querneigung passen zur Höhe, keine Stufen', () => {
  const o = {}, rand = [[0, 0], [300, 3], [1400, -4], [2100, 5], [3300, 4], [4200, -5.9]]; for (const [s, n] of rand) { const p = S.punkt(s, n); S.boden(p.x, p.z, o); nah(Math.min(Math.abs(o.s - s), S.laenge - Math.abs(o.s - s)), 0, .06, 's'); nah(o.n, n, .03, 'n'); nah(o.h, p.y, .02, 'Höhe'); nah(Math.hypot(o.nx, o.ny, o.nz), 1, 1e-9, 'Normale'); }
  for (const n of [0, 5, -5]) { const a = {}, h = []; for (let s = 0; s < S.laenge; s += .25) { const p = S.punkt(s, n); S.boden(p.x, p.z, a); h.push(a.h); } for (let i = 1; i < h.length; i++) assert.ok(Math.abs(h[i] - h[i - 1]) < .032, 'Stufe bei ' + i * .25 + ', ' + n + ': ' + (h[i] - h[i - 1])); }
  const e = S.ecken.find(e => e.name === 'Schale'), m = (e.s0 + e.s1) / 2 * S.ds, innen = S.punkt(m, 5), aussen = S.punkt(m, -5); nah((aussen.y - innen.y) / 10, Math.tan(9 * Math.PI / 180), .002, 'Steilkurve: außen höher'); S.boden(S.punkt(m).x, S.punkt(m).z, o); nah(Math.acos(o.ny) * 180 / Math.PI, 9, .8, 'Normale kippt mit');
});

test('Belag: Asphalt, Randstein innen in der Kurve, Wiese, Kies außen, dann die Mauer', () => {
  const e = S.ecken[0], m = (e.s0 + e.s1) / 2 * S.ds, o = {}, was = (s, n) => { const p = S.punkt(s, n); return S.boden(p.x, p.z, o).belag; }; assert.equal(was(m, 0), BELAG.asphalt); assert.equal(was(m, 7.1), BELAG.randstein, 'innen'); assert.equal(was(m, 8.6), BELAG.wiese); assert.equal(was(m, -13), BELAG.kies, 'außen'); assert.ok(o.mauer > 5 && o.mauer < 20); was(m, -32); assert.ok(o.mauer < 0); assert.equal(was(600, 7.1), BELAG.wiese, 'auf der Geraden keine Randsteine');
});

test('Suche: von überall findet man die nächste Stelle, und unterwegs geht sie schnell genug', () => {
  const o = {}, t = performance.now(); let p; for (let i = 0; i < 200000; i++) { p = S.punkt(i * .18, 3); S.boden(p.x, p.z, o); } const ms = performance.now() - t; assert.ok(ms < 800, '200 000 Abfragen in ' + ms.toFixed(0) + ' ms'); for (let s = 5; s < S.laenge; s += 211) { const q = {}; p = S.punkt(s, -4); S.boden(p.x, p.z, q); nah(q.s, s, .06, 'neu gesucht'); }
  const E = new Ebene({ neigung: .1 }); E.boden(10, 3, o); nah(o.h, 10 * Math.tan(.1), 1e-12, 'Ebene'); nah(o.ny, Math.cos(.1), 1e-12, 'Normale');
});
test('Die Querneigung beginnt und endet ohne Knick, sonst hebelt sie das Auto aus', () => { const S = new Strecke(WERKSKURS), q = S.quer, N = S.N; let m = 0, k = 0; for (let i = 0; i < N; i++) { m = Math.max(m, Math.abs(q[i])); k = Math.max(k, Math.abs(q[(i + 1) % N] - 2 * q[i] + q[(i + N - 1) % N]) / S.ds / S.ds); } assert.ok(m > .13, 'größte Neigung ' + m); assert.ok(k < .0011, 'Knick ' + k); });
