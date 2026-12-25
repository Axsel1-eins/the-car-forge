// Reglement: Das Grundauto und alle Vorlagen sind erlaubt, jede Überschreitung wird gefunden und in ganzen Sätzen erklärt
import test from 'node:test'; import assert from 'node:assert';
import { ROHLING } from '../src/kern/daten.js'; import { mitWinkel } from '../src/kern/form.js'; import { wagenDaten } from '../src/kern/teile.js'; import { frisch, klemme, vorlage, autoVorlage, VORLAGEN, AUTOS } from '../src/kern/entwurf.js'; import { REGELN, abnahme, verstoesse, ausKasten } from '../src/kern/regeln.js'; import { einstellen, grundSetup } from '../src/kern/setup.js';
const W = E => wagenDaten(E, ROHLING, ROHLING.luftfeld, ROHLING.last), nein = (E, w = W(E)) => verstoesse(E, w), mit = f => { const E = frisch(); f(E); return klemme(E); };

test('Grundauto und jede Vorlage bestehen die Abnahme', () => {
  const A = abnahme(frisch(), W(frisch())); assert.ok(A.length >= 13 && A.every(p => p.ok && !p.text && p.ist && p.soll)); AUTOS.forEach((a, i) => assert.deepStrictEqual(nein(autoVorlage(i)).map(p => p.text), [], a[0])); for (const [t, L] of Object.entries(VORLAGEN)) L.forEach((v, i) => assert.deepStrictEqual(nein(vorlage(frisch(), t, i)).map(p => p.text), [], t + ' ' + v[0]));
});
test('Jeder Verstoß wird einzeln gefunden und sagt, was zu tun ist', () => {
  const faelle = [['kasten', 'vorn', E => E.vorn.blaetter[2].forEach(s => { s[2] += .04; }), /ragt \d+ mm nach oben.*tiefer/], ['kasten', 'heck', E => E.heck.blaetter[2].forEach(s => { s[1] -= .06; s[3] += .07; }), /nach hinten.*nach vorne/], ['test', 'vorn', E => { E.vorn.bau.stoff = 'gfk'; }, /1000 Newton.*dickere Wand/], ['diffusor', 'boden', E => { E.boden.hoehe = .2; }, /200 mm.*flacher/], ['sturz', 'lenkerV', E => { E.lenkerV.sturz = -4; }, /Reifenhersteller/], ['achseH', 'auto', E => { E.vorn.bau.wand = .004; E.ballast = 1.3; }, /Hinterachse.*nach hinten/], ['kosten', 'auto', E => { for (const t of ['vorn', 'heck', 'boden']) E[t].bau.stoff = 'cfkSteif'; }, /sparen/]];
  for (const [id, teil, f, satz] of faelle) { const p = nein(mit(f)).find(p => p.id === id && p.teil === teil); assert.ok(p, id + ' ' + teil); assert.match(p.text, satz); assert.ok(p.text.endsWith('.')); }
});
test('Steiler gestellte Klappen zählen mit, und das Setup darf das Auto nicht zu tief legen', () => {
  const g = Math.PI / 180, E = w => mitWinkel(w * g, 0, frisch()); assert.equal(nein(E(2)).length, 0); assert.ok(ausKasten(E(6), ROHLING, 'vorn')[2].ueber > .005); assert.ok(nein(E(6)).some(p => p.id === 'kasten' && p.teil === 'vorn')); const w = W(frisch()), t = { ...w, d: einstellen(w.d, { ...grundSetup(), hoeheV: 28 }) }; assert.equal(verstoesse(frisch(), t).length, 0); assert.ok(verstoesse(frisch(), t, { ...REGELN, luft: .03 }).some(p => p.id === 'hoehe'));
});
