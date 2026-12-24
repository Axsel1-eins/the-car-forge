// Starrkörper gegen Lösungen, die man ausrechnen kann
import test from 'node:test'; import assert from 'node:assert';
import { Koerper } from '../src/kern/koerper.js';
const dt = 1 / 500, nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (±${tol})`);

test('Freier Fall und Wurf: nach 2 s so tief und so weit wie gerechnet', () => {
  const k = new Koerper({ m: 768, Ixx: 130, Iyy: 1100, Izz: 1000 }); k.v = [30, 10, 0]; for (let i = 0; i < 1000; i++) { k.leer(); k.kraft(0, -9.81 * k.m, 0); k.schritt(dt); }
  nah(k.p[0], 60, 1e-9, 'weit'); nah(k.p[1], 20 - .5 * 9.81 * 4, .021, 'tief'); nah(k.v[1], 10 - 19.62, 1e-9, 'Tempo');
});

test('Drehung ohne äußeres Moment: Drall bleibt exakt, die Energie fast, halber Schritt heißt höchstens ein Viertel des Fehlers, auch beim Taumeln um die mittlere Achse', () => {
  const k = new Koerper({ m: 768, Ixx: 130, Iyy: 1100, Izz: 1000, Ixy: 12 }); k.setzeDreh(.05, .02, 6); const E = k.energie(), L = k.L.slice(); let min = 9, max = -9; for (let i = 0; i < 5000; i++) { k.leer(); k.schritt(dt); min = Math.min(min, k.w[2]); max = Math.max(max, k.w[2]); }
  assert.deepEqual(k.L, L); nah(k.energie() / E, 1, 2e-5, 'Energie');
  const fehler = h => { const q = new Koerper({ m: 768, Ixx: 130, Iyy: 1100, Izz: 1000, Ixy: 12 }); q.setzeDreh(.05, .02, 6); const e = q.energie(); let m = 0; for (let i = 0; i < 10 / h; i++) { q.schritt(h); m = Math.max(m, Math.abs(q.energie() / e - 1)); } return m; }; const f = fehler(1 / 250) / fehler(1 / 500); assert.ok(f > 3.8, 'mindestens Verfahren zweiter Ordnung: ' + f);
  const m = new Koerper({ m: 1, Ixx: 1, Iyy: 2, Izz: 3 }); m.setzeDreh(.001, 5, 0); const e = m.energie(); let kipp = 9; for (let i = 0; i < 10000; i++) { m.leer(); m.schritt(dt); kipp = Math.min(kipp, m.w[1]); } assert.ok(kipp < -4.9, 'die mittlere Achse kippt um, wie beim Tennisschläger: ' + kipp); nah(m.energie() / e, 1, 1e-4, 'Energie');
});

test('Symmetrischer Kreisel: Die Drehachse wandert so schnell, wie die Eulerschen Gleichungen sagen', () => {
  const k = new Koerper({ m: 1, Ixx: 2, Iyy: 1, Izz: 1 }), s = 10, n = .5; k.setzeDreh(s, n, 0); const soll = (2 - 1) / 1 * s; let t = 0, alt = k.w[1]; const null0 = []; for (let i = 0; i < 3000; i++) { k.leer(); k.schritt(dt); t += dt; if (alt < 0 && k.w[1] >= 0) null0.push(t); alt = k.w[1]; } const T = (null0[null0.length - 1] - null0[0]) / (null0.length - 1); nah(T, 2 * Math.PI / soll, .002, 'Umlauf');
});

test('Eingebautes Kreiselrad: Ein Moment quer zur Achse lässt den Körper seitlich ausweichen', () => {
  const k = new Koerper({ m: 768, Ixx: 130, Iyy: 1100, Izz: 1000 }); k.h = [0, 0, 400]; k.setzeDreh(0, 0, 0); let mx = 0; for (let i = 0; i < 2500; i++) { k.leer(); k.M[1] = 60; k.schritt(dt); mx += k.w[0]; } nah(mx / 2500, -60 / 400, .02, 'mittlere Präzession');
});

test('Punktgeschwindigkeit und Umrechnung zwischen Welt und Auto', () => {
  const k = new Koerper({ m: 2, Ixx: 3, Iyy: 4, Izz: 5 }); k.v = [1, 2, 3]; k.setzeDreh(0, 2, 0); const o = [0, 0, 0]; k.tempo([1, 0, 0], o); nah(o[0], 1, 1e-12, 'x'); nah(o[2], 3 - 2, 1e-12, 'z: links herum gedreht geht die Nase nach links'); k.kraft(10, 0, 0, [0, 1, 0]); assert.equal(k.M[2], -10);
  k.q = [Math.SQRT1_2, 0, Math.SQRT1_2, 0]; k.matrix(); const w = k.zurWelt(1, 0, 0, [0, 0, 0]), b = k.zumAuto(...w, [0, 0, 0]); nah(w[2], -1, 1e-12, 'Drehung um oben'); nah(b[0], 1, 1e-12, 'zurück');
});
