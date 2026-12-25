/* Radaufhängung mit doppelten Querlenkern, als echte Geometrie gerechnet.
   Sechs Streben halten den Radträger: je zwei Beine oben und unten, die Spurstange und die Druckstrebe. Alle sind an beiden Enden gelenkig.
   Aus den Punkten folgt alles Weitere: Sturz und Spur beim Einfedern, wie stark Seitenkraft und Bremsen das Auto anheben (Rollzentrum, Nickausgleich), die Lenkwinkel
   links und rechts und die Kraft in jeder Strebe.
   Punkte für die rechte Seite: x ab der Achse nach vorne, y ab der Straße nach oben, z ab der Mitte nach außen, in Metern, bei stehendem Auto.
   uv, uh, ua: unterer Lenker innen vorne, innen hinten, außen; ov, oh, oa: oberer Lenker; si, sa: Spurstange innen, außen; di, da: Druckstrebe innen, außen.
   sturz und spur in Grad: Sturz negativ heißt oben nach innen geneigt, Spur positiv heißt vorne nach innen (Vorspur). */
import { sin, cos, atan2, asin, klemm, PI } from './mathe.js';
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lang = a => Math.sqrt(mal(a, a)), eins = a => { const l = lang(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const GRAD = PI / 180, STREBEN = ['ov', 'oh', 'uv', 'uh', 's', 'd'];      // Reihenfolge der Streben: oben vorne, oben hinten, unten vorne, unten hinten, Spurstange, Druckstrebe
/* Welche Punkte gehören zu welcher Strebe: innen, außen */
export const ENDEN = { ov: ['ov', 'oa'], oh: ['oh', 'oa'], uv: ['uv', 'ua'], uh: ['uh', 'ua'], s: ['si', 'sa'], d: ['di', 'da'] };

const dreh = (p, a, n, w) => { const r = minus(p, a), c = cos(w), s = sin(w), k = kreuz(n, r), q = mal(n, r) * (1 - c); return [a[0] + r[0] * c + k[0] * s + n[0] * q, a[1] + r[1] * c + k[1] * s + n[1] * q, a[2] + r[2] * c + k[2] * s + n[2] * q]; };
/* Achsenkreuz am Radträger aus seinen drei Gelenken */
const kreuzbein = (u, o, s) => { const a = eins(minus(o, u)), n = eins(kreuz(a, minus(s, u))); return [a, kreuz(n, a), n]; };

export class Aufhaengung {
  /* L: Punkte wie oben, rad: { R: Halbmesser, tief: Einfederung des Reifens im Stand, spur: Spurweite } */
  constructor(L, rad) {
    this.L = L; this.rad = rad; const st = (L.sturz || 0) * GRAD, sp = (L.spur || 0) * GRAD; this.C0 = [0, rad.R - rad.tief, rad.spur / 2 + (rad.R - rad.tief) * sin(st)]; this.a0 = [sin(sp) * cos(st), -sin(st), cos(sp) * cos(st)];      // Spurweite gilt am Boden; Drehachse des Rades, zeigt nach außen
    this.nu = eins(minus(L.uv, L.uh)); this.no = eins(minus(L.ov, L.oh)); this.K0 = kreuzbein(L.ua, L.oa, L.sa); this.fest = { t: lang(minus(L.oa, L.ua)), su: lang(minus(L.sa, L.ua)), so: lang(minus(L.sa, L.oa)), s: lang(minus(L.sa, L.si)), d: lang(minus(L.da, L.di)) };
    const m = plus(L.ov, this.no, mal(minus(L.oa, L.ov), this.no)), e = minus(L.oa, m); this.mo = m; this.ro = lang(e); this.e1 = eins(e); this.e2 = kreuz(this.no, this.e1); this.seite = mal(minus(L.si, L.ua), kreuz(minus(L.oa, L.ua), minus(L.sa, L.ua)));
  }
  /* Stellung bei gedrehtem unteren Lenker (w in rad) und verschobener Zahnstange (z in m). null: so lässt es sich nicht zusammenbauen */
  lage(w, z = 0) {
    const L = this.L, f = this.fest, ua = dreh(L.ua, L.uv, this.nu, w), g = minus(this.mo, ua), A = 2 * this.ro * mal(g, this.e1), B = 2 * this.ro * mal(g, this.e2), C = f.t * f.t - mal(g, g) - this.ro * this.ro, D = A * A + B * B - C * C; if (!(D >= 0)) return null;
    const S = Math.sqrt(D), N = A * A + B * B, k1 = [(A * C + B * S) / N, (B * C - A * S) / N], k2 = [(A * C - B * S) / N, (B * C + A * S) / N], [c, s] = k1[0] > k2[0] ? k1 : k2, oa = plus(plus(this.mo, this.e1, this.ro * c), this.e2, this.ro * s);      // von den zwei Schnittpunkten der, der näher an der Ausgangslage liegt
    /* Gelenk der Spurstange: Abstand zu drei Punkten bekannt */
    const si = [L.si[0], L.si[1], L.si[2] + z], ex = eins(minus(oa, ua)), v = minus(si, ua), i = mal(ex, v), ey = eins(plus(v, ex, -i)), ez = kreuz(ex, ey), j = mal(ey, v), x = (f.su * f.su - f.so * f.so + f.t * f.t) / (2 * f.t), y = (f.su * f.su - f.s * f.s + i * i + j * j - 2 * i * x) / (2 * j), q = f.su * f.su - x * x - y * y; if (!(q >= 0)) return null;
    const h = Math.sqrt(q), M = plus(plus(ua, ex, x), ey, y), vz = mal(ez, kreuz(minus(oa, ua), minus(si, ua))) * this.seite, sa = [plus(M, ez, h), plus(M, ez, -h)].sort((a, b) => lang(minus(a, L.sa)) - lang(minus(b, L.sa)))[0], K = kreuzbein(ua, oa, sa), K0 = this.K0;
    const R = [0, 1, 2].map(r => [0, 1, 2].map(s => K[0][r] * K0[0][s] + K[1][r] * K0[1][s] + K[2][r] * K0[2][s])), mit = p => { const d = minus(p, L.ua); return [ua[0] + mal(R[0], d), ua[1] + mal(R[1], d), ua[2] + mal(R[2], d)]; }, a = [mal(R[0], this.a0), mal(R[1], this.a0), mal(R[2], this.a0)], rad = mit(this.C0), d = [a[0] * a[1], a[1] * a[1] - 1, a[2] * a[1]], l = lang(d), P = plus(rad, d, (this.rad.R - this.rad.tief) / l);
    return { ua, oa, sa, si, da: mit(L.da), rad, a, P, R, vz, mit };
  }
  /* Stellung bei einem Radhub q (m, einfedern positiv) */
  bei(q, z = 0) {
    const arm = Math.max(.1, this.L.ua[2] - (this.L.uv[2] + this.L.uh[2]) / 2); let a = 0, A = this.lage(0, z); if (!A) return null; const y0 = this.C0[1]; let fa = A.rad[1] - y0 - q, b = klemm(-fa / arm, -.6, .6) * (this.nu[0] > 0 ? -1 : 1); if (Math.abs(fa) < 1e-12) return A;
    for (let n = 0; n < 30; n++) { const B = this.lage(b, z); if (!B) return null; const fb = B.rad[1] - y0 - q; if (Math.abs(fb) < 1e-11) return B; if (fb === fa) return B; const c = b - fb * (b - a) / (fb - fa); a = b; fa = fb; b = klemm(c, -1.2, 1.2); } return this.lage(b, z);
  }
  /* Kennwerte bei Hub q und Zahnstange z, Ableitungen je Meter Hub */
  werte(q, z = 0) {
    const h = 5e-4, m = this.bei(q, z), a = this.bei(q - h, z), b = this.bei(q + h, z); if (!m || !a || !b) return null;
    /* Punkt, der im Radträger festsitzt: Wohin wandert er beim Einfedern? */
    const zurueck = p => { const d = minus(p, m.ua), R = m.R, L = this.L.ua; return [L[0] + R[0][0] * d[0] + R[1][0] * d[1] + R[2][0] * d[2], L[1] + R[0][1] * d[0] + R[1][1] * d[1] + R[2][1] * d[2], L[2] + R[0][2] * d[0] + R[1][2] * d[1] + R[2][2] * d[2]]; }, weg = p => { const o = zurueck(p); return minus(b.mit(o), a.mit(o)).map(v => v / (2 * h)); }, P = weg(m.P), C = weg(m.rad), l = x => lang(minus(x.da, this.L.di)), L = this.L;
    return { sturz: -asin(klemm(m.a[1], -1, 1)), lenk: atan2(-m.a[0], m.a[2]), P, C, kipp: (P[0] - C[0]) / Math.max(.05, m.rad[1] - m.P[1]), i: (l(a) - l(b)) / (2 * h), druck: l(m), nachlauf: (p => p[0] - m.P[0])(plus(m.ua, minus(m.oa, m.ua), -m.ua[1] / (m.oa[1] - m.ua[1]))), dz: m.P[2] - this.rad.spur / 2, dx: m.P[0], m };
  }
  /* Kraft in jeder Strebe (Zug positiv) für je 1 N am Rad: [längs in der Radmitte, quer nach außen am Boden, Last am Boden] und 1 Nm Bremsmoment */
  streben(q = 0, z = 0) {
    const m = this.bei(q, z), L = this.L; if (!m) return null; const innen = { ov: L.ov, oh: L.oh, uv: L.uv, uh: L.uh, s: m.si, d: L.di }, aussen = { ov: m.oa, oh: m.oa, uv: m.ua, uh: m.ua, s: m.sa, d: m.da }, G = Array.from({ length: 6 }, () => new Array(10).fill(0)), O = m.rad;
    STREBEN.forEach((n, k) => { const u = eins(minus(innen[n], aussen[n])), M = kreuz(minus(aussen[n], O), u); for (let e = 0; e < 3; e++) { G[e][k] = u[e]; G[3 + e][k] = M[e]; } });
    const F = [[[1, 0, 0], O], [[0, 0, 1], m.P], [[0, 1, 0], m.P]]; F.forEach(([f, p], k) => { const M = kreuz(minus(p, O), f); for (let e = 0; e < 3; e++) { G[e][6 + k] = -f[e]; G[3 + e][6 + k] = -M[e]; } }); for (let e = 0; e < 3; e++) G[3 + e][9] = m.a[e];      // die Bremse will den Radträger mit dem Rad mitdrehen: vorwärts rollend also nach vorne unten, um −z
    for (let c = 0; c < 6; c++) { let p = c; for (let r2 = c + 1; r2 < 6; r2++) if (Math.abs(G[r2][c]) > Math.abs(G[p][c])) p = r2; if (Math.abs(G[p][c]) < 1e-9) return null; [G[c], G[p]] = [G[p], G[c]]; for (let r2 = 0; r2 < 6; r2++) if (r2 !== c) { const f = G[r2][c] / G[c][c]; if (f) for (let k = c; k < 10; k++) G[r2][k] -= f * G[c][k]; } }
    return STREBEN.map((n, k) => ({ name: n, je: [6, 7, 8, 9].map(e => G[k][e] / G[k][k]), lang: lang(minus(innen[n], aussen[n])) }));
  }
}

/* Tabelle fürs Fahren: Hub von −5 bis +7 cm, vorne dazu die Zahnstange. Werte je Feld: Sturz, Lenkwinkel, dPx, dPz, dCx, Übersetzung der Feder, Federweg */
export const HUB = 25, HUB0 = -.05, HUBS = .005, SPALTEN = 7;
export class Tabelle {
  constructor(L, rad, lenkt = 0, iNenn = null) {
    const A = this.A = new Aufhaengung(L, rad), nz = this.nz = lenkt ? 13 : 1, W = this.W = new Float64Array(HUB * nz * SPALTEN); this.zMax = lenkt; this.ok = true; const nenn = iNenn ?? A.werte(0)?.i ?? 1;
    for (let j = 0; j < nz; j++) { const z = nz > 1 ? -lenkt + 2 * lenkt * j / (nz - 1) : 0; let s = 0, alt = 0; const Z = []; for (let i = 0; i < HUB; i++) { const w = A.werte(HUB0 + i * HUBS, z); if (!w) { this.ok = false; return; } const mr = Math.abs(w.i / nenn); if (i) s += (mr + alt) / 2 * HUBS; alt = mr; Z.push([w.sturz, w.lenk, w.P[0], w.P[2], w.C[0], mr, s]); } const s0 = Z[10][6]; Z.forEach((v, i) => { v[6] -= s0; W.set(v, (j * HUB + i) * SPALTEN); }); }
    this.o = new Float64Array(SPALTEN); this.mr0 = this.lies(0, 0)[5]; this.S = A.streben(); if (!this.S) this.ok = false;
  }
  lies(q, z = 0) {
    const x = klemm((q - HUB0) / HUBS, 0, HUB - 1.000001), i = Math.floor(x), a = x - i, W = this.W, o = this.o; let k = i * SPALTEN, r = 0, b = 0; if (this.nz > 1) { const y = klemm((z + this.zMax) / (2 * this.zMax) * (this.nz - 1), 0, this.nz - 1.000001), j = Math.floor(y); b = y - j; k += j * HUB * SPALTEN; r = HUB * SPALTEN; }
    for (let n = 0; n < SPALTEN; n++) { const p = W[k + n] * (1 - a) + W[k + n + SPALTEN] * a; o[n] = r ? p * (1 - b) + (W[k + r + n] * (1 - a) + W[k + r + n + SPALTEN] * a) * b : p; } return o;
  }
}
/* Wie weit die Zahnstange fahren muss, bis das kurvenäußere Rad so weit einschlägt (rad) */
export function zahnstange(L, rad, winkel) { const A = new Aufhaengung(L, rad); let a = 0, b = .12; const w = z => { const m = A.lage(0, -z); return m ? Math.abs(atan2(-m.a[0], m.a[2])) : 9; }; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (w(m) < winkel) a = m; else b = m; } return (a + b) / 2; }
/* Rollzentrum: Höhe über der Straße, auf der sich das Auto beim Wanken dreht. Aus der Bahn des Aufstandspunkts, wie beim Zeichnen mit den Momentanpolen */
export const rollzentrum = (T, spur, z = 0) => T.A.werte(0, z).P[2] * spur / 2;
