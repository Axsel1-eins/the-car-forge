/* Aerodynamik des ganzen Autos: aus der Form (form.js) werden Abtrieb und Widerstand.
   Flügel und Endplatten rechnet das Wirbelgitter, Karosserie und Räder verdrängen Luft als Quellkörper (beides wirbel.js), der Unterboden ist ein Kanal mit undichten Seiten.
   Alle Beiwerte sind Flächen in m²: Kraft = Beiwert · ½ · Luftdichte · Tempo². ca zählt nach unten, cw nach hinten. x und y sagen, wo die Kraft angreift.
   Gefahren wird später nur mit dem Kennfeld: Bodenabstand vorne und hinten, dazu die Stellung der Flügel. */
import { Stroemung } from './wirbel.js'; import { ENTWURF, blatt, kippe, huelle, trommel, standhoehe, kurve } from './form.js'; import { klemm } from './mathe.js';

/* ---- Reibung und Strömungsabriss am Flügel ----
   Auf der Saugseite muss die Luft bis zur Hinterkante wieder langsamer werden. Wird das Verhältnis r aus höchstem Tempo und Tempo an der Hinterkante zu groß, löst sie sich ab.
   delta(r): um wie viel flacher der Flügel dadurch wirkt (rad). Angepasst an die Messungen von Zerihan und Zhang am Frontflügelprofil Tyrrell 026 in sieben Höhen über dem Boden, gilt für fünf Felder je Tiefe. */
export const FELDER = 5, delta = r => { const a = Math.max(0, r - 1.32), b = Math.max(0, r - 1.42); return Math.min(.35, .06 * a + 4.6 * b * b); };
export function saugseite(S) { const m = S.saug.length, u = S.saug.map((g, i) => S.V[i] + Math.abs(g) / 2), e = u[m - 1] + (u[m - 1] - u[m - 2]) * (.917 - (m - .75) / m) * m; return { r: Math.max(...u) / Math.max(.3, e), mittel: u.reduce((a, b) => a + b) / m }; }
const CF = .0045;      // Reibung an der glatten Platte bei Re um 1 Million
/* sinn: wohin ein Streifen ohne Reibung drückt. Er bleibt fest, denn Abriss nimmt dem Flügel Kraft, er dreht sie nie um: Unter 30 % der Kraft ohne Reibung lässt er nach */
export function grenzschicht(s, mal = 14) {
  const D = new Map(), sinn = new Map(), dreh = new Float64Array(s.nR); s.loese(dreh).kraefte(); for (const f of s.fl) for (const S of f.streifen) { D.set(f.r0 + S.j, 0); sinn.set(f.r0 + S.j, [S.wirbel < 0 ? -1 : 1, .3 * Math.abs(S.wirbel) + 1e-9]); }
  for (let k = 0; k < mal; k++) { for (const f of s.fl) for (const S of f.streifen) { const id = f.r0 + S.j, [v, rest] = sinn.get(id), ziel = delta(saugseite(S).r) * klemm(S.wirbel * v / rest, 0, 1), a = D.get(id) + (ziel - D.get(id)) * .3; D.set(id, a); for (let i = 0; i < f.m; i++) dreh[id + i * f.n] = a * v; } s.loese(dreh).kraefte(); }
  for (const f of s.fl) for (const S of f.streifen) { S.delta = D.get(f.r0 + S.j); S.voll = saugseite(S); let A = 0; for (let i = 0; i < f.m; i++) A += s.R[f.r0 + i * f.n + S.j].A; A *= s.spiegel ? 2 : 1; S.A = A; const c = Math.sqrt(S.F[0] * S.F[0] + S.F[1] * S.F[1] + S.F[2] * S.F[2]) / A; S.cl = c; S.reib = A * (1.2 * CF * (1 + S.voll.mittel * S.voll.mittel * S.voll.mittel) + .0065 * c * c + .65 * S.delta * c); }
  return s;
}

/* ---- Unterboden ----
   Unter dem Auto wird es eng, die Luft muss schneller werden, der Druck sinkt. Hinten macht der Diffusor den Kanal wieder weit. Von den Seiten strömt Luft nach und schwächt den Sog.
   Gerechnet wird entlang der Mitte: Durchfluss, Druckverlust durch Reibung, Grenzschicht. Der Diffusor verliert Wirkung, sobald Höhe / (halbe Breite · Winkel) unter 0,7 fällt (Ruhrmann und Zhang). */
const LECK = .3, NUTZEN = .8, WEIT = 2;      // Annahmen: Anteil des Seitenspalts, durch den Luft nachströmt; Wirkungsgrad des Diffusors; ab dieser Erweiterung hilft mehr kaum noch
export function kanal(e, d, hv, hh, { aussen = -.08, ende = -.15, n = 48 } = {}) {
  const H = d.lf, B = -d.lr, x0 = H + e.voll, x1 = B + e.ende, xd = B + e.diffusor, r = x => hv + (hh - hv) * (H - x) / (H - B), breit = kurve([-x0, -(B + .95), -(B + .62), -(B + .335), -x1], [e.breit, e.breit, e.breit * .87, .42, e.diffBreit]), lang = xd - x1, hd = Math.max(.004, r(xd)) + e.planke + e.stufe, G = hd / (e.diffBreit * Math.max(.02, e.hoehe / lang)), g = klemm(G / .7, 0, 1), nutz = NUTZEN * g * g * (3 - 2 * g), ds = (x0 - x1) / n;
  const lauf = u0 => {
    let P0 = 1, Q = 0, bn = 0, ca = 0, mx = 0, cw = 0, vor = 0, cp0 = 0, z = []; for (let i = 0; i <= n; i++) {
      const x = x0 - ds * i, s = klemm((xd - x) / lang, 0, 1), b = breit(-x), h = Math.max(.004, r(x)), db = Math.min(b, e.diffBreit), re = .0035 * Math.sqrt((i + 1) / n) * 1.6, ha = Math.max(.003, h + e.planke - re), hi = Math.max(.003, h + e.planke + e.stufe - re), roh = Math.min(b, e.mitte) * (ha + (e.stufe + e.hoehe) * s) + (db > e.mitte ? (db - e.mitte) * (hi + e.hoehe * s) : 0) + Math.max(0, b - Math.max(db, e.mitte)) * hi, fest = Math.min(b, e.mitte) * ha + Math.max(0, b - e.mitte) * hi, auf = Math.max(1e-4, (roh - fest) / fest * nutz), A = 2 * fest * (1 + (s > 0 ? WEIT * auf / (WEIT + auf) : 0));
      if (i === 0) { Q = u0 * A; bn = b; } else if (b < bn) { Q *= 1 - (bn - b) * hi / (fest + (bn - b) * hi); bn = b; } const u = Q / A, cp = P0 - u * u, w = 2 * b * (i === 0 || i === n ? .5 : 1) * ds; if (i === 0) cp0 = cp; ca -= cp * w; mx -= cp * w * x; if (s > 0 && i > 0) cw -= cp * 2 * db * e.hoehe / lang * ds; cw += .003 * u * u * w; z.push([x, cp, u, 2 * b]); const spalt = Math.max(.004, h + e.planke + e.stufe - e.kante), dp = aussen - cp; Q += 2 * LECK * spalt * (dp > 0 ? Math.sqrt(dp) : -Math.sqrt(-dp)) * ds; if (Q < 0) Q = 0; P0 -= .006 * u * u * 2 * b / A * ds; vor = cp;
    } const xb = H + e.start, wb = (xb - x0) * .40; ca -= cp0 * .5 * wb; mx -= cp0 * .5 * wb * (x0 + (xb - x0) * .33); return { ende: vor, ca, x: ca ? mx / ca : 0, cw, verlauf: z };      // vorne die schmale Zunge
  }; let a = 0, b = 6; for (let k = 0; k < 40; k++) { const u = (a + b) / 2; if (lauf(u).ende > ende) a = u; else b = u; } const e2 = lauf((a + b) / 2); e2.u0 = (a + b) / 2; e2.guete = G; return e2;
}

/* ---- Das ganze Auto ---- */
const REST = { raeder: .39, rumpf: .12, kuehlung: .08, lenker: .08, auftriebRad: .02, heckwind: .90 };      // Annahmen: Räder tragen 25 bis 40 % des Widerstands (Autosport), dahinter ist die Luft am Heckflügel langsamer
const SPANNE = { vorn: [0, .13, .27, .40, .50, .58, .64, .675], vorn2: [.135, .22, .31, .40, .49, .57, .635, .675], heck: [0, .14, .27, .38, .47, .53, .555] };
/* Linie entlang der Blattspitzen, von vorne nach hinten. Wo sich zwei Blätter überdecken, geht sie weich vom einen zum anderen über: Sprünge würden die Endplatte zerknittern */
function spitzenlinie(L) {
  const auf = (S, x) => { if (x >= S[0][0]) return S[0]; for (let i = 1; i < S.length; i++) if (x >= S[i][0]) { const t = (S[i - 1][0] - x) / Math.max(1e-6, S[i - 1][0] - S[i][0]); return [x, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * t, S[i][2]]; } return S[S.length - 1]; };
  return x => { let q = auf(L[0], x); for (let i = 1; i < L.length; i++) { const p = auf(L[i], x), v = L[i][0][0], h = L[i - 1][L[i - 1].length - 1][0], a = Math.max(v, h) + .02, b = Math.min(v, h) - .02, t = klemm((a - x) / (a - b), 0, 1), g = t * t * (3 - 2 * t); q = [x, q[1] + (p[1] - q[1]) * g, q[2] + (p[2] - q[2]) * g]; } return [q[1], q[2]]; };
}
export function bauen(entwurf, d, { hv, hh, flachV = 0, flachH = 0, koerper = true } = {}) {
  const H = d.lf, B = -d.lr, st = standhoehe(d), hub = x => (hv - st.hv) + ((hh - st.hh) - (hv - st.hv)) * (H - x) / (H - B), s = new Stroemung(), setz = p => [p[0], Math.max(.004, p[1] + hub(p[0])), p[2]];
  const blaetter = (F, A, name, stellung) => { const spitze = [], k = F.klappe, w = k.flach * stellung - F.winkel; F.blaetter.forEach((P, nr) => { const b = blatt(P), Z = (name === 'heck' ? SPANNE.heck : nr ? SPANNE.vorn2 : SPANNE.vorn), ende = b.bis, anf = b.von, Zs = Z.map(z => anf + (z - Z[0]) / (Z[Z.length - 1] - Z[0]) * (ende - anf)), G = [], D = []; for (let i = 0; i <= FELDER; i++) { G.push([]); D.push([]); for (const z of Zs) { const [x, y, di] = b.an(z, i / FELDER); let p = [x, y, z]; if (k.teile.includes(nr)) p = kippe(p, k.a, k.b, w); G[i].push(setz([p[0] + A, p[1], p[2]])); D[i].push(di); } (spitze[nr] ||= []).push(G[i][G[i].length - 1]); } s.flaeche(G, { name: name + nr, dicke: D, kern: .004 }); });
    /* Endplatte: Eine Reihe läuft genau entlang der Blattspitzen, damit die Wirbel dort sauber übergehen */
    const wo = spitzenlinie(spitze), m = 6, voll = F.platte.find(p => p), [va, vb] = [Math.max(...F.platte.filter(p => p).map(p => p[0])), Math.min(...F.platte.filter(p => p).map(p => p[1]))]; s.flaeche(Array.from({ length: m + 1 }, (_, i) => F.platte.map(p => { if (p) return setz([A + p[0] + (p[1] - p[0]) * i / m, p[2], p[3]]); const x = A + va + (vb - va) * i / m; return [x, ...wo(x)]; })), { name: name + 'platte', kern: .02 }); };
  blaetter(entwurf.vorn, H, 'vorn', flachV); blaetter(entwurf.heck, B, 'heck', flachH);
  if (koerper) { s.koerper(huelle(H, B).map(r => r.map(p => p[1] > .001 ? [p[0], Math.max(.01, p[1] + hub(p[0])), p[2]] : p)), { name: 'rumpf' }); s.koerper(trommel(H, d.spurV / 2, d.rad.RV, .28), { name: 'radV' }); s.koerper(trommel(B, d.spurH / 2, d.rad.RH, .375), { name: 'radH' }); }
  for (const e of s.E) if (e.lang) e.k = .05 * .05; return s;
}
export function rechne(entwurf, d, lage = {}) {
  const st = standhoehe(d), o = { hv: st.hv, hh: st.hh, flachV: 0, flachH: 0, ...lage }, s = bauen(entwurf, d, o).aufstellen(); grenzschicht(s); const summe = name => { let ca = 0, cw = 0, mz = 0, reib = 0, abriss = 0, A = 0; for (const f of s.fl) if (f.name.startsWith(name)) for (const S of f.streifen) { if (!f.name.endsWith('platte')) { ca -= S.F[1]; mz += S.Mz; } reib += S.reib; if (!f.name.endsWith('platte')) { abriss += S.delta * S.A; A += S.A; } } const G = s.fl.filter(f => f.name.startsWith(name)); cw = s.schleppe(G, name === 'heck' ? s.fl.filter(f => !G.includes(f)) : []); return { ca, cw: cw + reib, x: ca ? -mz / ca : 0, reib, abriss: abriss / A }; };
  const vorn = summe('vorn'), heck = summe('heck'); vorn.y = .16; heck.y = .88; heck.ca *= REST.heckwind; heck.cw *= REST.heckwind; vorn.x = klemm(vorn.x, d.lf + .5, d.lf + 1.3); heck.x = klemm(heck.x, -d.lr - .7, -d.lr - .1);
  const cp = s.druck(), V = s.tempo(-d.lr + entwurf.boden.ende - .05, .16, .17, 0, true), ende = klemm(1 - V[0] * V[0], -.6, .2) - .18; const boden = kanal(entwurf.boden, d, o.hv, o.hh, { ende }); boden.y = .05; boden.cpEnde = ende;
  let ca = 0, mx = 0; const k = s.ko[0]; k.von.forEach(i => { if (i < 0) return; const q = s.Q[i], f = 2 * cp[i] * q[4] * q[6]; ca += f; mx += f * q[0]; }); const rumpf = { ca, x: ca ? klemm(mx / ca, -d.lr, d.lf) : 0, y: .4, cw: REST.rumpf + REST.kuehlung }, raeder = { ca: -REST.auftriebRad, x: 0, y: .34, cw: REST.raeder + REST.lenker };
  return { vorn, boden, heck, rumpf, raeder, s, cp, ...bilanz([vorn, boden, heck, rumpf, raeder], d) };
}
/* Summe aller Teile, verteilt auf die Achsen. Auch der Widerstand kippt: Er greift über der Straße an und entlastet vorne */
export function bilanz(T, d) { const L = d.lf + d.lr; let ca = 0, cw = 0, m = 0; for (const t of T) { ca += t.ca; cw += t.cw; m += t.ca * t.x - t.cw * t.y; } const caV = (m + ca * d.lr) / L; return { ca, cw, caV, caH: ca - caV, anteilV: caV / ca, guete: ca / cw }; }

/* ---- Kennfeld ----
   Alle Zahlen, die beim Fahren gebraucht werden, auf einem Gitter aus Bodenabstand vorne und hinten. Drei Stellungen: alles steil, nur vorne flach, beides flach.
   Die Flügel ändern sich sanft mit der Höhe, drei mal drei Punkte reichen. Der Unterboden wird an jedem Gitterpunkt gerechnet. */
export const HV = [.003, .010, .018, .028, .042, .065, .100], HH = [.006, .018, .032, .048, .066, .090, .130], WERTE = 11, STELLUNG = [[0, 0], [1, 0], [1, 1]];
const GV = [.008, .032, .080], GH = [.015, .055, .110], bogen = (x, X) => X.map((a, i) => X.reduce((p, b, j) => j === i ? p : p * (x - b) / (a - b), 1));
/* Eine der 27 Rechnungen; so lassen sie sich auf mehrere Fäden verteilen */
export function stuetze(entwurf, d, nr) { const [flachV, flachH] = STELLUNG[Math.floor(nr / 9)], r = rechne(entwurf, d, { hv: GV[Math.floor(nr / 3) % 3], hh: GH[nr % 3], flachV, flachH }); return [r.vorn.ca, r.vorn.cw, r.vorn.x, r.heck.ca, r.heck.cw, r.heck.x, r.rumpf.ca, r.rumpf.ca * r.rumpf.x, r.boden.cpEnde]; }
export const STUETZEN = 27;
export function kennfeld(entwurf, d, S = Array.from({ length: STUETZEN }, (_, i) => stuetze(entwurf, d, i))) {
  const w = []; for (let s = 0; s < 3; s++) for (const hv of HV) for (const hh of HH) { const a = bogen(klemm(hv, GV[0], GV[2]), GV), b = bogen(klemm(hh, GH[0], GH[2]), GH), f = k => { let t = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t += S[s * 9 + i * 3 + j][k] * a[i] * b[j]; return t; }, B = kanal(entwurf.boden, d, hv, hh, { ende: f(8) }); w.push(f(0), f(1), f(2), B.ca, B.cw, B.x, f(3), f(4), f(5), f(6), f(7)); }
  return { w: w.map(v => Math.round(v * 1e5) / 1e5), cwRest: REST.raeder + REST.rumpf + REST.kuehlung + REST.lenker, caRest: -REST.auftriebRad };
}
/* Liest das Kennfeld. lf im Kennfeld: Abstand Schwerpunkt bis Vorderachse, mit dem gerechnet wurde; hat das Auto einen anderen, rücken alle Angriffspunkte mit. Ergebnis T: fünf Teile mit je [ca, cw, x, y]: Frontflügel, Unterboden, Heckflügel, Karosserie, Räder */
export class Luft {
  constructor(feld, d) { this.feld = feld; this.d = d; this.dx = d.lf - (feld.lf ?? d.lf); this.w = Float64Array.from(feld.w); this.T = [[0, 0, 0, .16], [0, 0, 0, .05], [0, 0, 0, .88], [0, 0, 0, .40], [feld.caRest, feld.cwRest, 0, .40]]; this.o = new Float64Array(WERTE); const t = bilanz(this.lies(.020, .045, 0, 0).map(([ca, cw, x, y]) => ({ ca, cw, x, y })), d); this.typ = { ca: t.ca, cw: t.cw, caV: t.caV, caH: t.caH }; }
  lies(hv, hh, fv, fh) {
    const suche = (X, x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; return [i, klemm((x - X[i]) / (X[i + 1] - X[i]), 0, 1)]; }, [i, a] = suche(HV, hv), [j, b] = suche(HH, hh), o = this.o, w = this.w, nh = HH.length, nv = HV.length, k = (i * nh + j) * WERTE, r = nh * WERTE, s = nv * r, g0 = 1 - fv, g1 = fv - fh, g2 = fh, p = (1 - a) * (1 - b), q = (1 - a) * b, u = a * (1 - b), v = a * b;
    for (let n = 0; n < WERTE; n++) { let t = 0; for (let m = 0; m < 3; m++) { const g = m === 0 ? g0 : m === 1 ? g1 : g2; if (g === 0) continue; const z = m * s + k + n; t += g * (w[z] * p + w[z + WERTE] * q + w[z + r] * u + w[z + r + WERTE] * v); } o[n] = t; }
    const T = this.T; T[0][0] = o[0]; T[0][1] = o[1]; T[0][2] = o[2]; T[1][0] = o[3]; T[1][1] = o[4]; T[1][2] = o[5]; T[2][0] = o[6]; T[2][1] = o[7]; T[2][2] = o[8]; T[3][0] = o[9]; T[3][2] = Math.abs(o[9]) > 1e-3 ? klemm(o[10] / o[9], -1, 1) : 0; T[4][2] = 0; for (let n = 0; n < 5; n++) T[n][2] += this.dx; return T;
  }
}
/* Feste Beiwerte ohne Kennfeld, für Vergleichswagen aus veröffentlichten Daten */
export class FesteLuft { constructor(f, d) { this.typ = { ca: f.caV + f.caH, cw: f.cwA, caV: f.caV, caH: f.caH }; this.f = f; this.T = [[0, 0, d.lf, 0], [0, 0, 0, f.hoehe], [0, 0, -d.lr, 0]]; } lies(hv, hh, fv, fh) { const { f, T } = this; T[0][0] = f.caV - (f.flachCaV || 0) * fv; T[1][1] = f.cwA - (f.flachCw || 0) * fh; T[2][0] = f.caH - (f.flachCaH || 0) * fh; return T; } }
