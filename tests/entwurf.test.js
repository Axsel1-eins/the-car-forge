// Entwürfe: speichern und teilen ohne Verlust, fremde Daten werden entschärft, die Prüfung findet echte Baufehler
import test from 'node:test'; import assert from 'node:assert';
import { ENTWURF } from '../src/kern/form.js'; import { ROHLING } from '../src/kern/daten.js'; import { frisch, klemme, unterschied, ausUnterschied, pruefe, vorlage, autoVorlage, VORLAGEN, AUTOS, spurRuhig, gleich, grenze } from '../src/kern/entwurf.js';

test('Grundauto: keine Abweichung, keine Beanstandung, liegt überall in den Grenzen', () => {
  assert.strictEqual(unterschied(frisch()), null); assert.deepStrictEqual(ausUnterschied(null), frisch()); assert.deepStrictEqual(pruefe(frisch(), ROHLING), []);
  const lauf = (v, weg) => { if (v && typeof v === 'object') { for (const k of Object.keys(v)) if (k !== 'klappe' && k !== 'winkel') lauf(v[k], [...weg, Array.isArray(v) ? +k : k]); } else if (typeof v === 'number') { const g = grenze(weg); assert.ok(g[0] <= v && v <= g[1], weg.join('.') + ' ' + v + ' ' + g); } }; lauf(ENTWURF, []);
  for (const p of ['vorn', 'heck']) for (const k of ['a', 'b']) ENTWURF[p].klappe[k].forEach((v, i) => assert.ok(Math.abs(v - frisch()[p].klappe[k][i]) < 1e-12));
});
test('Speichern und Laden ergibt genau denselben Entwurf, auch über Text', () => {
  for (const E of [...AUTOS.keys()].map(autoVorlage)) { const F = ausUnterschied(JSON.parse(JSON.stringify(unterschied(E)))); assert.deepStrictEqual(F, E); assert.ok(gleich(E, F)); } const E = frisch(); E.lenkerV.ua[1] += .01; E.vorn.blaetter[1][0][1] -= .02; const F = klemme(E); assert.ok(Math.abs(F.vorn.klappe.a[0] - ENTWURF.vorn.klappe.a[0] + .02) < 1e-9, 'Drehachse wandert mit der Klappe'); assert.ok(!gleich(F, frisch()));
});
test('Fremde Daten: Unsinn, riesige Zahlen und unbekannte Felder richten nichts an', () => {
  for (const u of [null, 5, 'x', [], { vorn: 7 }, { vorn: { blaetter: 'nein' } }, { unbekannt: 1, boden: { hoehe: NaN, breit: 'breit', bau: { stoff: 'gold' } } }, JSON.parse('{"__proto__":{"boese":1},"vorn":{"bau":{"stoff":"__proto__","wand":-5}},"constructor":{"prototype":{"x":1}}}')]) { const E = ausUnterschied(u); assert.ok(E.vorn.bau.stoff === 'cfk' && E.boden.bau.stoff === 'cfk' && !('unbekannt' in E) && E.boese === undefined); assert.strictEqual({}.boese, undefined); }
  const E = ausUnterschied({ vorn: { bau: { wand: 99 }, blaetter: { 0: { 0: { 3: 1e9 } } } }, lenkerV: { ua: { 1: -50 } }, ballast: 77 }); assert.strictEqual(E.vorn.bau.wand, .008); assert.strictEqual(E.vorn.blaetter[0][0][3], .34); assert.ok(E.lenkerV.ua[1] > .1); assert.strictEqual(E.ballast, 1.3);
});
test('Alle Vorlagen lassen sich bauen und ändern nur ihr Teil', () => {
  for (const teil in VORLAGEN) VORLAGEN[teil].forEach((v, i) => { const E = vorlage(frisch(), teil, i); assert.deepStrictEqual(pruefe(E, ROHLING).filter(m => m.nein), [], v[0]); const u = unterschied(E); assert.ok(i ? Object.keys(u).join() === teil : u === null, teil + ' ' + v[0]); });
});
test('Prüfung: berührende Klappen, zu kurze Lenker und mitlenkende Räder werden erkannt', () => {
  const E = frisch(); for (const s of E.vorn.blaetter[1]) s[2] -= .015; assert.ok(pruefe(E, ROHLING).some(m => m.nein && m.teil === 'vorn')); const F = frisch(); F.lenkerV.uv[1] += .03; F.lenkerV.uh[1] += .03; const m = pruefe(F, ROHLING); assert.ok(m.some(x => x.teil === 'lenkerV' && !x.nein && /dreht sich/.test(x.text)), JSON.stringify(m)); F.lenkerV.si = spurRuhig(F.lenkerV, 'lenkerV', ROHLING); assert.deepStrictEqual(pruefe(F, ROHLING), [], 'mit passender Spurstange ruhig');
});
