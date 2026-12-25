/* Zusammenstöße zwischen Autos. Von oben gesehen ist jedes Auto ein Rechteck von der Spitze des Frontflügels bis zum Heckflügel, so breit wie die Reifen.
   Wo sich zwei überdecken, drückt eine harte Feder sie auseinander, dazu kommt Reibung. Beim Trennen ist die Kraft viel kleiner: Ein Aufprall schluckt Energie.
   Die Kraft wirkt auf beide gleich stark und entgegengesetzt, darum bleibt der gemeinsame Schwung erhalten. */
import { klemm, hyp } from './mathe.js';
const VORN = 1.02, HINTEN = 0.86, BREIT = 0.95, HART = 700000, SCHLUCK = 14000, MAX = 150000 /* die Nase gibt nach, dahinter wird es hart */, REIB = 0.22, HOCH = 0.34;
export const umriss = d => ({ v: d.lf + VORN, h: -d.lr - HINTEN, b: BREIT });
const r = [0, 0, 0], q = [0, 0, 0], ta = [0, 0, 0], tb = [0, 0, 0];

/* Ein Paar prüfen. melde(a, b, tempo, ortA, ortB) bei jedem frischen Treffer: Tempo senkrecht zur Berührung in m/s, Orte in Autoachsen */
export function stosse(a, b, melde) {
  const A = a.k, B = b.k, dx = B.p[0] - A.p[0], dz = B.p[2] - A.p[2]; if (dx * dx + dz * dz > 34 || Math.abs(B.p[1] - A.p[1]) > 1.1) return false;
  const U = a.umriss ||= umriss(a.d), V = b.umriss ||= umriss(b.d), l1 = hyp(A.R[0], A.R[6]), l2 = hyp(B.R[0], B.R[6]), ax = A.R[0] / l1, az = A.R[6] / l1, bx = B.R[0] / l2, bz = B.R[6] / l2;      // Fahrtrichtungen, quer dazu ist (-z, x)
  const am = (U.v + U.h) / 2, bm = (V.v + V.h) / 2, al = (U.v - U.h) / 2, bl = (V.v - V.h) / 2, cx = dx + bx * bm - ax * am, cz = dz + bz * bm - az * am, co = Math.abs(ax * bx + az * bz), si = Math.abs(ax * bz - az * bx);
  let tief = 1e9, nx = 0, nz = 0; for (let i = 0; i < 4; i++) { const x = i === 0 ? ax : i === 1 ? -az : i === 2 ? bx : -bz, z = i === 0 ? az : i === 1 ? ax : i === 2 ? bz : bx, w = cx * x + cz * z, u = i === 0 ? al + bl * co + V.b * si : i === 1 ? U.b + bl * si + V.b * co : i === 2 ? bl + al * co + U.b * si : V.b + al * si + U.b * co, t = u - Math.abs(w); if (t <= 0) return false; if (t < tief) { tief = t; const s = w > 0 ? 1 : -1; nx = x * s; nz = z * s; } }      // Trennachse mit der kleinsten Überdeckung, zeigt von a nach b
  /* Berührpunkte: Ecken des einen im anderen */
  let n = 0, sx = 0, sz = 0; const ecken = (kx, kz, ux, uz, mitte, lang, breit, K, x0, z0, ex, ez, m2, L2, b2) => { for (let i = 0; i < 4; i++) { const p = mitte + (i & 1 ? lang : -lang), s = i & 2 ? breit : -breit, X = kx + ux * p - uz * s, Z = kz + uz * p + ux * s, gx = X - x0, gz = Z - z0, l = gx * ex + gz * ez - m2, w = -gx * ez + gz * ex; if (Math.abs(l) < L2 + 0.01 && Math.abs(w) < b2 + 0.01) { sx += X; sz += Z; n++; } } };
  ecken(A.p[0], A.p[2], ax, az, am, al, U.b, A, B.p[0], B.p[2], bx, bz, bm, bl, V.b); ecken(B.p[0], B.p[2], bx, bz, bm, bl, V.b, B, A.p[0], A.p[2], ax, az, am, al, U.b); if (n) { sx /= n; sz /= n; } else { sx = A.p[0] + ax * am + cx / 2; sz = A.p[2] + az * am + cz / 2; }
  if (Math.abs(nx * ax + nz * az) < 0.5) { const u = (sx - A.p[0]) * ax + (sz - A.p[2]) * az, w = (sx - B.p[0]) * ax + (sz - B.p[2]) * az, d = (u + w) * 0.25; sx -= ax * d; sz -= az * d; }      // Seite an Seite liegen die Reifen auf ganzer Länge an, nicht nur eine Ecke
  r[0] = sx - A.p[0]; r[1] = HOCH - a.d.hs; r[2] = sz - A.p[2]; q[0] = sx - B.p[0]; q[1] = HOCH - b.d.hs; q[2] = sz - B.p[2]; A.tempo(r, ta); B.tempo(q, tb); const vx = ta[0] - tb[0], vz = ta[2] - tb[2], vn = vx * nx + vz * nz, tx = vx - nx * vn, tz = vz - nz * vn, l = hyp(tx, tz), N = klemm(HART * tief + SCHLUCK * vn, 0, MAX + 2e6 * Math.max(0, tief - 0.15)) * (vn < -0.3 ? 0.25 : 1), m = N * REIB * Math.min(1, l) / Math.max(l, 1e-6), Fx = -nx * N - tx * m, Fz = -nz * N - tz * m;
  const wirke = (f, x, z, h) => { f[0] += x; f[2] += z; f[3] += h[1] * z; f[4] += h[2] * x - h[0] * z; f[5] += -h[1] * x; }; wirke(a.fremd, Fx, Fz, r); wirke(b.fremd, -Fx, -Fz, q); a.gestossen = b.gestossen = true;
  if (melde && vn > 0.4) { const lokal = (h, ux, uz) => [h[0] * ux + h[2] * uz, -h[0] * uz + h[2] * ux]; melde(a, b, vn, lokal(r, ax, az), lokal(q, bx, bz)); } return true;
}
/* Was ein Treffer kaputt macht: Flügel vorne und hinten, Aufhängung an den Rädern. ort: Berührpunkt in Autoachsen, längs und quer */
export function schaden(a, tempo, ort) {
  const X = a.d.fest; if (!X || !a.hilfen.schaden) return null; const [x, z] = ort; if (x > a.d.lf + 0.45) { if (tempo > X.stossV * 0.8 && a.heil[0] === 1) { a.brich(0); return 'vorn'; } } else if (x < -a.d.lr - 0.35) { if (tempo > X.stossH && a.heil[2] === 1) { a.brich(2); return 'heck'; } } else if (Math.abs(z) > 0.6 && tempo > 5.5) { const i = (Math.abs(x - a.d.lf) < Math.abs(x + a.d.lr) ? 0 : 2) + (z > 0 ? 1 : 0); if (!a.bruch[i]) { a.brich(3 + i); return 'rad'; } } return null;
}
