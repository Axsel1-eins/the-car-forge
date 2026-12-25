/* Reifen: Temperatur, Verschleiß, Druck, Mischungen und Gummi auf der Straße gegen veröffentlichte Werte.
   Quelle, wenn nicht anders genannt: West und Limebeer, „Optimal tyre management for a high-performance race car“, Vehicle System Dynamics 60 (2022) */
import test from 'node:test'; import assert from 'node:assert';
import { Reifen, haftWarm, haftAlt } from '../src/kern/reifen.js'; import { MISCHUNGEN, ROHLING, WAERME_V, WAERME_H } from '../src/kern/daten.js'; import { Auto, eingabe, DT } from '../src/kern/auto.js'; import { Strecke, WERKSKURS, Ebene } from '../src/kern/strecke.js'; import { ideallinie, runden } from '../src/kern/fahrer.js'; import { Gummi } from '../src/kern/gummi.js';
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (±${tol})`), bis = (a, u, o, was) => assert.ok(a >= u && a <= o, `${was}: ${a} liegt nicht zwischen ${u} und ${o}`), PSI = 6894.76, WEICH = MISCHUNGEN[4];
const S = new Strecke(WERKSKURS), L = ideallinie(S), schnitt = (a, f) => a.raeder.reduce((s, r) => s + f(r.reifen), 0) / 4;
/* Der Autopilot fährt; liefert Zeiten ohne die erste halbe Runde und das Auto */
const lauf = (o = {}) => { const a = new Auto(ROHLING, S, { tc: 1, abs: 1 }).reifenNeu(o.mischung ?? 3, o.druck).stelle(S.laenge - 250, 0, 60, 5); a.antrieb.sprit = 40; a.gummi = new Gummi(S, L, o.strasse ?? 1); for (const r of a.raeder) r.reifen.eile = o.eile ?? 1; S.boden(a.k.p[0], a.k.p[2], a.raeder[0].boden); const r = runden(a, L, o.runden ?? 5, o.mut ?? 1.02); return { a, zeit: r.zeit.slice(1), aus: r.aus }; };

test('Haftung je nach Temperatur und Verschleiß wie in Bild 2 der Quelle', () => {
  for (const [T, h] of [[40, .907], [60, .945], [80, .982], [90, 1], [105, 1], [120, .987], [160, .95]]) nah(haftWarm(T, WEICH.fenster), h, .004, T + ' Grad'); for (const [x, h] of [[.1, 1], [.2, .994], [.4, .982], [.6, .95], [.8, .912], [.9, .88], [1, .8]]) nah(haftAlt(x), h, .006, 'abgefahren zu ' + x); for (let x = 0; x < 1.2; x += .01) assert.ok(haftAlt(x + .01) <= haftAlt(x) + 1e-12);
});

test('Druck folgt der Temperatur wie die Vorschrift der FIA (Großbritannien und Barcelona 2026): 0,133 und 0,127 psi je Grad', () => {
  for (const [W, p, k] of [[WAERME_V, 28, .133], [WAERME_H, 26, .127], [WAERME_V, 25, .133], [WAERME_H, 24, .127]]) { const r = new Reifen(ROHLING.reifenV, W).neu(MISCHUNGEN[2], p * PSI, 70); for (const T of [20, 40, 60, 90]) { r.Tg = T; r.werte(); const soll = p + (T - 70) * k; nah(r.p / PSI / soll, 1, .06, `${p} psi bei ${T} Grad, Verhältnis zur Vorschrift`); } }
});

test('Nachgerechnete Messrunde in Barcelona (Bild 5): kühlt auf der Geraden von 100 auf 84 Grad, heizt in Kurve 3 auf rund 150', () => {
  const r = new Reifen(ROHLING.reifenH, { ...WAERME_H, D: .66, B: .38, p1: .4924, p3: 222 }).neu(WEICH, WAERME_H.pNenn, 70), los = (sek, V, Fz, Q1) => { for (let i = 0; i < sek * 500; i++) { r.reib = Q1 / .4924; r.Fx = r.Fy = 0; r.rho = Q1 > 1e4 ? .9 : .2; r.waerme(DT, Fz, V, 25, 35, 1); } }; r.To = 100; r.Tk = 128; los(650 / 85, 85, 6500, 2000); nah(r.To, 84, 6, 'Ende der Geraden'); const [q1, q2, q3, q4, q5] = r.Q; bis(q2, 3000, 8000, 'Walken'); bis(q3, 7000, 13000, 'an die Luft'); bis(q4, 500, 3000, 'an die Straße'); bis(q5, 4000, 9000, 'aus der Karkasse'); assert.equal(Math.round(q1), 2000);
  r.To = 116; los(6, 57, 7000, 30000 * .92); nah(r.To, 150, 14, 'Spitze in Kurve 3'); nah(r.Tk, 128, 3, 'die Karkasse bleibt träge');
});

test('Reibung geht nicht verloren: Leistung gleich Kraft mal Gleitgeschwindigkeit, auch beim blockierten Rad', () => {
  const r = new Reifen(ROHLING.reifenV, WAERME_V).neu(MISCHUNGEN[2], WAERME_V.pMin); for (let i = 0; i < 500; i++) r.schritt(DT, 4000, 50, -4, 48, 1); nah(r.reib / (r.Fx * -2 + r.Fy * 4), 1, .01, 'schräg und gebremst'); r.leer(); for (let i = 0; i < 500; i++) r.schritt(DT, 4000, 50, 0, 0, 1); nah(r.reib / (-r.Fx * 50), 1, .02, 'blockiert'); const vorher = r.ab; assert.ok(vorher > 0 && r.To > 100, 'wird heiß und nutzt sich ab');
  const s = new Reifen(ROHLING.reifenV, WAERME_V).neu(MISCHUNGEN[2], WAERME_V.pMin); for (let i = 0; i < 500 * 300; i++) s.schritt(DT, 2000, 0, 0, 0, 1); bis(s.To, 40, 65, 'steht: kühlt langsam ab'); assert.equal(s.ab, 0, 'steht: kein Verschleiß');
});

test('Ohne Wärmedaten haftet ein Reifen immer gleich, und mehr Druck macht ihn steifer, aber weniger griffig', () => {
  const r = new Reifen(ROHLING.reifenV); r.schritt(DT, 3000, 50, -5, 50, 1); assert.equal(r.haft, 1); const p = q => new Reifen(ROHLING.reifenV, WAERME_V).neu(MISCHUNGEN[2], q * PSI); assert.ok(p(30).haft < p(26).haft && p(30).steif > p(26).steif && p(30).cr < p(26).cr);
});

test('Mischungen: jede Stufe weicher ist 0,3 bis 1,1 s je Runde schneller (Pirelli 2019: 0,6 bis 1,0 s) und nutzt sich schneller ab', () => {
  const l = [0, 1, 2, 3, 4].map(mischung => lauf({ mischung, runden: 4 })), z = l.map(x => x.zeit[2]), ab = l.map(x => schnitt(x.a, r => r.ab)); console.log('# Runden je Mischung', z.map(x => x.toFixed(2)).join(' '), 'Abrieb in mm', ab.map(x => x.toFixed(2)).join(' ')); for (let i = 1; i < 5; i++) { bis(z[i - 1] - z[i], .3, 1.1, 'Stufe ' + i); assert.ok(ab[i] > ab[i - 1], 'Abrieb Stufe ' + i); } for (const x of l) assert.equal(x.aus, 0);
});

test('Fahrstil: Wer mehr riskiert, fährt schneller, macht die Reifen heißer und nutzt sie stärker ab', () => {
  const ruhig = lauf({ mut: .85 }), wild = lauf({ mut: 1.05 }); assert.ok(wild.zeit[3] < ruhig.zeit[3] - 1); assert.ok(schnitt(wild.a, r => r.Tk) > schnitt(ruhig.a, r => r.Tk) + 4); assert.ok(schnitt(wild.a, r => r.ab) > schnitt(ruhig.a, r => r.ab) * 1.08); assert.ok(wild.a.raeder[0].reifen.ab > ruhig.a.raeder[0].reifen.ab * 1.15, 'vorne links am deutlichsten');
});

test('Langer Lauf mit der weichsten Mischung: erst gleichmäßig, dann bricht die Zeit ein; Abrieb je Kilometer wie in der Quelle', () => {
  const x = lauf({ mischung: 4, runden: 24, mut: 1.04 }), v = x.a.raeder.map(r => r.reifen.ab), km = 23 * S.laenge / 1000; console.log('# Lauf', x.zeit.map(t => t.toFixed(1)).join(' '), 'mm', v.map(q => q.toFixed(1)).join(' ')); assert.ok(Math.abs(x.zeit[8] - x.zeit[4]) < .4, 'gleichmäßig'); assert.ok(x.zeit[22] - x.zeit[6] > .5, 'bricht ein'); for (const m of v) bis(m / km, .02, .064, 'mm je km (Quelle: 0,041 bis 0,064)'); bis((x.a.raeder[0].reifen.p + x.a.raeder[1].reifen.p) / 2 / PSI, 26, 28.5, 'warmer Druck vorne (FIA: ab 26,5 psi)');
});

test('Gummi: Die eingefahrene Linie ist griffiger als die grüne Strecke, daneben liegen Krümel, und eigene Runden machen sie besser', () => {
  const g = new Gummi(S, L, 0), e = new Gummi(S, L, 2), i = Math.floor(600 / L.ds), n = L.n[i], s = i * L.ds; assert.ok(e.haft(s, n) > g.haft(s, n) + .05); assert.ok(e.haft(s, n) > .97 && e.haft(s, n) <= 1); const k = S.ecken[2], m = (k.s0 + k.s1) / 2 * S.ds, nl = L.n[Math.floor(m / L.ds)], aussen = S.punkt(m).k > 0 ? -1 : 1; assert.ok(e.haft(m, nl + aussen * 3.8) < e.haft(m, nl) - .05, 'Krümel außen'); for (let r = 0; r < 20; r++) for (const q of [-.25, 0, .25]) g.fahre(s, n + q, 4, 1e-5); const feld = Math.floor(s / 4) * 4; assert.ok(g.haft(feld, n) > new Gummi(S, L, 0).haft(feld, n) + .025, 'gefegt');
  const gruen = lauf({ strasse: 0, runden: 7 }), voll = lauf({ strasse: 2, runden: 3 }); console.log('# grün', gruen.zeit.map(t => t.toFixed(2)).join(' '), 'viel Gummi', voll.zeit.map(t => t.toFixed(2)).join(' ')); bis(gruen.zeit[1] - voll.zeit[1], .5, 2.2, 'grün gegen eingefahren in s'); assert.ok(gruen.zeit[5] < gruen.zeit[1], 'wird mit jeder Runde besser');
});

test('Rückwärts rollend mit Vollgas: Die Kupplung bremst die Räder ab, statt sie rückwärts durchdrehen zu lassen', () => {
  for (const v of [-5, -40]) { const a = new Auto(ROHLING, new Ebene(), { tc: 2 }).stelle(0, 0, v, 1), e = { ...eingabe(), gas: 1 }; let m = 0; for (let i = 0; i < 500 * 8; i++) { a.schritt(e); m = Math.min(m, a.raeder[2].w); } assert.ok(m > v / .35 * 1.1 - 5, 'Rad dreht rückwärts mit ' + m); assert.ok(a.kmh > 100, a.kmh); }
});
