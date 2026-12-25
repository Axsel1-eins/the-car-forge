/* Teile, die der Spieler selbst baut: Aus Form, Material und Wandstärke werden Gewicht, Festigkeit, Verformung und Preis. Danach wird daraus das ganze Auto.
   Flügel und Streben sind hohl, gerechnet als Balken mit dünner Wand (Euler und Bernoulli), Streben zusätzlich auf Knicken. Der Unterboden ist eine Platte mit leichtem Kern.
   Kräfte in Newton, Längen in Metern, Drücke in Pascal. */
import { klemm, pow, PI } from './mathe.js'; import { ENTWURF, blatt, kurve } from './form.js'; import { Aufhaengung } from './lenker.js'; import { rechne } from './luft.js';
const G = 9.81;

/* Dichte kg/m³, E-Modul, Zug- und Druckfestigkeit in Pa, Preis fertig verarbeitet in € je kg, muede: wie schnell Wechsellast schadet (Hochzahl der Wöhlerlinie, klein heißt schnell).
   Aluminium 7075-T6 und Titan Ti-6Al-4V nach der Übersicht der Embry-Riddle-Universität, Kohlefaser zwischen den dort und im Taylor-&-Francis-Handbuch genannten Werten für einseitig gelegte und gleichmäßig gemischte Fasern.
   Stahl 15CDV6, Glasfaser, Preise und Wöhlerlinien: übliche Größen, Annahme. dick: dünnste und dickste Wand, die sich bauen lässt */
export const STOFFE = {
  cfk: { name: 'Kohlefaser', dichte: 1550, E: 85e9, zug: 750e6, druck: 520e6, preis: 900, muede: 14, dick: [.0004, .006], farbe: '#2a2c31', wort: 'leicht und steif, teuer' },
  cfkSteif: { name: 'Kohlefaser, extra steif', dichte: 1620, E: 150e9, zug: 560e6, druck: 330e6, preis: 1900, muede: 14, dick: [.0004, .006], farbe: '#1c2430', wort: 'biegt sich kaum, bricht aber früher' },
  gfk: { name: 'Glasfaser', dichte: 1900, E: 24e9, zug: 420e6, druck: 330e6, preis: 160, muede: 10, dick: [.0005, .008], farbe: '#8d9a86', wort: 'billig, biegt sich stark' },
  alu: { name: 'Aluminium 7075', dichte: 2810, E: 71.7e9, zug: 503e6, druck: 503e6, preis: 140, muede: 8, dick: [.0008, .008], farbe: '#a9b0b8', wort: 'günstig, ermüdet schnell' },
  titan: { name: 'Titan', dichte: 4430, E: 113.8e9, zug: 880e6, druck: 880e6, preis: 620, muede: 12, dick: [.0006, .006], farbe: '#7f8289', wort: 'zäh und haltbar, schwerer' },
  stahl: { name: 'Stahl', dichte: 7850, E: 205e9, zug: 1000e6, druck: 1000e6, preis: 90, muede: 11, dick: [.0005, .006], farbe: '#5d6167', wort: 'schlank und stark, schwer' }
};
/* Größte Staudrücke und Lasten, mit denen gerechnet wird. Radlasten gemessen in der eigenen Fahrt mit scharfem Autopilot (Randsteine eingeschlossen): längs, quer nach außen, Last am Boden, Bremsmoment */
export const STAU = 5042;      // 330 km/h mit steilen Flügeln: So schnell fährt man damit höchstens
export const FAELLE = { V: [['Vollbremsung', [-8700, -1500, 9500, 3100]], ['Schnelle Kurve', [-600, -15000, 11700, 0]], ['Randstein', [-1500, -9000, 16000, 0]]], H: [['Vollbremsung', [-6200, -1500, 5500, 2500]], ['Schnelle Kurve', [4500, -12300, 12000, 0]], ['Beschleunigen', [9300, -2500, 9500, 0]], ['Randstein', [2000, -8000, 16000, 0]]] };
const FLIEGT = 1.5;      // Reserve für Fertigungsfehler und Kerben: Gerechnet wird mit Festigkeit geteilt durch 1,5

/* ---- Flügel ----
   Der Flügel hängt innen an den Trägern. Alle Blätter biegen sich gemeinsam, weil Halter und Endplatte sie verbinden. */
const YT = t => 5 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t * t * t - .1036 * t * t * t * t), YT2 = (() => { let s = 0; for (let i = 0; i < 200; i++) { const y = YT((i + .5) / 200); s += y * y / 200; } return s; })();
const EINSPANN = { vorn: .06, heck: .078 }, FEST = { vorn: 3.4, heck: 3.0 };      // Lage der Träger; Träger, Stellmotoren und Halter in kg (Annahme)
/* last: Linienlast je Blatt aus dem Aerodynamik-Rechner, [[z, N je m je Pa Staudruck], …] über die rechte Hälfte. art: 'vorn' oder 'heck' */
export function fluegel(F, art, last, B = F.bau, n = 40) {
  const S = STOFFE[B.stoff], z0 = EINSPANN[art], ende = Math.max(...F.blaetter.map(P => P[P.length - 1][0])), dz = (ende - z0) / n, W = klemm(B.wand, S.dick[0], S.dick[1]);
  const Q = F.blaetter.map((P, nr) => { const b = blatt(P), Z = P.map(p => p[0]), d = kurve(Z, P.map(p => p[5])), l = kurve(Z, P.map(p => p[3])), L = last?.[nr] ? kurve(last[nr].map(p => p[0]), last[nr].map(p => p[1])) : () => 0; return { von: b.von, bis: b.bis, I: z => { if (z < b.von || z > b.bis) return 0; const c = l(z), h = d(z), w = Math.min(W, h * c * .3); return 2 * YT2 * h * h * c * c * c * w * (1 - 1.5 * w / (h * c)); }, y: z => z < b.von || z > b.bis ? 0 : d(z) * l(z) / 2, m: z => z < b.von || z > b.bis ? 0 : 2.05 * l(z) * Math.min(W, d(z) * l(z) * .3) * S.dichte + .6 * d(z) * l(z) * l(z) * 32, p: z => z < b.von || z > b.bis ? 0 : L(z) }; });
  const Z = Array.from({ length: n }, (_, i) => z0 + (i + .5) * dz), I = Z.map(z => Q.reduce((s, q) => s + q.I(z), 0)), y = Z.map(z => Math.max(...Q.map(q => q.y(z)))), biege = p => { const M = new Array(n).fill(0); let V = 0, m = 0; for (let i = n - 1; i >= 0; i--) { m += V * dz + p[i] * dz * dz / 2; V += p[i] * dz; M[i] = m; } let th = 0, w = 0; return { M, w: M.map((v, i) => { const k = v / (S.E * Math.max(1e-12, I[i])); w += th * dz + k * dz * dz / 2; th += k * dz; return w; }) }; };
  const P = Z.map(z => Q.reduce((s, q) => s + q.p(z), 0)), a = biege(P); let M = a.M, w = a.w; if (art === 'heck') { const e = biege(Z.map((_, i) => i === n - 1 ? 1 / dz : 0)), R = .85 * a.w[n - 1] / e.w[n - 1]; M = a.M.map((v, i) => v - R * e.M[i]); w = a.w.map((v, i) => v - R * e.w[i]); }      // hinten stützt die Endplatte die Spitze auf dem unteren Träger ab, sie gibt etwas nach
  const sig = M.map((v, i) => Math.abs(v) * y[i] / Math.max(1e-12, I[i])), fest = Math.min(S.zug, S.druck) / FLIEGT; let k = 0; sig.forEach((s, i) => { if (s > sig[k]) k = i; }); const qBruch = sig[k] > 0 ? fest / sig[k] : 1e9, test = biege(Z.map((_, i) => i === Math.round(n * .85) ? 1000 / dz : 0));
  const voll = F.platte.filter(p => p), hoch = Math.max(...voll.map(p => p[2])) - Math.min(...voll.map(p => p[2])) + (F.platte.some(p => !p) ? .07 : 0), tief = voll.reduce((s, p) => s + p[0] - p[1], 0) / voll.length, platte = Math.max(.02, hoch) * tief * Math.max(.0012, W) * 1.35 * S.dichte;
  let m = 0, mx = 0, my = 0; F.blaetter.forEach((R, nr) => { const b = blatt(R); for (let i = 0; i < n; i++) { const z = b.von + (b.bis - b.von) * (i + .5) / n, d = Q[nr].m(z) * (b.bis - b.von) / n * 2, p = b.an(z, .45); m += d; mx += d * p[0]; my += d * p[1]; } }); const pm = platte * 2, px = voll.reduce((s, p) => s + (p[0] + p[1]) / 2, 0) / voll.length, py = voll.reduce((s, p) => s + p[2], 0) / voll.length, fx = art === 'vorn' ? 1.0 : -.3, fy = art === 'vorn' ? .19 : .62, masse = m + pm + FEST[art];
  return { masse, x: (mx + pm * px + FEST[art] * fx) / masse, y: (my + pm * py + FEST[art] * fy) / masse, qBruch, sicher: qBruch / STAU, schwach: 'bei ' + Math.round(Z[k] * 100) + ' cm ab der Mitte', weg: w[n - 1] * STAU, test: test.w[Math.round(n * .85)], wand: W, stoss: Math.min(...Z.map((z, i) => i < n - 1 && y[i] ? fest * I[i] / y[i] / Math.max(.04, ende - z) : 1e9)), linie: Z.map((z, i) => [z, sig[i] / fest, w[i]]), kosten: 9000 + (masse - FEST[art]) * S.preis * 2.6 + F.blaetter.length * 2500 };
}

/* ---- Unterboden ---- Platte aus zwei Häuten und einem leichten Kern, innen am Rumpf fest, außen frei. verlauf: Druck entlang der Mitte aus kanal() */
const BODENFEST = 9;      // Rippen, Kanten und Leitbleche in kg (Annahme)
export function unterboden(B, d, verlauf = [], bau = B.bau) {
  const S = STOFFE[bau.stoff], t = klemm(bau.haut, S.dick[0], .003), h = klemm(bau.kern, .003, .03), lang = d.lf + B.voll - (-d.lr + B.ende), f = 2 * B.breit * (lang - .62) + 2 * (B.breit * .72 + B.diffBreit) / 2 * .62 + .4, p = verlauf.length ? Math.max(...verlauf.map(v => -v[1])) : 1.3, frei = Math.max(.1, B.breit - B.mitte), D = S.E * t * h * h / 2, fest = S.druck / FLIEGT, sig = p * frei * frei / 2 / (t * h), qBruch = fest / Math.max(1e-9, sig), masse = f * (2 * t * S.dichte + h * 52) + BODENFEST + .30 * (lang + .7) * B.planke * 1350;
  return { masse, x: ((d.lf + B.voll) + (-d.lr + B.ende)) / 2 - .05, y: .07, qBruch, sicher: qBruch / STAU, schwach: 'an der engsten Stelle neben der Fahrerzelle', weg: p * STAU * frei * frei * frei * frei / 8 / D, flaeche: f, wand: t, kern: h, kosten: 14000 + (masse - BODENFEST) * S.preis * .8 };
}

/* ---- Aufhängung ---- Ovale Rohre. Zug: Material, Druck: Material oder Knicken nach Euler. breit längs zum Fahrtwind, dick quer dazu */
export const DICKE = { ov: 1, oh: 1, uv: 1, uh: 1, s: .72, d: 1.12 };      // Spurstange dünner als die Lenker, Druckstrebe dicker
const GELENK = .16;      // kg je Strebenende: Titan-Köpfe und Kleber (Annahme)
export function streben(L, vorn, rad, bau = L.bau) {
  const A = new Aufhaengung(L, rad), T = A.streben(); if (!T) return null; const S = STOFFE[bau.stoff], w = klemm(bau.wand, S.dick[0], S.dick[1]); let masse = 0, stirn = 0, my = 0; const faelle = FAELLE[vorn ? 'V' : 'H'], R = T.map(s => {
    const k = DICKE[s.name], b = bau.breit * k, c = bau.dick * k, t = Math.min(w, c * .48), bi = b - 2 * t, ci = c - 2 * t, F = PI / 4 * (b * c - bi * ci), I = PI / 64 * (b * c * c * c - bi * ci * ci * ci), zug = F * S.zug / FLIEGT, quetsch = F * S.druck / FLIEGT, knick = PI * PI * S.E * I / (s.lang * s.lang) / 1.2, druck = Math.min(quetsch, knick), m = F * s.lang * S.dichte + 2 * GELENK; masse += 2 * m; stirn += 2 * s.lang * c; my += 2 * m * (s.name[0] === 'o' ? .45 : s.name[0] === 'u' ? .2 : .33);
    let u = 0, wo = '', art = ''; for (const [name, f] of faelle) { const N = s.je.reduce((a, j, e) => a + j * f[e], 0), v = N > 0 ? N / zug : -N / druck; if (v > u) { u = v; wo = name; art = N > 0 ? 'reißt' : knick < quetsch ? 'knickt' : 'bricht'; } } return { name: s.name, je: s.je, lang: s.lang, zug, druck, knick: knick < quetsch, last: u, fall: wo, art, masse: m };
  }), x = R.reduce((a, b) => b.last > a.last ? b : a);
  return { masse, x: 0, y: my / masse, R, sicher: 1 / x.last, schwach: x, stirn, kosten: 5000 + (masse - 24 * GELENK) * S.preis * 3 + 12 * 450, stoss: x.last };
}
export const STREBENNAME = { ov: 'oberer Lenker, vorderes Bein', oh: 'oberer Lenker, hinteres Bein', uv: 'unterer Lenker, vorderes Bein', uh: 'unterer Lenker, hinteres Bein', s: 'Spurstange', d: 'Druckstrebe' };

/* ---- Lebensdauer ---- Eine Runde enthält rund 25 große Lastwechsel. Wöhlerlinie: N = (Bruchlast / Last)^muede, die üblichen Lasten liegen bei 70 % der größten (Annahme) */
export const haelt = (sicher, stoff, km = 4.33) => klemm(pow(Math.max(.01, sicher * FLIEGT / .7), STOFFE[stoff].muede) / 25 * km, 0, 99999);

/* ---- Linienlast der Blätter aus dem Aerodynamik-Rechner ---- */
export function linienlast(r, art) { const s = r.s, L = {}; for (const f of s.fl) if (f.name.startsWith(art) && !f.name.endsWith('platte')) { const P = []; for (const S of f.streifen) { const u = f.P[0][S.j][2], v = f.P[0][S.j + 1][2], z = (u + v) / 2, b = Math.abs(v - u); P.push([z, Math.max(0, -S.F[1] / 2 / b)]); } P.sort((a, b) => a[0] - b[0]); L[+f.name.slice(art.length)] = P; } return Object.keys(L).sort().map(k => L[k]); }

/* Alle Lasten eines Entwurfs bei Renntempo, Bodenabstand wie auf einer schnellen Geraden */
export function lasten(E, d, r = rechne(E, d, { hv: .02, hh: .045 })) { return { vorn: linienlast(r, 'vorn'), heck: linienlast(r, 'heck'), verlauf: r.boden.verlauf.map(([x, c]) => [x, c]) }; }

/* ---- Das ganze Auto ---- Grundauto ohne diese Teile, so gerechnet, dass mit den Standardteilen genau die Daten des Rohlings herauskommen */
const BALLAST0 = 6, BALLASTHOEHE = .045;
const punkte = (T, d) => [[T.vorn.masse, d.lf + T.vorn.x, T.vorn.y], [T.heck.masse, -d.lr + T.heck.x, T.heck.y], [T.boden.masse, T.boden.x, T.boden.y], [T.lenkerV.masse, d.lf, T.lenkerV.y], [T.lenkerH.masse, -d.lr, T.lenkerH.y]];
export const radmass = (d, vorn) => { const g = d.masse * G / (d.lf + d.lr); return { R: vorn ? d.rad.RV : d.rad.RH, tief: g * (vorn ? d.lr : d.lf) / 2 / d.rad.kt, spur: vorn ? d.spurV : d.spurH }; };
/* Alle Teile eines Entwurfs bewerten. last: { vorn, heck, verlauf } vom Aerodynamik-Rechner */
export function bewerte(E, d, last = d.last || {}) { return { vorn: fluegel(E.vorn, 'vorn', last.vorn), heck: fluegel(E.heck, 'heck', last.heck), boden: unterboden(E.boden, d, last.verlauf), lenkerV: streben(E.lenkerV, true, radmass(d, true)), lenkerH: streben(E.lenkerH, false, radmass(d, false)) }; }
let GRUND = null; const grund = d => { if (GRUND?.d === d) return GRUND; const T = bewerte(ENTWURF, d), P = [...punkte(T, d), [BALLAST0, 0, BALLASTHOEHE]]; let m = 0, x = 0, y = 0, Ix = 0, Iy = 0, Iz = 0, Ixy = 0; for (const [a, b, c] of P) { const h = c - d.hs; m += a; x += a * b; y += a * h; Ix += a * h * h; Iy += a * b * b; Iz += a * (b * b + h * h); Ixy += a * b * h; } const M = d.masse - m, X = -x / M, Y = -y / M; return GRUND = { d, T, M, X, Y, Ixx: d.Ixx - Ix, Iyy: d.Iyy - Iy, Izz: d.Izz - Iz, Ixy: d.Ixy - Ixy }; };
/* Fahrzeugdaten aus einem Entwurf. feld: Kennfeld der Luft, last: Linienlasten; beides aus dem Rechner im Hintergrund */
export function wagenDaten(E, d, feld = d.luftfeld, last = d.last || {}) {
  const g = grund(d), T = bewerte(E, d, last), P = punkte(T, d); let m = g.M + P.reduce((a, p) => a + p[0], 0); const ballast = Math.max(0, d.masse - m); P.push([ballast, klemm(E.ballast || 0, -1.3, 1.3), BALLASTHOEHE]); m += ballast; const x = (g.M * g.X + P.reduce((a, p) => a + p[0] * p[1], 0)) / m, y = (g.M * g.Y + P.reduce((a, p) => a + p[0] * (p[2] - d.hs), 0)) / m; let Ixx = g.Ixx, Iyy = g.Iyy, Izz = g.Izz, Ixy = g.Ixy; for (const [a, b, c] of P) { const h = c - d.hs; Ixx += a * h * h; Iyy += a * b * b; Izz += a * (b * b + h * h); Ixy += a * b * h; } Ixx -= m * y * y; Iyy -= m * x * x; Izz -= m * (x * x + y * y); Ixy -= m * x * y;
  const l = T.lenkerV.stirn + T.lenkerH.stirn, l0 = g.T.lenkerV.stirn + g.T.lenkerH.stirn, rund = (v, n) => Math.round(v * n) / n;
  return { teile: T, ballast, kosten: Object.values(T).reduce((a, t) => a + t.kosten, 0), d: { ...d, masse: rund(m, 1e4), lf: rund(d.lf - x, 1e6), lr: rund(d.lr + x, 1e6), hs: rund(d.hs + y, 1e6), Ixx: rund(Ixx, 1e3), Iyy: rund(Iyy, 1e3), Izz: rund(Izz, 1e3), Ixy: rund(Ixy, 1e3), rad: { ...d.rad, mV: d.rad.mV + (T.lenkerV.masse - g.T.lenkerV.masse) / 4, mH: d.rad.mH + (T.lenkerH.masse - g.T.lenkerH.masse) / 4 }, lenkerV: E.lenkerV, lenkerH: E.lenkerH, luftfeld: { ...feld, cwRest: feld.cwRest + .08 * (l / l0 - 1), lf: d.lf }, fest: { vorn: T.vorn.qBruch * FLIEGT, boden: T.boden.qBruch * FLIEGT, heck: T.heck.qBruch * FLIEGT, stossV: 3.2 * Math.sqrt(T.vorn.stoss / g.T.vorn.stoss), stossH: 4.5 * Math.sqrt(T.heck.stoss / g.T.heck.stoss), radV: T.lenkerV.R.map(r => [r.zug * FLIEGT, r.druck * FLIEGT]), radH: T.lenkerH.R.map(r => [r.zug * FLIEGT, r.druck * FLIEGT]) } } };
}
