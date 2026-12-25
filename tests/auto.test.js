// Reifen, Federung und Fahrleistungen gegen Rechenlösungen und veröffentlichte Werte
import test from 'node:test'; import assert from 'node:assert';
import { Auto, eingabe, DT, G, pruefzahl } from '../src/kern/auto.js'; import { VERGLEICH, ROHLING } from '../src/kern/daten.js'; import { Ebene, BELAG } from '../src/kern/strecke.js'; import { Reifen, kurve } from '../src/kern/reifen.js';
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (±${tol})`), bis = (a, u, o, was) => assert.ok(a >= u && a <= o, `${was}: ${a} liegt nicht zwischen ${u} und ${o}`);
const fahr = (a, e, s, jeden) => { for (let i = 0; i < s / DT; i++) { a.schritt(e); if (jeden) jeden(a, i); } return a; }, mit = (o, d = VERGLEICH, E = new Ebene(), h = {}) => new Auto(d, E, h).stelle(0, 0, (o.v || 0) / 3.6, o.gang || 0);

test('Reifenkurve: Höchstwert 1 genau bei Schlupf 1, danach Abfall auf den Gleitwert', () => {
  const k = kurve(1.5, -1); nah(k.f(1), 1, 1e-9, 'Spitze'); for (let x = 0; x < 12; x += .01) assert.ok(k.f(x) <= 1 + 1e-12); bis(k.f(12), .70, .78, 'Gleiten'); nah(k.f(.001) / .001, k.anstieg, 1e-3, 'Anfangssteigung');
});

test('Reifen: Reibwert wie im Datensatz der TU München, fällt mit der Last, längs und quer teilen sich die Haftung', () => {
  const r = new Reifen(VERGLEICH.reifenV), lauf = (Fz, kap, al, s = 1) => { r.leer(); for (let i = 0; i < s * 500; i++) r.schritt(DT, Fz, 50, -50 * al, 50 * (1 + kap), 1); return [r.Fx, r.Fy, r.rho]; }; nah(lauf(3000, 0, .153)[1] / 3000, 1.85, .01, 'quer'); nah(lauf(3000, .1075, 0)[0] / 3000, 1.65, .01, 'längs'); assert.ok(lauf(6000, 0, .141)[1] / 6000 < 1.71 && lauf(6000, 0, .141)[1] / 6000 > 1.68);
  const [x, y] = lauf(3000, .1075, .153); assert.ok(x < 1.65 * 3000 * .75 && y < 1.85 * 3000 * .75, 'zusammen weniger als jeder für sich'); nah((x / 1.65 / 3000) ** 2 + (y / 1.85 / 3000) ** 2, r.f(Math.SQRT2) ** 2, .005, 'Kreis der Haftung, schon hinter der Spitze'); assert.equal(lauf(3000, 0, 0)[0], 0);
  r.leer(); let weg = 0, F = 0; while (F < .632 * 1.85 * 3000 * .3 && weg < 5) { r.schritt(DT, 3000, 20, -20 * .0135, 20, 1); F = r.Fy; weg += 20 * DT; } const ganz = (() => { for (let i = 0; i < 500; i++) r.schritt(DT, 3000, 20, -20 * .0135, 20, 1); return r.Fy; })(); r.leer(); weg = 0; while (r.Fy < .632 * ganz) { r.schritt(DT, 3000, 20, -20 * .0135, 20, 1); weg += 20 * DT; } nah(weg, VERGLEICH.reifenV.ly, .05, 'Einlauflänge');
});

test('Stand: ruhig, Achslasten nach Hebelgesetz, auch quer und am Hang hält ihn die Bremse', () => {
  const a = mit({}), e = eingabe(); fahr(a, e, 4); const g = VERGLEICH.masse + a.antrieb.sprit, L = 3.6, F = a.raeder.map(r => r.Fz); nah(F[0] + F[1] + F[2] + F[3], g * G, 2, 'Summe'); nah((F[0] + F[1]) / (g * G), VERGLEICH.lr / L, .002, 'Anteil vorne'); assert.ok(Math.abs(a.kmh) < .001); nah(F[0], F[1], 1, 'links wie rechts');
  const h = new Auto(VERGLEICH, new Ebene({ neigung: 8 * Math.PI / 180, quer: 5 * Math.PI / 180 })).stelle(0), b = { ...eingabe(), bremse: 1 }; fahr(h, b, 2); const p = h.k.p.slice(); fahr(h, b, 5); assert.ok(Math.hypot(h.k.p[0] - p[0], h.k.p[2] - p[2]) < .01, 'rutscht nicht: ' + Math.hypot(h.k.p[0] - p[0], h.k.p[2] - p[2])); b.bremse = 0; fahr(h, b, 2); assert.ok(h.k.p[0] < p[0] - 1, 'ohne Bremse rollt er bergab');
});

test('Lastverlagerung beim Bremsen und in der Kurve so groß wie aus Schwerpunkthöhe, Radstand und Spur gerechnet', () => {
  const a = mit({ v: 90, gang: 4 }), e = eingabe(); fahr(a, e, .5); e.bremse = .3; fahr(a, e, .6); const m = VERGLEICH.masse + a.antrieb.sprit; let F = [0, 0, 0, 0], g = 0, q = 0, n = 200; fahr(a, e, n * DT, a => { a.raeder.forEach((r, i) => F[i] += r.Fz / n); g += -a.g[0] / n; q += .5 * 1.18 * a.vor ** 2 / n; }); const luft = q * VERGLEICH.luft.caV, soll = m * G * VERGLEICH.lr / 3.6 + luft + m * g * G * .335 / 3.6 - q * VERGLEICH.luft.cwA * (.335 - .30) / 3.6; bis(g, 1.1, 2.2, 'Verzögerung in g'); nah(F[0] + F[1], soll, soll * .02, 'Vorderachse beim Bremsen');
  const k = mit({ v: 100, gang: 4 }), f = eingabe(); f.lenk = .12; fahr(k, f, 2, a => { f.gas = Math.min(1, Math.max(0, (100 - a.kmh) * .3 + .2)); }); let aussen = 0, innen = 0, quer = 0; fahr(k, f, .4, a => { f.gas = Math.min(1, Math.max(0, (100 - a.kmh) * .3 + .2)); const F = a.raeder.map(r => r.Fz); aussen += (F[0] + F[2]) / 200; innen += (F[1] + F[3]) / 200; quer += a.g[1] / 200; }); bis(quer, .6, 2, 'Querbeschleunigung'); const soll2 = m * quer * G * .335 / 1.6 * 2; nah(aussen - innen, soll2, soll2 * .04, 'außen minus innen');
});

test('Federung: Hubfrequenz wie aus Federrate und Masse gerechnet, Schwingung klingt schnell ab', () => {
  const d = { ...VERGLEICH, feder: { ...VERGLEICH.feder, zugV: 200, zugH: 200, druckV: 200, druckH: 200 } }, a = mit({}, d), e = { ...eingabe(), bremse: 1 }; fahr(a, e, 1); a.k.p[1] += .004; const y0 = a.k.p[1] - .004; let alt = 1, t = []; fahr(a, e, 1.2, a => { const y = a.k.p[1] - y0; if (alt < 0 && y >= 0) t.push(a.zeit); alt = y; }); const f = (t.length - 1) / (t[t.length - 1] - t[0]), reihe = (k, kt) => 1 / (1 / k + 1 / kt), K = 2 * reihe(d.feder.kV + d.feder.hubV, d.rad.kt) + 2 * reihe(d.feder.kH + d.feder.hubH, d.rad.kt), m = d.masse + a.antrieb.sprit - 88; nah(f, Math.sqrt(K / m) / 2 / Math.PI, .9, 'Hubfrequenz in Hz');
  const b = mit({}); fahr(b, e, 1); b.k.p[1] += .004; const z = b.k.p[1] - .004; fahr(b, e, .5); let rest = 0; fahr(b, e, .2, b => { rest = Math.max(rest, Math.abs(b.k.p[1] - z)); }); assert.ok(rest < 4e-4, 'nach einer halben Sekunde ist nur ein Zehntel übrig: ' + rest);
});

test('Vergleichswagen: Beschleunigen und Bremsen wie veröffentlicht (0–100 um 2,6 s, 0–200 in 4,5 bis 5,5 s, 200–0 um 65 m und 2,9 s, Bremsspitze um 5 g)', () => {
  const a = mit({}, VERGLEICH, new Ebene(), { tc: 2 }), e = { ...eingabe(), gas: 1 }, t = {}; fahr(a, e, 9, a => { for (const v of [100, 200]) if (a.kmh >= v && !t[v]) t[v] = a.zeit; }); console.log('# 0–100', t[100].toFixed(2), 's, 0–200', t[200].toFixed(2), 's'); bis(t[100], 2.3, 2.8, '0–100'); bis(t[200], 4.4, 5.5, '0–200');
  const brems = v => { const b = mit({ v, gang: 8 }, VERGLEICH, new Ebene(), { abs: 1 }), f = eingabe(); fahr(b, f, .1); while (b.kmh > v - 5) b.schritt(f); f.bremse = 1; const x = b.k.p[0], z = b.zeit; let g = 0; while (b.kmh > 1) { b.schritt(f); g = Math.max(g, -b.g[0]); } return [b.k.p[0] - x, b.zeit - z, g]; }, k = brems(205), h = brems(335); console.log('# 200–0', k[0].toFixed(1), 'm,', k[1].toFixed(2), 's; Spitze aus 330:', h[2].toFixed(2), 'g'); bis(k[0], 58, 72, 'Bremsweg'); bis(k[1], 2.6, 3.2, 'Bremszeit'); bis(h[2], 4.7, 6.2, 'Spitze');
});

test('Höchsttempo: dort, wo Antrieb und Luftwiderstand gleich groß sind; flache Flügel machen schneller', () => {
  const lauf = flach => { const a = mit({ v: 280, gang: 8 }, ROHLING), e = { ...eingabe(), gas: 1, ers: 0, flach }; a.antrieb.geladen = 1e9; fahr(a, e, 45); return a; }, rund = lauf(false), flach = lauf(true); const soll = a => { const v = a.vor, R = 0.012 * a.raeder.reduce((s, r) => s + r.Fz, 0); return .5 * 1.2 * a.cw * v ** 3 + R * v; }; for (const a of [rund, flach]) nah(a.antrieb.PV * .95 / soll(a), 1, .03, 'Leistung gleich Widerstand'); console.log('# nur Verbrenner:', rund.kmh.toFixed(0), 'km/h, mit flachen Flügeln', flach.kmh.toFixed(0)); assert.ok(flach.kmh > rund.kmh + 25);
});

test('Querkraft wächst mit dem Tempo: Der Abtrieb bringt mehr, als er an Reibwert kostet', () => {
  const quer = v => { const a = mit({ v, gang: 5 }, VERGLEICH, new Ebene(), { tc: 1 }), e = eingabe(); let g = 0; fahr(a, e, 7, (a, i) => { e.lenk = i / 3500 * (v < 100 ? .9 : .45); e.gas = Math.max(0, Math.min(1, (v - a.kmh) * .3 + .35)); if (i > 150) g = Math.max(g, a.g[1]); }); return g; }, l = [80, 160, 240, 300].map(quer); console.log('# quer in g bei 80, 160, 240, 300 km/h:', l.map(g => g.toFixed(2)).join(' ')); for (let i = 1; i < 4; i++) assert.ok(l[i] > l[i - 1]); bis(l[0], 1.7, 2.3, 'langsam'); bis(l[3], 4.4, 6.5, 'schnell');
});

test('Fahrhilfen: Mit Blockierschutz dreht jedes Rad weiter, ohne blockiert es; die Schlupfregelung hält die Hinterräder im Zaum', () => {
  const b = abs => { const a = mit({ v: 100, gang: 4 }, ROHLING, new Ebene(), { abs }), e = { ...eingabe(), bremse: 1 }; let still = 0; fahr(a, e, 1, a => { if (a.raeder.some(r => r.w < 1)) still++; }); return still; }; assert.equal(b(1), 0); assert.ok(b(0) > 200); const s = tc => { const a = mit({}, ROHLING, new Ebene(), { tc }), e = { ...eingabe(), gas: 1 }; let m = 0; fahr(a, e, 2, (a, i) => { if (i > 250) m = Math.max(m, a.raeder[2].reifen.rho); }); return m; }; assert.ok(s(2) < 1.5, s(2)); assert.ok(s(0) > 3);
});

test('Wiese bremst und rutscht, die Mauer hält auf, danach steht das Auto noch auf den Rädern', () => {
  const lang = b => { const a = mit({ v: 100, gang: 0 }, ROHLING, new Ebene({ belag: b })), e = { ...eingabe(), bremse: .3 }; fahr(a, e, 1.5); return a.kmh; }; assert.ok(lang(BELAG.kies) < lang(BELAG.asphalt) + 25);
  const W = new Ebene(); const alt = W.boden.bind(W); W.boden = (x, z, o) => { alt(x, z, o); o.tx = 1; o.tz = 0; o.mauer = 12 - Math.abs(z); return o; }; const a = new Auto(ROHLING, W).stelle(0, 0, 60, 6), e = { ...eingabe(), lenk: .15 }; let stoss = 0; fahr(a, e, 5, a => { stoss = Math.max(stoss, a.aufprall); }); assert.ok(stoss > 3, 'Aufprall mit ' + stoss.toFixed(1) + ' m/s'); assert.ok(Math.abs(a.k.p[2]) < 13.5, 'nicht durch die Mauer: ' + a.k.p[2]); assert.ok(a.k.R[4] > .9, 'steht auf den Rädern'); for (const v of a.sichern()) assert.ok(Number.isFinite(v));
});

test('Sichern und Laden: Nach dem Zurückspulen kommt bis aufs letzte Bit dasselbe heraus', () => {
  const a = mit({ v: 120, gang: 4 }, ROHLING, new Ebene(), { tc: 1, abs: 1 }), e = i => ({ ...eingabe(), gas: i % 700 < 400 ? 1 : 0, bremse: i % 700 > 550 ? .7 : 0, lenk: ((i / 300 | 0) % 3 - 1) * .1 }); for (let i = 0; i < 1500; i++) a.schritt(e(i)); const z = a.sichern(); for (let i = 1500; i < 3000; i++) a.schritt(e(i)); const p = pruefzahl(a.sichern()); a.laden(z); assert.equal(pruefzahl(a.sichern()), pruefzahl(z)); for (let i = 1500; i < 3000; i++) a.schritt(e(i)); assert.equal(pruefzahl(a.sichern()), p);
});
