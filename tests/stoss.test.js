import test from 'node:test'; import assert from 'node:assert/strict';
import { ROHLING } from '../src/kern/daten.js'; import { Auto, DT } from '../src/kern/auto.js'; import { Ebene } from '../src/kern/strecke.js'; import { stosse, umriss } from '../src/kern/stoss.js';
/* Zwei rollende Autos auf einer Ebene. dx, dz: Lage des zweiten, dreh: sein Winkel */
const paar = (va, vb, dx, dz, dreh = 0) => { const E = new Ebene(), wagen = (x, z, v, w) => { const a = new Auto(ROHLING, E); a.stelle(0, 0, 0, 0); a.k.p[0] = x; a.k.p[2] = z; if (w) (a.k.q = [Math.cos(w / 2), 0, Math.sin(w / 2), 0], a.k.matrix()); a.k.v[0] = v * a.k.R[0]; a.k.v[2] = v * a.k.R[6]; return a; }; return [wagen(0, 0, va, 0), wagen(dx, dz, vb, dreh)]; };
const e = q => { const v = q.k.v; return .5 * (v[0] ** 2 + v[2] ** 2); }, L = ROHLING.lf + 1.02 + ROHLING.lr + .86, AUS = { lenk: 0, gas: 0, bremse: 0, kupplung: 1 };
const lauf = (P, t, pruef) => { let tief = 0, treffer = []; for (let i = 0; i < t / DT; i++) { stosse(P[0], P[1], (a, b, v, oa, ob) => treffer.push([v, oa, ob])); pruef?.(P); P[0].schritt(AUS); P[1].schritt(AUS); } return treffer; };

test('Auffahren: Kraft wirkt auf beide gleich, der gemeinsame Schwung bleibt', () => { const P = paar(30, 20, L + .3, .1); let s = 0; for (let i = 0; i < 500; i++) { stosse(P[0], P[1]); const F = P.map(q => Array.from(q.fremd)); for (const k of [0, 2]) assert.ok(Math.abs(F[0][k] + F[1][k]) < 1e-6 * (1 + Math.abs(F[0][k])), 'Gegenkraft'); s += Math.abs(F[0][0]); P[0].schritt(AUS); P[1].schritt(AUS); } assert.ok(s > 0, 'es gab eine Berührung'); assert.ok(P[1].k.v[0] > 21, 'der Vordere wird geschoben ' + P[1].k.v[0]); assert.ok(P[0].k.v[0] < 28.5, 'der Hintere wird langsamer ' + P[0].k.v[0]); assert.ok(P[0].k.v[0] < P[1].k.v[0] + .2, 'sie trennen sich'); });

test('Stöße machen nie schneller, und kein Auto fährt durch ein anderes hindurch', () => {
  for (const [va, vb, dx, dz, w] of [[80, 0, L + 1, 0, 0], [80, 0, L + 1, .9, 0], [60, 55, 3, 2.1, .08], [50, 0, L + 1, .3, Math.PI / 2], [40, 40, L + 6, .4, Math.PI], [25, 20, 1, 2.1, .2], [70, 30, L + .5, 1.2, .3]]) {
    const P = paar(va, vb, dx, dz, w), vor = e(P[0]) + e(P[1]); let nahe = 99, max = 0; const T = lauf(P, 1, () => { nahe = Math.min(nahe, Math.hypot(P[0].k.p[0] - P[1].k.p[0], P[0].k.p[2] - P[1].k.p[2])); max = Math.max(max, e(P[0]) + e(P[1])); }); assert.ok(T.length, `Treffer bei ${va}/${vb}`); assert.ok(max < vor * 1.01 + 2, `Energie ${vor.toFixed(0)} → ${max.toFixed(0)} bei ${va}/${vb}/${w.toFixed(1)}`); assert.ok(nahe > 1.2, `ineinander: ${nahe.toFixed(2)} m bei ${va}/${vb}/${w.toFixed(1)}`); for (const q of P) assert.ok(q.k.p.every(Number.isFinite) && Math.abs(q.k.w[1]) < 14, 'Drehung ' + q.k.w[1]); }
});

test('Wer nebeneinander fährt, berührt sich nicht', () => { const P = paar(60, 60, 0, 2 * umriss(ROHLING).b + .05); assert.equal(lauf(P, .5).length, 0); });
