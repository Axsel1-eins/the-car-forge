/* Herausforderungen: Aufgaben, Wetter und Medaillen passen zueinander */
import test from 'node:test'; import assert from 'node:assert/strict';
import { SZENARIEN, szenWoche, szenWahl, medaille } from '../src/spiel/szenarien.js'; import * as W from '../src/kern/wochenende.js'; import { LAGEN } from '../src/kern/wetter.js'; import { MISCHUNGEN } from '../src/kern/daten.js'; import { spritFuer } from '../src/kern/feld.js';
test('Jede Herausforderung lässt sich aufbauen, Ziele werden von Gold zu Bronze leichter', () => {
  assert.ok(SZENARIEN.length >= 10); assert.equal(new Set(SZENARIEN.map(s => s.k)).size, SZENARIEN.length);
  for (const s of SZENARIEN) { const w = szenWoche(s), x = W.sitzung(w), [g, i, b] = s.ziele; assert.ok(g < i && i < b && b < s.n, s.name); assert.ok(!s.lage || LAGEN[s.lage], s.name); assert.ok(x.art === 'quali' ? x.dauer > 100 : w.gitter.indexOf(0) === s.start - 1 && new Set(w.gitter).size === s.n, s.name); assert.ok(w.saetze.every(q => MISCHUNGEN[q.m]) && w.saetze.length, s.name); assert.ok(!s.sprit || s.sprit < spritFuer(s.runden) - 1.2 && s.sprit > s.runden * .85, 'knapper Tank, aber zu schaffen'); assert.equal(szenWahl(s, { box: true, rueck: 3 }).rueck, 3); }
});
test('Das Wetter hält, was der Text verspricht', () => {
  const wie = k => W.wetterDer(szenWoche(SZENARIEN.find(s => s.k === k))), R = 74;
  const h = wie('himmel'); assert.equal(h.regen(0), 0); assert.equal(h.regen(3 * R), 0); assert.ok(h.regen(5.3 * R) > 4, 'Regen kommt in der zweiten Hälfte'); assert.ok(h.vorschau(0, 6).at(-1)[1] > .4, 'das Radar kündigt ihn an');
  const s = wie('schauer'); assert.ok(s.start > 4); assert.equal(s.regen(4 * R), 0); const r = wie('regen'); for (let t = 0; t < 8 * R; t += 20) assert.ok(r.regen(t) > 1.5); assert.ok(wie('flut').regen(100) > 9); assert.equal(wie('jagd'), null);
});
test('Medaillen: Platz entscheidet, Ausfall zählt nicht', () => { const s = { ziele: [1, 3, 6] }; assert.deepEqual([1, 2, 3, 6, 7].map(p => medaille(s, p)), [1, 2, 2, 3, 0]); assert.equal(medaille(s, 1, false), 0); });
