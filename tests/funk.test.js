import test from 'node:test'; import assert from 'node:assert/strict';
import { FUNK, GRUND, REIFEN } from '../src/spiel/funktexte.js'; import { Funk, Ingenieur, W, MENGEN, ruhigIm } from '../src/spiel/funk.js'; import { mischung, ausSicht, doppler, laut } from '../src/spiel/raumklang.js';
import { Rennen } from '../src/kern/rennen.js'; import { Strecke, WERKSKURS } from '../src/kern/strecke.js'; import { ideallinie } from '../src/kern/fahrer.js'; import { fahrer, spritFuer } from '../src/kern/feld.js'; import { ROHLING } from '../src/kern/daten.js'; import { Gummi } from '../src/kern/gummi.js'; import { koennenAus } from '../src/kern/wochenende.js';

test('Jeder Funkspruch hat mehrere Fassungen, beide Sprachen und dieselben Platzhalter', () => {
  for (const [k, [prio, ruhe, frist, S]] of Object.entries(FUNK)) {
    assert.ok(prio >= 0 && prio <= 3 && ruhe >= 0 && frist > 0, k); assert.ok(S.length >= 2, `${k}: nur ${S.length}`); const alle = new Set();
    for (const s of S) { assert.equal(s.length, 2, k); const [de, en] = s, P = t => (t.match(/\{\w\}/g) || []).sort().join(); assert.equal(P(de), P(en), `${k}: ${de}`); assert.ok(de.length < 110 && en.length < 110, `${k}: zu lang`); assert.ok(/[.!?]$/.test(de) && /[.!?]$/.test(en), k); assert.ok(!/[—–]/.test(de + en), k); assert.ok(!alle.has(de), k); alle.add(de); }
  }
  for (const k of ['vorn', 'hinten', 'gewonnen', 'verloren', 'druck', 'lob']) assert.ok(FUNK[k][3].length >= 4, k); assert.equal(REIFEN.de.length, 7); assert.equal(REIFEN.en.length, 7); assert.ok(GRUND.Frühstart);
});
test('Zahlen in Worten: Zeit, Abstand, Runden, Minuten', () => {
  assert.deepEqual(W.zeit(69.412), [['1:09,4', '1 null 9 Komma 4'], ['1:09.4', '1 oh 9 point 4']]); assert.equal(W.zeit(59.97)[0][0], '1:00,0'); assert.deepEqual(W.luft(1.34), ['1,3 Sekunden', '1.3 seconds']); assert.equal(W.luft(1.02)[0], 'eine Sekunde'); assert.equal(W.luft(14.4)[0], '14 Sekunden'); assert.equal(W.runden(1)[0], 'eine Runde'); assert.equal(W.inRunden(1)[0], 'einer Runde'); assert.equal(W.dauer(118)[0], '2 Minuten'); assert.equal(W.dauer(34)[0], '30 Sekunden'); assert.equal(W.name('Anselm Kieferle')[0], 'Kieferle'); assert.equal(W.grund('Kollision mit Anselm Kieferle')[1], 'causing a collision with Anselm Kieferle');
});
test('Wichtiges unterbricht, Unwichtiges wartet auf die Gerade und verfällt', () => {
  const f = new Funk({ zufall: () => .5 }); assert.ok(f.ruf('vorn', { a: W.name('A B'), l: W.luft(2) })); assert.equal(f.takt(10, false), null, 'in der Kurve ist Ruhe'); const a = f.takt(11, true); assert.equal(a.name, 'vorn'); f.ruf('letzte', { p: W.platz(3) }); assert.equal(f.takt(11.5, true), null, 'Wichtigkeit 2 wartet, bis der Satz fertig ist'); f.ruf('sc'); const b = f.takt(12, false); assert.equal(b.name, 'sc'); assert.ok(b.unterbricht); f.fertig(15); const c = f.takt(16, false); assert.equal(c.name, 'letzte'); f.fertig(18); f.ruf('hinten', { a: W.name('A B'), l: W.luft(2) }); assert.equal(f.takt(40, true), null, 'zu alt, fällt weg');
});
test('Stimmt die Lage nicht mehr, wird die Meldung nicht gesprochen', () => { const f = new Funk(); let platz = 5; f.ruf('gewonnen', () => platz === 5 ? { a: W.name('A B'), p: W.platz(5) } : null); platz = 6; assert.equal(f.takt(20, true), null); assert.equal(f.warte.length, 0); });
test('Kein Satz kommt zweimal kurz hintereinander, auch nicht nach dem Speichern', () => {
  for (const k in FUNK) { const n = FUNK[k][3].length, merk = {}; let vor = []; for (let i = 0; i < 40; i++) { const f = new Funk({ merk: JSON.parse(JSON.stringify(merk)) }), x = f.waehle(k); merk[k] = f.merk[k]; assert.ok(!vor.slice(-Math.max(1, Math.min(n - 1, Math.floor(n * .6)))).includes(x), `${k}: ${x} nach ${vor.slice(-3)}`); vor.push(x); } assert.ok(new Set(vor).size === n, k + ': alle Fassungen kommen dran'); }
});
test('Menge: Aus ist still, Nur Wichtiges lässt Geplauder weg, Funkstille auch', () => {
  assert.equal(MENGEN.length, 4); const aus = new Funk({ menge: 0 }); assert.ok(!aus.ruf('sc')); const w = new Funk({ menge: 1 }); assert.ok(!w.ruf('vorn')); assert.ok(w.ruf('regenJetzt')); const n = new Funk({ menge: 2 }); assert.ok(!n.ruf('lob')); n.still = true; assert.ok(!n.ruf('vorn')); assert.ok(n.ruf('gelb')); assert.ok(new Funk({ menge: 3 }).ruf('lob'));
});

/* Ein kurzes Rennen mit Regen: Jede Meldung wird mit dem echten Stand verglichen */
const S = new Strecke(WERKSKURS), L = ideallinie(S);
function renne(o) {
  const T = Array.from({ length: o.n }, (_, i) => { const f = fahrer(i, 55); return { ...f, art: i ? f.art : { ...f.art, koennen: koennenAus(o.st, 0) }, daten: ROHLING, spieler: -1, mischung: 3, sprit: spritFuer(o.runden), platz: i ? (i <= o.platz ? i - 1 : i) : o.platz }; }); const R = new Rennen({ S, L, gummi: new Gummi(S, L, 1), grad: { luft: 25, boden: 35 }, wetter: o.lage ? { lage: o.lage } : null, art: 'rennen', runden: o.runden, saat: o.saat, eile: 3, regeln: { sc: true, rot: false, defekte: 0 }, teilnehmer: T }), ich = R.wagen[0], F = new Funk({ menge: 3, zufall: () => .4 }), I = new Ingenieur(F), l = []; let redet = 0;
  while (R.phase !== 'ende' && R.t < o.lang) { for (let i = 0; i < 100; i++) R.schritt(); I.schau(R, ich, {}, .2); if (redet && R.t > redet) { redet = 0; F.fertig(R.t); } const m = F.takt(R.t, ruhigIm(ich.a)); if (m) { redet = R.t + m.dauer; l.push({ ...m, rang: ich.rang, lage: R.lage, phase: R.phase, regnet: R.regnet, runde: ich.runde, wunsch: !!ich.wunsch, box: ich.box, luft: ich.luft, h: R.reihe[ich.rang]?.luft }); } } return { R, ich, l };
}
test('Im Rennen passt jede Meldung zur Lage', () => {
  const { R, ich, l } = renne({ n: 6, platz: 3, runden: 4, st: 75, saat: 5, lage: 'wechsel', lang: 420 }); assert.ok(l.length >= 8, 'nur ' + l.length); assert.equal(l[0].phase, 'platz'); const dauer = R.t / 60; assert.ok(l.length / dauer < 7, `${(l.length / dauer).toFixed(1)} je Minute`);
  for (const m of l) { const P = m.text[0].match(/Platz (\d+)/); if (P && !['geschenkt', 'team', 'gegnerAus'].includes(m.name)) assert.equal(+P[1], m.rang, `${m.name}: ${m.text[0]}`); if (/^vorn/.test(m.name) && m.phase !== 'platz' && !/Start/.test(m.name)) assert.ok(m.text[0].includes(W.luft(m.luft)[0]) || m.text[0].includes(W.luft(m.luft)[0].replace(/^e/, 'E')), m.text[0]); if (m.name === 'regenJetzt') assert.ok(m.regnet); if (m.name === 'regenEnde') assert.ok(!m.regnet); if (m.name === 'sc' || m.name === 'vsc') assert.equal(m.lage, m.name); if (m.name === 'boxOk') assert.ok(m.wunsch); if (m.name === 'letzte') assert.equal(m.runde, 3); assert.ok(!/\{|undefined|NaN/.test(m.text.join() + m.laut.join()), m.text[0]); }
  for (let i = 1; i < l.length; i++) { assert.ok(l[i].t > l[i - 1].t); assert.notEqual(l[i].text[0], l[i - 1].text[0]); if (l[i].prio < 2) assert.ok(l[i].t - l[i - 1].t > 3.9, 'zu dicht'); } const oft = {}; for (const m of l) oft[m.text[0]] = (oft[m.text[0]] || 0) + 1; assert.ok(Math.max(...Object.values(oft)) <= 2, JSON.stringify(oft)); if (ich.ziel !== null) assert.ok(l.some(m => ['sieg', 'podium', 'punkte', 'ziel'].includes(m.name)));
});
test('Rennen endet auch, wenn alle ausgeschieden sind', () => { const T = [0, 1].map(i => ({ ...fahrer(i, 50), daten: ROHLING, spieler: -1, mischung: 3, sprit: 5, platz: i })), R = new Rennen({ S, L, gummi: new Gummi(S, L, 1), art: 'rennen', runden: 3, saat: 1, teilnehmer: T }); while (R.phase !== 'rennen') R.schritt(); for (const w of R.wagen) w.aus = 'Test'; for (let i = 0; i < 2000 && R.phase !== 'ende'; i++) R.schritt(); assert.equal(R.phase, 'ende'); });
test('Runde 1 zählt ab dem Startsignal', () => { const T = [0, 1].map(i => ({ ...fahrer(i, 50), daten: ROHLING, spieler: -1, mischung: 3, sprit: 5, platz: i })), R = new Rennen({ S, L, gummi: new Gummi(S, L, 1), art: 'rennen', runden: 3, saat: 1, teilnehmer: T }); while (R.wagen[1].runde < 0 || R.phase !== 'rennen') R.schritt(); assert.ok(Math.abs(R.wagen[1].t0 - R.gruen0) < 1e-9); });

test('Raumklang: Richtung, Doppler, Entfernung und Klangmischung', () => {
  const H = { auge: [0, 1, 0], ziel: [10, 1, 0], v: [0, 0, 0] }; let q = ausSicht(H, [0, 1, 5]); assert.ok(q[0] > 4.9 && Math.abs(q[2]) < 1e-9, 'z rechts bei Blick nach x'); q = ausSicht(H, [20, 1, 0]); assert.ok(q[2] < -19, 'vorne ist negativ');
  assert.ok(Math.abs(doppler(H, [100, 1, 0], [-83, 0, 0]) - 343 / 260) < 1e-9, 'kommt näher: höher'); assert.ok(doppler(H, [100, 1, 0], [83, 0, 0]) < .81); assert.equal(doppler({ ...H, v: [50, 0, 0] }, [100, 1, 0], [50, 0, 0]), 1, 'gleich schnell: kein Doppler'); assert.ok(laut(5) > 2.2 * laut(20) && laut(300) < .03);
  for (const n of [3000, 5600, 7000, 8600, 10000, 12500]) { const g = mischung(n, 1), s = g.reduce((a, b) => a + b * b, 0); assert.ok(Math.abs(s - 1) < 1e-9, n + ''); } assert.ok(mischung(9000, 0)[3] > .5 && mischung(9000, 0)[1] === 0);
});
