/* Wetter: Wasser auf der Strecke, Regenreifen, Umstieg, abtrocknende Linie.
   Quellen: Pirelli (85 l/s für den Regenreifen bei 300 km/h, 118 % der trockenen Rundenzeit beim Umstieg vom Intermediate auf den Regenreifen), Gallaway (Wassertiefe wächst mit Regenstärke hoch 0,56), NASA-Faustformel fürs Aufschwimmen */
import test from 'node:test'; import assert from 'node:assert';
import { ROHLING } from '../src/kern/daten.js'; import { Strecke, WERKSKURS } from '../src/kern/strecke.js'; import { ideallinie, runden } from '../src/kern/fahrer.js'; import { Auto } from '../src/kern/auto.js'; import { Gummi } from '../src/kern/gummi.js'; import { Rennen } from '../src/kern/rennen.js'; import { fahrerfeld } from '../src/kern/feld.js';
import { Wetter, LAGEN, haftNass, gleichstand, bewerte, rundeBei, aussicht, artVon } from '../src/kern/wetter.js';
const S = new Strecke(WERKSKURS), L = ideallinie(S), bis = (a, u, o, was) => assert.ok(a >= u && a <= o, `${was}: ${a} liegt nicht zwischen ${u} und ${o}`);
const zeit = (mischung, regen) => { const a = new Auto(ROHLING, S, { tc: 1, abs: 1 }).reifenNeu(mischung).stelle(S.laenge - 250, 0, 25, 3); a.antrieb.sprit = 20; a.gummi = new Gummi(S, L, 1).nassMachen(regen, 0); if (regen) a.grad = { luft: 20, boden: 24 }; const r = runden(a, L, 2, .93); assert.ok(r.aus < .5, 'bleibt auf der Strecke'); return r.zeit[1]; };
const rennen = (o = {}) => new Rennen({ S, L, gummi: new Gummi(S, L, 1), art: 'rennen', runden: o.runden || 4, saat: o.saat ?? 1, wetter: { lage: o.lage || 'regen', eile: o.eile }, regeln: { sc: false, rot: false, ...(o.regeln || {}) }, teilnehmer: fahrerfeld(o.n || 4, 70).map((f, i) => ({ ...f, daten: ROHLING, mischung: o.mischung ?? 3, sprit: 10, platz: i, spieler: i === 0 && o.spieler ? 0 : -1 })) });

test('Wassertiefe: mehr Regen, längerer Weg und weniger Neigung machen den Film tiefer, ungefähr wie bei Gallaway', () => {
  const e = Math.log(gleichstand(20) / gleichstand(5)) / Math.log(4); bis(e, .54, .62, 'Hochzahl der Regenstärke'); bis(gleichstand(10, .02, 6), .3, 1.4, 'Millimeter bei 10 mm/h'); assert.ok(gleichstand(10, .02, 12) > gleichstand(10, .02, 6) && gleichstand(10, .04, 6) < gleichstand(10, .02, 6));
});

test('Regen füllt die Strecke bis zum Gleichgewicht, danach läuft sie leer und trocknet', () => {
  const G = new Gummi(S, L, 1).nassMachen(0), V = new Gummi(S, L, 1).nassMachen(8); for (let i = 0; i < 50 * 1500; i++) G.wetter(.02, 8); bis(G.mittel / V.mittel, .93, 1.02, 'nach 25 Minuten so nass wie nach langem Regen'); let m = G.mittel; for (let k = 0; k < 4; k++) { for (let i = 0; i < 50 * 60; i++) G.wetter(.02, 0); assert.ok(G.mittel < m); m = G.mittel; } for (let i = 0; i < 50 * 1800; i++) G.wetter(.04, 0); assert.ok(G.mittel < .06, 'nach einer Stunde fast trocken: ' + G.mittel); assert.ok(G.gummi.every(g => g >= 0) && V.gummi.reduce((a, b) => a + b) < new Gummi(S, L, 1).gummi.reduce((a, b) => a + b) * .7, 'Regen wäscht Gummi weg');
});

test('Wo gefahren wird, trocknet es zuerst: Die Linie ist vor dem Rest trocken', () => {
  const G = new Gummi(S, L, 1).nassMachen(5, 3); for (let r = 0; r < 60; r++) { for (let j = 0; j < L.M; j++) for (const d of [-.8, .8]) G.fahre(j * L.ds, L.n[j] + d, L.ds, 0, 1); for (let i = 0; i < 2000; i++) G.wetter(.002, 0); } G.messe(); let da = 0, neben = 0, n = 0; for (let j = 0; j < L.M; j += 5) { const q = L.n[j] > 0 ? L.n[j] - 4 : L.n[j] + 4; da += G.tiefe(j * L.ds, L.n[j] + .8); neben += G.tiefe(j * L.ds, q); n++; } assert.ok(da < neben * .5, `Linie ${da / n} mm, daneben ${neben / n} mm`);
});

test('Aufschwimmen: Der glatte Reifen verliert bei tiefem Wasser über rund 140 km/h fast alles, der Regenreifen verdrängt es', () => {
  assert.equal(haftNass(0, 0, 80), 1); assert.ok(haftNass(0, 1, 20) > .4 && haftNass(0, 1, 60) < .3, 'glatt'); assert.ok(haftNass(2, 1.5, 83) > .8, '300 km/h bei 1,5 mm mit Regenreifen'); assert.ok(haftNass(2, 1.5, 83, .1) < haftNass(2, 1.5, 83, 1), 'abgefahrenes Profil schluckt weniger'); for (const a of [0, 1, 2]) for (let w = .05; w < 3; w += .1) assert.ok(haftNass(a, w, 60) <= haftNass(a, w - .05, 60) + 1e-12);
});

test('Umstieg zur richtigen Zeit: glatt auf Intermediate bei 105 bis 113 %, Intermediate auf Regenreifen bei 113 bis 121 % der trockenen Rundenzeit', () => {
  const T = zeit(3, 0), kreuz = (a, b, A) => { let alt = null; for (const r of A) { const x = zeit(a, r), y = zeit(b, r); if (alt && alt[0] < alt[1] && x >= y) { const f = (alt[1] - alt[0]) / (alt[1] - alt[0] + x - y); return (alt[0] + (x - alt[0]) * f) / T; } alt = [x, y]; } return null; };
  assert.ok(zeit(5, 0) > T * 1.04, 'im Trockenen ist der Intermediate langsam'); bis(kreuz(3, 5, [.08, .5]), 1.05, 1.13, 'glatt gegen Intermediate'); bis(kreuz(5, 6, [2.5, 12]), 1.13, 1.21, 'Intermediate gegen Regenreifen');
});

test('Die Schätzung der Gegner passt zu gefahrenen Zeiten', () => {
  const T = zeit(3, 0); for (const [m, r] of [[3, .4], [5, 3], [6, 10]]) { const G = new Gummi(S, L, 1).nassMachen(r), g = rundeBei(bewerte(artVon(m), G.linieW)); bis(g / (zeit(m, r) / T), .95, 1.05, `Mischung ${m} bei ${r} mm/h`); }
});

test('Wetterlagen: gleiche Saat, gleicher Verlauf; das Radar sieht Regen kommen und wird nach hinten unsicher', () => {
  for (const lage of Object.keys(LAGEN)) for (let s = 1; s < 12; s++) { const a = new Wetter({ lage, saat: s, dauer: 600 }), b = new Wetter({ lage, saat: s, dauer: 600 }); for (let t = 0; t < 700; t += 23) { assert.equal(a.regen(t), b.regen(t)); bis(a.regen(t), 0, 40, 'mm/h'); bis(a.wolken(t), 0, 1, 'Wolken'); } for (const [d, p, r] of a.vorschau(60)) { assert.ok(d > 0 && r >= 0); bis(p, 0, 1, 'Risiko'); } }
  assert.equal(new Wetter({ lage: 'trocken' }).regen(100), 0); const w = [...Array(30)].map((_, s) => new Wetter({ lage: 'wechsel', saat: s, dauer: 900 })); assert.ok(w.every(x => { let nass = x.start > 0, tr = false; for (let t = 0; t < 900; t += 10) if (x.regen(t) > 1) nass = true; else if (x.regen(t) === 0) tr = true; return nass && tr; }), 'wechselhaft heißt: nass und trocken'); const k = aussicht(w[0], 0, 0, 5); assert.equal(k.length, 5);
});

test('Rennen bei Regen: Alle starten auf passenden Reifen, wechseln bei wechselhaftem Wetter und kommen ins Ziel', () => {
  const R = rennen({ lage: 'wechsel', saat: 14, runden: 5, n: 6 }); assert.equal(R.regen, 0); assert.ok(R.wagen.every(w => w.mischung < 5), 'trocken beginnt auf glatten Reifen'); let n = 0; while (R.phase !== 'ende' && n++ < 500 * 640) R.schritt(); assert.equal(R.phase, 'ende'); assert.ok(R.wagen.filter(w => w.saetze.some(m => m > 4)).length >= 5, 'fast alle holen Regenreifen: ' + R.wagen.map(w => w.saetze.join('')).join(' ')); assert.ok(R.wagen.filter(w => w.ziel !== null).length >= 5, 'fast alle kommen an'); assert.ok(R.meldungen.length > 3);
});

test('Nasser Start auf Intermediates, die Überholhilfe ist gesperrt und nur der Frontflügel klappt', () => {
  const R = rennen({ lage: 'regen', saat: 3 }); assert.ok(R.wagen.every(w => w.mischung > 4)); for (let i = 0; i < 500 * 25; i++) R.schritt(); assert.ok(R.nass && R.wagen.every(w => w.a.nurVorn && !w.F.darf && w.a.flach[1] === 0)); assert.ok(R.grad.boden < 28, 'der Asphalt kühlt aus');
  const P = rennen({ lage: 'regen', regeln: { zweiMischungen: true } }); assert.ok(P.wagen.every(w => !P.pflichtFehlt(w)), 'mit Regenreifen keine Pflicht zu zwei Mischungen'); assert.ok(rennen({ lage: 'trocken', regeln: { zweiMischungen: true } }).wagen.every((w, i, A) => rennen({ lage: 'trocken', regeln: { zweiMischungen: true } }).pflichtFehlt(w)));
});

test('Zurückspulen bei Regen: Wasser und Wetter kommen mit zurück, danach geht es praktisch gleich weiter', () => {
  const R = rennen({ lage: 'wechsel', saat: 2, n: 3 }), G = R.o.gummi, wasser = () => G.wasser.reduce((a, b) => a + b, 0); for (let i = 0; i < 500 * 14; i++) R.schritt(); const p = R.sichern(), w = wasser(), m = G.mittel; for (let i = 0; i < 2500; i++) R.schritt(); const wo = R.wagen.map(x => x.weg); assert.notEqual(wasser(), w); R.laden(p); assert.equal(wasser(), w); assert.equal(G.mittel, m); for (let i = 0; i < 2500; i++) R.schritt(); R.wagen.forEach((x, i) => bis(Math.abs(x.weg - wo[i]), 0, 1.5, 'Meter Unterschied nach fünf Sekunden'));
});
