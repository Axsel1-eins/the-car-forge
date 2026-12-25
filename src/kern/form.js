/* Die Form des Autos als Zahlen. Das 3D-Modell und der Aerodynamik-Rechner lesen dieselben Daten: Was man sieht, wird auch gerechnet.
   Ursprung am Boden unter dem Schwerpunkt, x nach vorne, y nach oben, z nach rechts, Meter. Maßkästen nach FIA Abschnitt C 2026, Anhang der Bezugsvolumen (Ausgabe 17). */
import { sin, cos, atan2, asin, pow, klemm, PI } from './mathe.js';

/* Glatte Kurve durch Stützpunkte, die nirgends überschwingt. X muss steigen */
export function kurve(X, Y) { const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return x => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, u = 1 - t; return Y[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + Y[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u; }; }
/* Querschnitte S: [x, oben, unten, halbe Breite, Höhe der breitesten Stelle, Ecke oben, Ecke unten, Versatz z, Einzug unten] von vorne nach hinten → Funktionen von x */
export const spanten = S => { const X = S.map(s => -s[0]); return Array.from({ length: 8 }, (_, i) => { const f = kurve(X, S.map(s => s[i + 1] ?? [0, 0, 0, 0, 2.4, 2.6, 0, 0][i])); return x => f(-x); }); };

/* Karosserie aus drei Hüllen. H: Vorderachse, B: Hinterachse */
export const karosse = (H, B) => {
  const hx = H - 1.93, sx = H - 1.36; return {
    zelle: [[H + 1.02, .262, .196, .078, .229, 2.6, 2.6], [H + .92, .292, .184, .112, .236, 2.7, 2.8], [H + .70, .330, .180, .128, .252, 2.7, 2.9], [H + .40, .384, .186, .148, .285, 2.7, 3], [H + .05, .458, .194, .172, .33, 2.9, 3], [H - .35, .540, .150, .205, .36, 3.1, 3], [H - .80, .604, .085, .262, .38, 3.2, 3.2], [H - 1.10, .632, .070, .300, .40, 3.2, 3.4], [H - 1.35, .655, .065, .325, .42, 3.2, 3.6], [H - 1.70, .675, .062, .335, .43, 3.2, 3.8], [H - 2.02, .690, .062, .325, .43, 3.0, 4], [H - 2.35, .640, .062, .28, .42, 2.8, 4], [H - 2.75, .55, .062, .22, .40, 2.6, 4]],
    haube: [[hx, .985, .70, .112, .87, 3.2, 3.2], [hx - .10, 1.002, .62, .135, .84, 3, 3], [hx - .32, .992, .45, .175, .70, 2.5, 2.8], [hx - .62, .935, .30, .200, .52, 2.2, 2.8], [hx - .95, .835, .22, .185, .42, 2.0, 2.8], [B + .20, .690, .20, .140, .36, 2.0, 2.8], [B - .10, .560, .21, .095, .33, 2.1, 2.8], [B - .34, .455, .24, .062, .32, 2.3, 2.8]],
    kasten: [[sx, .640, .455, .235, .55, 4.6, 4.6, .485, 0], [sx - .14, .652, .375, .262, .53, 4, 3.6, .468, .18], [sx - .42, .648, .235, .288, .49, 3.4, 2.8, .448, .46], [sx - .78, .600, .125, .292, .42, 3, 2.6, .420, .50], [sx - 1.15, .492, .085, .268, .32, 2.8, 2.6, .372, .34], [sx - 1.50, .350, .072, .212, .22, 2.6, 2.6, .310, .16], [B + .16, .225, .072, .135, .15, 2.4, 2.6, .235, 0]]
  };
};

/* Entwurf der Teile, die Luft lenken.
   Blatt: Schnitte [z, x der Nase ab der Achse, y der Nase, Tiefe, Anstieg bis zur Hinterkante, Dicke, Wölbung], Dicke und Wölbung im Verhältnis zur Tiefe.
   klappe: welche Blätter sich gemeinsam flach stellen, um die Achse von a nach b, um den Winkel flach (rad). winkel: zusätzlicher Anstellwinkel der Klappe (rad), das ist die Einstellung im Setup.
   platte: Endplatte als Reihen von unten nach oben, je [vorderes x, hinteres x, y, z]. null: die Reihe, an der die Blätter ansetzen. */
export const ENTWURF = {
  vorn: {
    blaetter: [
      [[0, 1.235, .126, .26, .009, .1, .025], [.13, 1.205, .128, .265, .013, .1, .030], [.4, 1.12, .142, .27, .020, .1, .038], [.6, 1.045, .164, .25, .018, .1, .034], [.675, 1.015, .174, .24, .015, .09, .030]],
      [[.135, .950, .152, .156, .045, .09, .037], [.26, .911, .160, .173, .058, .09, .046], [.4, .861, .175, .185, .064, .09, .046], [.6, .801, .196, .174, .057, .09, .046], [.675, .786, .202, .166, .050, .08, .037]],
      [[.135, .807, .208, .109, .039, .08, .026], [.26, .751, .230, .132, .054, .08, .035], [.4, .690, .253, .145, .063, .08, .044], [.6, .641, .266, .131, .052, .08, .035], [.675, .632, .264, .127, .044, .07, .035]]
    ],
    klappe: { teile: [1, 2], a: [.925, .160, .135], b: [.760, .211, .675], flach: .34 }, winkel: 0, bau: { stoff: 'cfk', wand: .0016 },
    platte: [[1.035, .475, .118, .678], null, [.930, .540, .375, .678]]
  },
  heck: {
    blaetter: [
      [[0, -.170, .838, .270, .026, .11, .085], [.25, -.170, .840, .270, .026, .11, .085], [.43, -.170, .858, .265, .022, .10, .065], [.555, -.170, .875, .260, .018, .09, .045]],
      [[0, -.450, .873, .112, .042, .09, .05], [.30, -.450, .875, .112, .041, .09, .05], [.555, -.445, .902, .108, .026, .08, .04]],
      [[0, -.556, .914, .076, .033, .09, .04], [.30, -.556, .915, .076, .032, .09, .04], [.555, -.550, .927, .076, .020, .08, .03]]
    ],
    klappe: { teile: [1, 2], a: [-.590, .930, 0], b: [-.590, .930, .555], flach: .42 }, winkel: 0, bau: { stoff: 'cfk', wand: .0008 },
    platte: [[-.430, -.640, .335, .362], [-.330, -.690, .480, .372], [-.200, -.750, .720, .557], null]
  },
  /* Radaufhängung, Punkte und Zählweise wie in lenker.js. Die Punkte halten beim Einfedern die Spur auf 0,02 Grad genau, das Rollzentrum liegt vorne 33 und hinten 44 mm hoch */
  lenkerV: { uv: [.22, .190, .165], uh: [-.32, .201, .195], ua: [.004, .215, .715], ov: [.24, .420, .165], oh: [-.30, .404, .185], oa: [-.014, .485, .690], si: [.15, .319, .165], sa: [.125, .370, .705], di: [-.04, .495, .175], da: [-.012, .245, .690], sturz: -3, spur: -.1, bau: { stoff: 'cfk', breit: .054, dick: .020, wand: .0035 } },
  lenkerH: { uv: [.40, .225, .160], uh: [-.18, .190, .080], ua: [0, .215, .640], ov: [.34, .435, .130], oh: [-.20, .415, .080], oa: [0, .495, .620], si: [-.14, .298, .080], sa: [-.13, .340, .635], di: [.12, .150, .170], da: [.02, .460, .600], sturz: -1.5, spur: .1, bau: { stoff: 'cfk', breit: .054, dick: .020, wand: .0035 } },
  /* Unterboden: Mitte tief, außen um stufe höher, hinten der Diffusor. x vorne ab der Vorderachse, hinten ab der Hinterachse; hoehe: Anstieg des Diffusors; kante: Abstand der Seitenkante zur äußeren Fläche */
  boden: { start: -.42, voll: -1.10, ende: -.300, diffusor: .525, mitte: .30, breit: .715, stufe: .050, hoehe: .115, diffBreit: .345, kante: .012, planke: .010, bau: { stoff: 'cfk', haut: .0006, kern: .012 } },
  ballast: 0
};
/* Entwurf mit anders eingestellten Klappen, Winkel in rad: mehr heißt steiler */
export const mitWinkel = (vorn, heck, E = ENTWURF) => ({ ...E, vorn: { ...E.vorn, winkel: vorn }, heck: { ...E.heck, winkel: heck } });
/* Höhe der Bezugsebene über der Straße an jeder Stelle, bei stehendem Auto; hv und hh: Luft unter der Planke an Vorder- und Hinterachse */
export const standhoehe = d => { const L = d.lf + d.lr, a = d.lf - .35, b = -d.lr + .35, m = (d.boden.vorn - d.boden.hinten) / (a - b); return { hv: d.boden.vorn + m * .35, hh: d.boden.hinten - m * .35, L }; };

/* Drehung der Klappe: Punkt p um die Achse a–b um den Winkel w. Positiv: Nase nach oben, das Blatt wird flacher */
export function kippe(p, a, b, w) { if (!w) return p; const n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), [x, y, z] = n.map(v => v / l), r = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], c = cos(w), s = sin(w), q = (x * r[0] + y * r[1] + z * r[2]) * (1 - c); return [a[0] + r[0] * c + (y * r[2] - z * r[1]) * s + x * q, a[1] + r[1] * c + (z * r[0] - x * r[2]) * s + y * q, a[2] + r[2] * c + (x * r[1] - y * r[0]) * s + z * q]; }
/* Ein Blatt: an der Stelle z und t (0 Nase, 1 Hinterkante) die Mittellinie, dazu die Profildicke. Dicke nach der NACA-Reihe mit vier Ziffern, hinten geschlossen */
export function blatt(P) { const Z = P.map(p => p[0]), F = [1, 2, 3, 4, 5, 6].map(i => kurve(Z, P.map(p => p[i]))); return { von: Z[0], bis: Z[Z.length - 1], an(z, t) { const [x0, y0, l, st, d, w] = F.map(g => g(z)); return [x0 - t * l, y0 + st * (t * .45 + t * t * .55) - w * l * 4 * t * (1 - t), 10 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t * t * t - .1036 * t * t * t * t) * d * l, l]; } }; }

/* Außenhaut für den Aerodynamik-Rechner: Räder und Karosserie als geschlossene Körper, nur die rechte Hälfte. Der Boden ist die Straße, die Luft darunter rechnet der Kanal */
const innen = (Q, x, y, z) => { const [ob, un, br, mi, eo, eu, vz, ein] = Q.map(f => f(x)), auf = y > mi, h = auf ? ob - mi : mi - un; if (!(h > 0) || !(br > 0)) return false; const e = auf ? eo : eu, b = Math.abs(y - mi) / h; if (b >= 1) return false; const a = Math.abs(z - vz) / (br * (auf || !ein ? 1 : 1 - ein * pow(b, 1.4) * (z > vz ? 1 : .15))); return a < 1 && pow(a, e) + pow(b, e) < 1; };
export function huelle(H, B, { n = 22, m = 10 } = {}) {
  const T = Object.values(karosse(H, B)).map(S => ({ Q: spanten(S), a: S[0][0], b: S[S.length - 1][0] })), da = (t, x) => x <= t.a && x >= t.b, a = H + 1.02, b = B - .34, v = H - .95, h = B + .30, R = [], st = kurve([0, .10, .28, .5, .78, .93, 1], [0, .055, .24, .47, .78, .94, 1]);
  /* Sohle: vorne und hinten schwebt der Körper über der Straße, dazwischen reicht er bis zum Boden */
  const sohle = x => { if (x > v) { const u = klemm((H - .45 - x) / .5, 0, 1); return T[0].Q[1](x) * (1 - .35 * u * u * (3 - 2 * u)); } if (x < h) { const u = klemm((h - x) / .5, 0, 1); return .10 + .14 * u; } return 0; };
  R.push(Array.from({ length: m + 1 }, () => [a + .06, .206, 0])); for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * st(i / n), so = sohle(x), oben = Math.max(...T.map(t => da(t, x) ? t.Q[0](x) : 0)), my = so ? so + (oben - so) * .4 : 0, drin = (y, z) => T.some(t => da(t, x) && innen(t.Q, x, y, z)), ring = [];
    for (let j = 0; j <= m; j++) { const w = so ? -PI / 2 + PI * j / m : PI / 2 * j / m, dy = sin(w), dz = j === m || so && j === 0 ? 0 : cos(w), in_ = r => { const y = my + dy * r, z = dz * r; return so ? y > so && drin(y, z) : drin(Math.max(y, .10), z); }; let r = 0; for (let k = 90; k > 0; k--) if (in_(k * .012)) { r = k * .012; break; } let lo = r, hi = r + .012; for (let k = 0; k < 9; k++) { const q = (lo + hi) / 2; if (in_(q)) lo = q; else hi = q; } ring.push([x, my + dy * lo, dz * lo]); } R.push(ring);
  } R.push(Array.from({ length: m + 1 }, () => [b - .10, .33, 0])); return R;
}
/* Rad als Trommel, unten von der Straße abgeschnitten, Flächen zeigen nach außen. n Felder rundum, dazu innen und außen je ein Ring */
export function trommel(x, z, R, b, { n = 12 } = {}) { const tief = .012, w0 = asin(klemm((R - tief) / R, -1, 1)), P = []; for (const [r, q] of [[.05, 0], [1, 0], [1, .5], [1, 1], [.05, 1]]) { const zz = z - b / 2 + b * q; P.push(Array.from({ length: n + 1 }, (_, j) => { const w = -w0 + (PI + 2 * w0) * j / n; return [x + cos(w) * R * r, R - tief + sin(w) * R * r, zz]; })); } return P; }
