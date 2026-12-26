import test from 'node:test'; import assert from 'node:assert/strict';
import { REIHE, STRECKEN, streckeVon, gradFuer, plan } from '../src/kern/strecken.js'; import { ideallinie, runden } from '../src/kern/fahrer.js'; import { Auto } from '../src/kern/auto.js'; import { ROHLING } from '../src/kern/daten.js'; import { spritFuer } from '../src/kern/feld.js'; import { volleRunden, rundenAuf, neuesWochenende, reifenEile } from '../src/kern/wochenende.js';
const ALLE = REIHE.flatMap(k => [k, k + '-r']);

test('Jede Strecke schließt sich, hat Platz für Start und Box und kommt sich selbst nicht zu nahe', () => {
  for (const id of ALLE) { const S = streckeVon(id), e = S.ecken; assert.ok(S.fehler < .01, id); assert.ok(S.laenge > 4000 && S.laenge < 6000, `${id}: ${S.laenge}`); assert.ok(e[0].s0 * S.ds > S.box.aus[1] + 40, id + ': erste Kurve zu früh'); assert.ok(Math.abs(S.laenge - e.at(-1).s1 * S.ds - 260) < 2, id); for (let s = -258; s < 305; s += 6) assert.ok(Math.abs(S.punkt(s).k) < 1e-4, id + ' an der Box nicht gerade'); assert.ok(e.every(k => k.name && k.r >= 20), id);
    let nah = 1e9, steil = 0; for (let i = 0; i < S.N; i += 7) for (let j = i + 230; j < S.N && S.N - j + i > 230; j += 7) nah = Math.min(nah, Math.hypot(S.x[i] - S.x[j], S.z[i] - S.z[j])); for (const d of S.dy) steil = Math.max(steil, Math.abs(d)); assert.ok(nah > 75, `${id}: ${nah.toFixed(0)} m`); assert.ok(steil < .08, id); assert.ok(S.zonen.length >= 3, id); }
});
test('Rückwärts ist dieselbe Strecke andersherum: gleiche Länge, gleiche Kurven in umgekehrter Folge, gleiche Höhen', () => {
  for (const k of REIHE) { const S = streckeVon(k), R = streckeVon(k + '-r'), A = S.teile[0].l; assert.ok(Math.abs(S.laenge - R.laenge) < .5, k); assert.deepEqual(R.ecken.map(e => e.name), S.ecken.map(e => e.name).reverse()); assert.ok(R.ecken.every((e, i) => Math.abs(e.grad + S.ecken.at(-1 - i).grad) < 1e-9)); for (const s of [0, 700, 1500, 2300, 3100, 3900]) { const p = R.punkt(s), q = S.punkt(A - 260 - s); assert.ok(Math.abs(p.y - q.y) < .15, `${k} ${s}: ${p.y} ${q.y}`); assert.ok(Math.abs(Math.abs(p.k) - Math.abs(q.k)) < .004, k + s); } }
});
test('Der Autopilot fährt jede Strecke in beiden Richtungen sauber, ungefähr so schnell wie die Richtzeit', () => {
  for (const id of ALLE) { const S = streckeVon(id), L = ideallinie(S), a = new Auto(ROHLING, S, { tc: 1, abs: 1 }); a.stelle(S.laenge - 30, 0, 0, 0); const r = runden(a, L, 2, .96), t = r.zeit.at(-1); assert.ok(t > S.runde * .93 && t < S.runde * 1.1, `${id}: ${t} statt ${S.runde}`); assert.equal(r.aus, 0, id + ' neben der Strecke'); }
});
test('Richtwerte je Strecke: Sprit, volle Renndistanz, Wärme', () => {
  for (const k of REIHE) { const S = streckeVon(k), n = volleRunden(S.laenge); assert.ok(n * S.laenge > 305000 && (n - 1) * S.laenge < 305000); assert.equal(rundenAuf(72, S.laenge), n); assert.equal(rundenAuf(5, S.laenge), 5); assert.ok(spritFuer(n, true, S.plan.sprit) <= 100); assert.ok(reifenEile(n, n) === 1); assert.ok(S.plan.regen >= 0 && S.plan.regen < 1); }
  assert.deepEqual(gradFuer(streckeVon('werk'), 'nacht'), { luft: 16, boden: 18 }); assert.deepEqual(gradFuer(streckeVon('werk')), { luft: 25, boden: 35 }); assert.deepEqual(gradFuer(streckeVon('nacht')), STRECKEN.nacht.grad); assert.equal(streckeVon('gibtsnicht').kennung, 'werk'); assert.equal(plan('kap-r').rueck, true); assert.equal(neuesWochenende({ format: 'kurz', n: 10, runden: 5 }).strecke, 'werk');
});
