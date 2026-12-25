/* Was der Windkanal zeigt: Messwerte je Teil, Druck auf der Oberfläche und Rauchfäden. Läuft im Arbeiter (arbeiter.js), damit das Bild flüssig bleibt. */
import { rechne } from '../kern/luft.js'; import { klemm } from '../kern/mathe.js'; import { Netz, STOFF, farbe } from './modelle.js';
/* Farbe zum Druckbeiwert: blau ist Sog (schnelle Luft), grau unverändert, orange Stau (langsame Luft). Dieselbe Skala gilt für den Rauch, denn cp = 1 − Tempo² */
const SOG = farbe('#1f7ae0'), RUHE = farbe('#c4c8ce'), STAU = farbe('#e2581a'); export const CPMIN = -3;
export function cpFarbe(cp) { const u = cp < 0 ? Math.min(1, Math.sqrt(cp / CPMIN)) : Math.min(1, cp), z = cp < 0 ? SOG : STAU; return RUHE.map((v, i) => v + (z[i] - v) * u); }
export const TEILE = ['vorn', 'boden', 'heck', 'rumpf', 'raeder'];
export function werte(r) { return { teile: Object.fromEntries(TEILE.map(n => [n, [r[n].ca, r[n].cw]])), ca: r.ca, cw: r.cw, vorne: r.anteilV, guete: r.guete, abriss: [r.vorn.abriss, r.heck.abriss], unten: r.boden.verlauf.map(([x, cp]) => [x, cp]) }; }
export const messen = (E, d, lage) => rechne(E, d, lage);

/* Das Rechengitter als farbiges Netz: Karosserie, Räder und beide Seiten jedes Flügels */
export function druckNetz(r) {
  const N = new Netz(), s = r.s, S = STOFF.daten, haut = (P, C, zu = false) => { for (const m of [false, true]) { const Q = m ? P.map(z => [...z].reverse().map(([x, y, q]) => [x, y, -q])) : P, D = m ? C.map(z => [...z].reverse()) : C; N.haut(Q, (p, i, j) => cpFarbe(D[i][j]), S, zu); } };
  /* Werte der Felder auf die Ecken mitteln */
  const ecken = (m, n, wert) => Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { let a = 0, k = 0; for (const p of [i - 1, i]) for (const q of [j - 1, j]) if (p >= 0 && q >= 0 && p < m && q < n) { const v = wert(p, q); if (v !== null) { a += v; k++; } } return k ? a / k : 0; }));
  for (const k of s.ko) haut(k.P, ecken(k.zeilen, k.spalten, (i, j) => { const q = k.von[i * k.spalten + j]; return q < 0 ? null : r.cp[q]; }), k.name !== 'rumpf');
  for (const f of s.fl) for (const seite of [1, -1]) {
    const C = ecken(f.m, f.n, (i, j) => { const T = f.streifen[j], R = s.R[f.r0 + i * f.n + j], sog = T.F[0] * R.n[0] + T.F[1] * R.n[1] + T.F[2] * R.n[2] > 0 ? 1 : -1, v = Math.max(0, T.V[i] + sog * seite * Math.abs(T.saug[i]) / 2); return 1 - v * v; });
    const P = f.P.map((z, i) => z.map((p, j) => { const h = f.dicke ? Math.max(.0015, f.dicke[i][j] / 2) * seite : 0; return [p[0], p[1] + h, p[2] + (f.dicke ? 0 : .003 * seite)]; })); if (f.dicke ? seite > 0 : seite < 0) haut(P.map(z => [...z].reverse()), C.map(z => [...z].reverse())); else haut(P, C);
  } const n = N.fertig(); return { v: n.v, i: n.i };
}

/* Wo der Rauch beginnt: [Höhe, seitlich]. Seitliche Fäden gibt es links und rechts gleich */
export const RAUCH = { aus: [], mitte: [.10, .20, .27, .34, .42, .50, .58, .66, .74, .82, .90, .98, 1.06, 1.16].map(y => [y, .012]), fluegel: [...[.12, .20, .28].flatMap(y => [.16, .34, .52, .66, .76].map(z => [y, z])), ...[.86, .98].flatMap(y => [.15, .42].map(z => [y, z]))], raeder: [.08, .22, .36, .50, .64, .78].flatMap(y => [.70, .86, 1.0].map(z => [y, z])) };
/* Luft an einem Punkt für den Rauch. Die Felder der Körper sind grob, dicht davor stimmt die Strömung nicht mehr.
   Darum zählt dort das Tempo etwas weiter außen, und der Anteil quer zur Wand wird bis zur Wand hin null: Der Faden gleitet außen entlang. p rückt dabei höchstens ein wenig nach außen */
const NAH = .10, LUFT = .025; function wind(s, p, koerper) {
  let n = null, h = NAH; if (koerper) for (const k of s.ko) { const rund = k.name !== 'rumpf'; let best = null, w = rund ? -1e9 : 1e9, hoch = 0; for (const i of k.von) { if (i < 0) continue; const q = s.Q[i], x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2], a = x * q[3] + y * q[4] + z * q[5]; if (rund) { if (a > w) { w = a; best = q; hoch = a; } } else { const r = x * x + y * y + z * z; if (r < w) { w = r; best = q; hoch = a; } } } if (best && hoch < h && hoch > -.3 && (rund || w < .16)) { h = hoch; n = best.slice(3, 6); } }
  if (!n) return s.tempo(...p); const V = s.tempo(...p.map((q, i) => q + n[i] * (NAH - h))), vn = V[0] * n[0] + V[1] * n[1] + V[2] * n[2]; if (vn < 0) { const k = 1 - klemm((h - LUFT) / (NAH - LUFT), 0, 1); for (let i = 0; i < 3; i++) V[i] -= vn * n[i] * k; } if (h < LUFT) { const d = Math.min(.03, LUFT - h); for (let i = 0; i < 3; i++) p[i] += n[i] * d; } return V;
}
/* Ein Faden: Punkte [x, y, z, Zeit, Druckbeiwert]. Bleibt er an einer Stelle hängen, endet er dort */
export function faden(s, d, y, z) {
  const P = [], ende = -d.lr - 2.7; let p = [d.lf + 2.1, y, z], zeit = 0; for (let n = 0; n < 190 && p[0] > ende; n++) {
    const nah = p[0] < d.lf + 1.5 && p[0] > -d.lr - 1, V = wind(s, p, nah), v = Math.max(.05, Math.hypot(...V)); P.push([...p, zeit, 1 - v * v]); const ds = nah ? .06 : .11, m = p.map((q, i) => q + V[i] / v * ds / 2), W = wind(s, m, nah), w = Math.max(.05, Math.hypot(...W)); p = p.map((q, i) => q + W[i] / w * ds); if (p[1] < .008) p[1] = .008; if (z > .02 && p[2] < .006) p[2] = .006; zeit += ds / Math.max(.25, w); if (n > 30 && Math.hypot(...p.map((q, i) => q - P[n - 24][i])) < .35) { P.length = n - 20; break; }
  } return P;
}
/* Fäden als dünne Rohre. einfach: feste Farbe für den einfachen Zeichner, sonst steckt in der Farbe [Druck, Zeit, Nummer] und die Grafikkarte lässt den Rauch wandern */
export function rauchNetz(faeden, einfach = false) {
  const N = new Netz(); faeden.forEach((F, nr) => { for (const m of F[0][2] > .02 ? [1, -1] : [1]) N.rohr(F.map(p => [p[0], p[1], p[2] * m]), t => (einfach ? .006 : .009) * (1 + t * .9), (p, i) => { const f = F[Math.min(i, F.length - 1)]; return einfach ? cpFarbe(f[4]) : [f[4], f[3], nr * .37]; }, einfach ? STOFF.licht : STOFF.rauch, einfach ? 5 : 8); }); const n = N.fertig(); return n;
}
