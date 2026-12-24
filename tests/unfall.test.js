// Unfälle: Das Auto trifft schräg, sich drehend und sich überschlagend auf Mauer und Boden. Es darf dabei nie Energie gewinnen und nie hinausfliegen.
import test from 'node:test'; import assert from 'node:assert';
import { Auto, eingabe, G } from '../src/kern/auto.js'; import { ROHLING } from '../src/kern/daten.js'; import { Strecke, WERKSKURS } from '../src/kern/strecke.js';
const S = new Strecke(WERKSKURS);
export function unfall(zuf, art) {
  const a = new Auto(ROHLING, S).stelle(zuf() * S.laenge, 0, 20 + zuf() * 70, 0), k = a.k, w = (zuf() - .5) * 3, c = Math.cos(w), n = Math.sin(w), vx = k.v[0], vz = k.v[2]; k.v[0] = vx * c - vz * n; k.v[2] = vx * n + vz * c; k.setzeDreh(art === 2 ? (zuf() - .5) * 16 : 0, art ? (zuf() - .5) * 12 : 0, art === 2 ? (zuf() - .5) * 12 : 0); if (art === 2) k.v[1] = zuf() * 4;
  const e = eingabe(), y0 = k.p[1]; let E0 = 0, mehr = 0, mauer = 0, g = 0; for (let i = 0; i < 2000; i++) { a.schritt(e); const E = k.energie() + k.m * G * (k.p[1] - y0); if (!i) E0 = E; mehr = Math.max(mehr, E / E0); mauer = Math.min(mauer, a.raeder[0].boden.mauer); g = Math.max(g, Math.hypot(...a.g)); } return { mehr, mauer, g };
}
test('90 Unfälle: kein Schwung aus dem Nichts, niemand fliegt über den Fangzaun', () => {
  let z = 4711; const zuf = () => (z = Math.imul(z ^ z >>> 15, 2246822507) + 0x9e3779b9 | 0, (z >>> 0) / 4294967296); let g = 0; for (let i = 0; i < 90; i++) { const u = unfall(zuf, i % 3); g = Math.max(g, u.g); assert.ok(u.mehr < 1.08, `Unfall ${i}: Energie mal ${u.mehr}`); assert.ok(u.mauer > -3.6, `Unfall ${i}: ${u.mauer} m hinter der Mauer`); } console.log('# stärkster Stoß', g.toFixed(0), 'g'); assert.ok(g < 170);
});
