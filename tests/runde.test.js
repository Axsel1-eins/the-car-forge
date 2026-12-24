// Ganze Runden mit dem Autopiloten
import test from 'node:test'; import assert from 'node:assert';
import { Auto, pruefzahl } from '../src/kern/auto.js'; import { ROHLING } from '../src/kern/daten.js'; import { Strecke, WERKSKURS } from '../src/kern/strecke.js'; import { ideallinie, runden } from '../src/kern/fahrer.js';
const S = new Strecke(WERKSKURS), L = ideallinie(S), los = (mut, n) => { const a = new Auto(ROHLING, S, { tc: 1, abs: 1 }).stelle(S.laenge - 250, 0, 60, 5); S.boden(a.k.p[0], a.k.p[2], a.raeder[0].boden); return [runden(a, L, n, mut), a]; };

test('Drei Runden auf dem Werkskurs: bleibt auf der Strecke, schnell, und zweimal gefahren kommt genau dasselbe heraus', () => {
  const [r, a] = los(.9, 3), [q, b] = los(.9, 3); console.log('# Runden', r.zeit.map(z => z.toFixed(3)).join(' '), 'Spitze', r.max.toFixed(0)); assert.equal(r.aus, 0); assert.ok(r.zeit[1] > 60 && r.zeit[1] < 75, r.zeit[1]); assert.ok(r.max > 310 && r.max < 350, r.max); assert.deepEqual(r.zeit, q.zeit); assert.equal(pruefzahl(a.sichern()), pruefzahl(b.sichern()));
});
test('Mehr Mut heißt schnellere Runden', () => { const [a] = los(.8, 2), [b] = los(.9, 2); assert.ok(b.zeit[1] < a.zeit[1] - 1, b.zeit[1] + ' statt ' + a.zeit[1]); });
