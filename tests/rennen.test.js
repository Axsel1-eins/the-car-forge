import test from 'node:test'; import assert from 'node:assert/strict';
import { ROHLING } from '../src/kern/daten.js'; import { Strecke, WERKSKURS } from '../src/kern/strecke.js'; import { ideallinie } from '../src/kern/fahrer.js'; import { Rennen } from '../src/kern/rennen.js'; import { eingabe, pruefzahl } from '../src/kern/auto.js';
const S = new Strecke(WERKSKURS), L = ideallinie(S), feld = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ name: 'Auto ' + i, team: i >> 1, art: { koennen: .9 - i * .04, angriff: (i * 7 % 10) / 10, start: .5, fehler: .2 }, daten: ROHLING, mischung: 2 + i % 2, sprit: 10, platz: i, ...(o[i] || {}) }));
const mach = (n, x = {}, o = {}) => new Rennen({ S, L, art: 'rennen', runden: 2, saat: 5, teilnehmer: feld(n, o), ...x }), bis = (R, f, max, e) => { while (!f(R) && R.t < max) R.schritt(e); return R; }, sagte = (R, t) => R.meldungen.some(m => m.text.includes(t));

test('Ein kurzes Rennen: Ampel, Runden, Zieleinlauf, gleiche Saat gibt dasselbe Rennen', () => {
  const R = bis(mach(6), r => r.phase === 'ende', 260), E = R.ergebnis(); assert.equal(R.phase, 'ende'); assert.ok(E.every(w => w.ziel !== null && w.runde >= 2), 'alle im Ziel'); for (let i = 1; i < E.length; i++) assert.ok(E[i].endzeit >= E[i - 1].endzeit); assert.ok(E[0].beste > 64 && E[0].beste < 74, 'Rundenzeit ' + E[0].beste); assert.ok(E.every(w => !w.a.kaputt), 'keiner beschädigt'); assert.ok(E[0].zeiten.length === 2);
  const a = bis(mach(6), r => r.t > 24, 25), b = bis(mach(6), r => r.t > 24, 25); assert.deepEqual(a.wagen.map(w => pruefzahl(w.a.sichern())), b.wagen.map(w => pruefzahl(w.a.sichern())));
});
test('Frühstart: Wer vor dem Erlöschen losrollt, bekommt fünf Sekunden', () => {
  const gas = { ...eingabe(), gas: 1 }, bremse = { ...eingabe(), bremse: 1 }, frueh = bis(mach(3, {}, { 2: { spieler: 0 } }), r => r.phase === 'rennen' && r.t > r.gruen + 1, 20, [gas]), brav = mach(3, {}, { 2: { spieler: 0 } }); while (brav.phase !== 'rennen' || brav.t < brav.gruen + 1) brav.schritt([brav.phase === 'rennen' ? gas : bremse]); assert.equal(frueh.wagen[2].offen, 5); assert.ok(sagte(frueh, 'Frühstart')); assert.equal(brav.wagen[2].offen, 0); assert.ok(brav.wagen[2].a.vor > 5);
});
test('Boxenstopp: hält am eigenen Platz, wechselt die Reifen, fährt höchstens 80 und sitzt Strafen ab', () => {
  const R = bis(mach(2, { runden: 3 }), r => r.wagen[0].runde >= 0 && r.wagen[0].s > 2000, 60), w = R.wagen[0]; w.wunsch = { mischung: 1 }; w.offen = 5; let v = 0, ort = null, steht = 0; while (w.stopps === 0 || w.box) { R.schritt(); const r = S.rel(w.s); if (w.box && r > S.box.tempo[0] + 3 && r < S.box.tempo[1]) v = Math.max(v, w.a.kmh); if (w.box === 2) { ort = r - w.a.d.lf; steht += 1 / 500; } assert.ok(R.t < 140, 'kommt wieder heraus'); }
  assert.ok(v < 80.5 && v > 74, 'Tempo ' + v); assert.ok(Math.abs(ort - R.haltFuer(w)) < .6, 'Halt ' + ort); assert.equal(w.mischung, 1); assert.ok(steht > 7 && steht < 16, 'Standzeit ' + steht); assert.equal(w.offen, 0); assert.ok(!w.a.kaputt);
});
test('Safety Car: sammelt das Feld ein und gibt es wieder frei', () => {
  const R = bis(mach(5, { runden: 9 }), r => r.wagen[0].runde >= 0 && r.wagen[0].s > 1500, 60), w = R.wagen[4]; w.a.stelle(w.s, 1, 1, 1); w.a.bruch[0] = w.a.bruch[2] = 7; bis(R, r => r.lage === 'sc', R.t + 10); assert.equal(R.lage, 'sc'); bis(R, r => r.sc?.phase === 'heim', R.t + 260); const D = R.reihe.filter(x => !x.aus).map(x => x.weg); assert.ok(D[0] - D[3] < 150, 'Schlange ' + (D[0] - D[3])); const folge = R.reihe.map(x => x.i).join(); bis(R, r => r.lage === null, R.t + 120); assert.equal(R.lage, null); assert.equal(R.reihe.map(x => x.i).join(), folge, 'niemand überholt'); assert.ok(R.wagen[4].geborgen);
});
