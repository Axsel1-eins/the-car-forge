/* Strömung um Flügel und Körper, dreidimensional und ohne Reibung (Potentialströmung).
   Tragende Flächen bestehen aus Wirbelringen (Wirbelgitter nach Katz und Plotkin), Körper aus Quellen (Hess und Smith), die Dicke der Profile aus festen Quellen.
   Der Boden ist ein Spiegelbild: Er bewegt sich wie die Straße unter dem Auto mit der Luft mit. Die linke Hälfte ist ebenfalls gespiegelt.
   Achsen wie am Auto: x vorwärts, y oben, z rechts. Die Luft kommt von vorne und strömt nach −x, ihr Tempo ist 1. Kräfte sind auf den Staudruck bezogen, Einheit m². */
import { PI, atan2, log } from './mathe.js';
const V4 = 1 / (4 * PI);
let vx = 0, vy = 0, vz = 0;
/* Wirbelstück von A nach B (oder von A ins Unendliche nach hinten) am Punkt P, Stärke 1; k: Radius des Wirbelkerns im Quadrat */
function stueck(E, e, endlos, k, px, py, pz) {
  const ax = px - E[e], ay = py - E[e + 1], az = pz - E[e + 2], a = Math.sqrt(ax * ax + ay * ay + az * az); if (a < 1e-9) return;
  if (endlos) { const y = az, z = -ay, q = y * y + z * z, f = V4 * (1 - ax / a) / (q + k); vy += y * f; vz += z * f; return; }      // Richtung (−1, 0, 0)
  const bx = px - E[e + 3], by = py - E[e + 4], bz = pz - E[e + 5], b = Math.sqrt(bx * bx + by * by + bz * bz); if (b < 1e-9) return;
  const lx = ax - bx, ly = ay - by, lz = az - bz, cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, q = cx * cx + cy * cy + cz * cz, L = lx * lx + ly * ly + lz * lz; if (q < 1e-14 * L) return;
  const f = V4 / (q + k * L) * ((lx * ax + ly * ay + lz * az) / a - (lx * bx + ly * by + lz * bz) / b); vx += cx * f; vy += cy * f; vz += cz * f;
}
/* Ebene Vierecksfläche mit gleichmäßiger Quelle der Stärke 1. Q: Mitte 3, Normale 3, Fläche, Größe, vier Ecken 12. selbst: Anteil des Raumwinkels genau auf der Fläche */
const QB = 20;
/* Liegt ein Punkt in der Ebene des Feldes innerhalb seiner vier Kanten? Der Nachbar in derselben Ebene liegt daneben und zählt nicht */
function drin(Q, q, px, py, pz) { let p = 0, m = 0; for (let i = 0; i < 4; i++) { const a = q + 8 + i * 3, b = q + 8 + (i + 1) % 4 * 3, dx = Q[b] - Q[a], dy = Q[b + 1] - Q[a + 1], dz = Q[b + 2] - Q[a + 2], x = px - Q[a], y = py - Q[a + 1], z = pz - Q[a + 2], s = (dy * z - dz * y) * Q[q + 3] + (dz * x - dx * z) * Q[q + 4] + (dx * y - dy * x) * Q[q + 5]; if (s > 0) p++; if (s < 0) m++; } return !(p && m); }
function quelle(Q, q, px, py, pz, selbst) {
  const rx = px - Q[q], ry = py - Q[q + 1], rz = pz - Q[q + 2], r2 = rx * rx + ry * ry + rz * rz, g = Q[q + 7]; if (r2 > 16 * g * g) { const f = V4 * Q[q + 6] / (r2 * Math.sqrt(r2)); vx += rx * f; vy += ry * f; vz += rz * f; return; }
  const nx = Q[q + 3], ny = Q[q + 4], nz = Q[q + 5], h = rx * nx + ry * ny + rz * nz; let w = 0, ex = 0, ey = 0, ez = 0;
  for (let i = 0; i < 4; i++) {
    const a = q + 8 + i * 3, b = q + 8 + (i + 1) % 4 * 3, ax = Q[a] - px, ay = Q[a + 1] - py, az = Q[a + 2] - pz, bx = Q[b] - px, by = Q[b + 1] - py, bz = Q[b + 2] - pz, dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1e-9) continue;
    const ra = Math.sqrt(ax * ax + ay * ay + az * az), rb = Math.sqrt(bx * bx + by * by + bz * bz), s = ra + rb, l = log((s + d) / Math.max(s - d, 1e-9)) / d; ex += (dy * nz - dz * ny) * l; ey += (dz * nx - dx * nz) * l; ez += (dx * ny - dy * nx) * l;
    if (i === 1 || i === 2) { const o = q + 8, c = i === 1 ? q + 11 : q + 14, e = i === 1 ? q + 14 : q + 17, x1 = Q[o] - px, y1 = Q[o + 1] - py, z1 = Q[o + 2] - pz, x2 = Q[c] - px, y2 = Q[c + 1] - py, z2 = Q[c + 2] - pz, x3 = Q[e] - px, y3 = Q[e + 1] - py, z3 = Q[e + 2] - pz, l1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1), l2 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2), l3 = Math.sqrt(x3 * x3 + y3 * y3 + z3 * z3); w += 2 * atan2(Math.abs(x1 * (y2 * z3 - z2 * y3) + y1 * (z2 * x3 - x2 * z3) + z1 * (x2 * y3 - y2 * x3)), l1 * l2 * l3 + (x1 * x2 + y1 * y2 + z1 * z2) * l3 + (x1 * x3 + y1 * y3 + z1 * z3) * l2 + (x2 * x3 + y2 * y3 + z2 * z3) * l1); }
  }
  const o = Math.abs(h) < 1e-7 * g ? (selbst && drin(Q, q, px, py, pz) ? selbst * 2 * PI : 0) : h > 0 ? w : -w; vx += V4 * (ex + nx * o); vy += V4 * (ey + ny * o); vz += V4 * (ez + nz * o);
}
/* Viereck aus vier Ecken, Normale nach rechter Hand */
function viereck(A, B, C, D) { const e = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], f = [D[0] - B[0], D[1] - B[1], D[2] - B[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1e-12; n = n.map(v => v / l); const m = [0, 1, 2].map(i => (A[i] + B[i] + C[i] + D[i]) / 4), flach = p => { const h = (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1] + (p[2] - m[2]) * n[2]; return [p[0] - n[0] * h, p[1] - n[1] * h, p[2] - n[2] * h]; }; return [...m, ...n, l / 2, Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], f[0] * f[0] + f[1] * f[1] + f[2] * f[2])), ...flach(A), ...flach(B), ...flach(C), ...flach(D)]; }

export class Stroemung {
  constructor({ boden = true, spiegel = true } = {}) { this.boden = boden; this.spiegel = spiegel; this.fl = []; this.ko = []; this.E = []; this.R = []; this.Q = []; this.D = []; this.nR = this.nQ = 0; }
  /* Tragende Fläche: Punkte P[i][j] auf der Mittellinie, i von der Nase zur Hinterkante, j nach außen. dicke[i][j]: Profildicke an diesen Punkten. kern: Radius des Wirbelkerns */
  flaeche(P, { name = '', dicke = null, kern = 0.002 } = {}) {
    const m = P.length - 1, n = P[0].length - 1, G = [], misch = (a, b, t) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t); for (let i = 0; i <= m; i++) G.push(P[i].map((p, j) => i < m ? misch(p, P[i + 1][j], .25) : [p[0] + (p[0] - P[m - 1][j][0]) * .25, p[1] + (p[1] - P[m - 1][j][1]) * .25, p[2] + (p[2] - P[m - 1][j][2]) * .25]));
    const f = { name, m, n, r0: this.nR, P, G, dicke, streifen: [] }, id = (i, j) => i < 0 || j < 0 || j >= n ? -1 : f.r0 + i * n + j, e = (A, B, plus, minus, lang, art) => { if (this.spiegel && Math.abs(A[2]) < 1e-9 && Math.abs(B[2]) < 1e-9) return; this.E.push({ A, B, plus, minus, lang, art, k: kern * kern, f, }); };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { e(G[i][j], G[i][j + 1], id(i, j), id(i - 1, j), false, 'quer'); const a = [0, 1, 2].map(k => (P[i + 1][j][k] + P[i + 1][j + 1][k] - P[i][j][k] - P[i][j + 1][k]) / 2), c = [0, 1, 2].map(k => { const o = misch(P[i][j], P[i + 1][j], .75), p = misch(P[i][j + 1], P[i + 1][j + 1], .75); return (o[k] + p[k]) / 2; }), v = viereck(P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]); this.R.push({ c, n: v.slice(3, 6), A: v[6], tiefe: Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), f, i, j }); if (dicke) this.D.push({ q: v, s: ((dicke[i + 1][j] + dicke[i + 1][j + 1] - dicke[i][j] - dicke[i][j + 1]) / 2) / Math.max(1e-9, Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])), f, i, j }); }
    for (let j = 0; j <= n; j++) { for (let i = 0; i < m; i++) e(G[i][j], G[i + 1][j], id(i, j - 1), id(i, j), false, 'laengs'); e(G[m][j], G[m][j], id(m - 1, j - 1), id(m - 1, j), true, 'fahne'); }
    this.nR += m * n; this.fl.push(f); return f;
  }
  /* Körper: Gitter von Punkten, dessen Vierecke nach außen zeigen */
  koerper(P, { name = '' } = {}) { const k = { name, q0: this.nQ, P, zeilen: P.length - 1, spalten: P[0].length - 1, von: [] }; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[0].length; j++) { const v = viereck(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]); if (v[6] < 1e-7) { k.von.push(-1); continue; } this.Q.push(v); k.von.push(this.nQ++); } this.ko.push(k); return k; }
  /* Feste Reihen für schnelles Rechnen */
  packen() {
    const { E, Q, D } = this; this.e = new Float64Array(E.length * 6); this.ek = new Float64Array(E.length); this.ea = new Int32Array(E.length); this.eb = new Int32Array(E.length); this.el = new Uint8Array(E.length); E.forEach((s, i) => { this.e.set(s.A, i * 6); this.e.set(s.B, i * 6 + 3); this.ek[i] = s.k; this.ea[i] = s.plus; this.eb[i] = s.minus; this.el[i] = s.lang ? 1 : 0; });
    this.q = new Float64Array(Q.length * QB); Q.forEach((v, i) => this.q.set(v, i * QB)); this.d = new Float64Array(D.length * QB); D.forEach((v, i) => this.d.set(v.q, i * QB)); this.ds = Float64Array.from(D, d => d.s); this.N = this.nR + this.nQ; this.x = new Float64Array(this.N);
  }
  /* Alle vier Spiegelbilder eines Stücks zusammen; Ergebnis in vx, vy, vz */
  bild(art, i, x, y, z, selbst = 0) {
    const f = art === 0 ? (a, b, c, s) => stueck(this.e, i * 6, this.el[i], this.ek[i], a, b, c) : art === 1 ? (a, b, c, s) => quelle(this.q, i * QB, a, b, c, s) : (a, b, c, s) => quelle(this.d, i * QB, a, b, c, s); vx = vy = vz = 0; f(x, y, z, selbst); if (this.spiegel) { vz = -vz; f(x, y, -z, 0); vz = -vz; }
    if (this.boden) { vy = -vy; f(x, -y, z, 0); if (this.spiegel) { vz = -vz; f(x, -y, -z, 0); vz = -vz; } vy = -vy; }
  }
  /* Gleichungen aufstellen: An jeder Fläche darf keine Luft hindurch. */
  aufstellen() {
    this.packen(); this.W = null; const N = this.N, nR = this.nR, M = this.M = new Float64Array(N * N), b = this.b = new Float64Array(N), P = this.Pk = []; for (const r of this.R) P.push([...r.c, ...r.n]); for (const q of this.Q) P.push(q.slice(0, 6));
    for (let p = 0; p < N; p++) { const [x, y, z, nx, ny, nz] = P[p], z0 = p * N; for (let i = 0; i < this.E.length; i++) { this.bild(0, i, x, y, z); const a = vx * nx + vy * ny + vz * nz; if (this.ea[i] >= 0) M[z0 + this.ea[i]] += a; if (this.eb[i] >= 0) M[z0 + this.eb[i]] -= a; } for (let i = 0; i < this.nQ; i++) { this.bild(1, i, x, y, z, 1); M[z0 + nR + i] = vx * nx + vy * ny + vz * nz; } let r = nx; for (let i = 0; i < this.ds.length; i++) { this.bild(2, i, x, y, z, 0); r -= (vx * nx + vy * ny + vz * nz) * this.ds[i]; } b[p] = r; }
    this.zerlegen(); return this;
  }
  zerlegen() { const { M, N } = this, T = this.T = new Int32Array(N); for (let k = 0; k < N; k++) { let p = k, g = Math.abs(M[k * N + k]); for (let i = k + 1; i < N; i++) { const v = Math.abs(M[i * N + k]); if (v > g) { g = v; p = i; } } T[k] = p; if (p !== k) for (let j = 0; j < N; j++) { const t = M[k * N + j]; M[k * N + j] = M[p * N + j]; M[p * N + j] = t; } const d = 1 / M[k * N + k], kz = k * N; for (let i = k + 1; i < N; i++) { const iz = i * N, f = M[iz + k] * d; if (f === 0) continue; M[iz + k] = f; for (let j = k + 1; j < N; j++) M[iz + j] -= f * M[kz + j]; } } }
  /* Lösen; dreh: zusätzlicher Einfallswinkel je Ring, damit bildet luft.js Reibung und Strömungsabriss ab */
  loese(dreh = null) { const { M, N, T, x, b } = this; for (let i = 0; i < N; i++) x[i] = b[i] + (dreh && i < this.nR ? dreh[i] : 0); for (let k = 0; k < N; k++) { const p = T[k]; if (p !== k) { const t = x[k]; x[k] = x[p]; x[p] = t; } } for (let i = 1; i < N; i++) { let s = x[i]; const z = i * N; for (let j = 0; j < i; j++) s -= M[z + j] * x[j]; x[i] = s; } for (let i = N - 1; i >= 0; i--) { let s = x[i]; const z = i * N; for (let j = i + 1; j < N; j++) s -= M[z + j] * x[j]; x[i] = s / M[z + i]; } return this; }
  /* Tempo der Luft an einem Punkt. seite: 1 auf einer Quellfläche außen; nurFluegel: ohne die Verdrängung der Körper */
  tempo(x, y, z, seite = 0, nurFluegel = false) {
    let ux = -1, uy = 0, uz = 0; const X = this.x; for (let i = 0; i < this.el.length; i++) { const s = (this.ea[i] >= 0 ? X[this.ea[i]] : 0) - (this.eb[i] >= 0 ? X[this.eb[i]] : 0); if (s === 0) continue; this.bild(0, i, x, y, z); ux += vx * s; uy += vy * s; uz += vz * s; } if (nurFluegel) return [ux, uy, uz];
    for (let i = 0; i < this.nQ; i++) { const s = X[this.nR + i]; this.bild(1, i, x, y, z, seite); ux += vx * s; uy += vy * s; uz += vz * s; } for (let i = 0; i < this.ds.length; i++) { this.bild(2, i, x, y, z, 0); const s = this.ds[i]; ux += vx * s; uy += vy * s; uz += vz * s; } return [ux, uy, uz];
  }
  /* Was jede Unbekannte an der Mitte jedes Wirbelstücks bewirkt. Einmal ausrechnen, dann kosten weitere Durchgänge fast nichts */
  fuehler() {
    const N = this.N, K = this.K = []; this.E.forEach((s, i) => { if (!s.lang) K.push(i); }); const W = this.W = new Float64Array(K.length * N * 3), W0 = this.W0 = new Float64Array(K.length * 3); K.forEach((nr, z) => { const { A, B } = this.E[nr], x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, q = (A[2] + B[2]) / 2, z0 = z * N * 3, dazu = (j, s) => { W[z0 + j * 3] += vx * s; W[z0 + j * 3 + 1] += vy * s; W[z0 + j * 3 + 2] += vz * s; };
      for (let i = 0; i < this.el.length; i++) { this.bild(0, i, x, y, q); if (this.ea[i] >= 0) dazu(this.ea[i], 1); if (this.eb[i] >= 0) dazu(this.eb[i], -1); } for (let i = 0; i < this.nQ; i++) { this.bild(1, i, x, y, q, 0); dazu(this.nR + i, 1); } W0[z * 3] = -1; for (let i = 0; i < this.ds.length; i++) { this.bild(2, i, x, y, q, 0); for (let k = 0; k < 3; k++) W0[z * 3 + k] += [vx, vy, vz][k] * this.ds[i]; } }); return this;
  }
  /* Kräfte auf jede tragende Fläche: Luft mal Wirbel (Kutta und Joukowski). Ganze Fahrzeugbreite, je Streifen, damit luft.js die Grenzschicht einrechnen kann.
     saug[i]: Wirbelstärke je Meter, V[i]: Tempo der Luft dort */
  kraefte() {
    if (!this.W) this.fuehler(); const { x: X, N, W, W0 } = this, m = this.spiegel ? 2 : 1; for (const f of this.fl) f.streifen = Array.from({ length: f.n }, (_, j) => ({ j, F: [0, 0, 0], Mz: 0, wirbel: 0, saug: [], V: [] }));
    this.K.forEach((nr, z) => { const s = this.E[nr], g = (s.plus >= 0 ? X[s.plus] : 0) - (s.minus >= 0 ? X[s.minus] : 0), { A, B, f } = s, z0 = z * N * 3; let a = W0[z * 3], b = W0[z * 3 + 1], c = W0[z * 3 + 2]; for (let j = 0; j < N; j++) { const v = X[j], p = z0 + j * 3; a += W[p] * v; b += W[p + 1] * v; c += W[p + 2] * v; }
      const lx = B[0] - A[0], ly = B[1] - A[1], lz = B[2] - A[2], k = g * 2 * m, F = [(b * lz - c * ly) * k, (c * lx - a * lz) * k, (a * ly - b * lx) * k], Mz = (A[0] + B[0]) / 2 * F[1] - (A[1] + B[1]) / 2 * F[0], j1 = s.plus >= 0 ? this.R[s.plus].j : -1, j2 = s.minus >= 0 ? this.R[s.minus].j : -1, dazu = (j, t) => { const S = f.streifen[j]; for (let e = 0; e < 3; e++) S.F[e] += F[e] * t; S.Mz += Mz * t; };
      if (s.art === 'quer') { dazu(j1, 1); const r = this.R[s.plus], S = f.streifen[j1]; S.saug[r.i] = g / r.tiefe; S.V[r.i] = Math.sqrt(a * a + b * b + c * c); S.wirbel = X[f.r0 + (f.m - 1) * f.n + j1]; } else if (j1 >= 0 && j2 >= 0) { dazu(j1, .5); dazu(j2, .5); } else dazu(j1 >= 0 ? j1 : j2, 1); }); return this;
  }
  /* Induzierter Widerstand aus den Wirbelschleppen weit hinten (Trefftz-Ebene): so viel Bewegung bleibt in der Luft zurück. gruppe: Flächen, die ihn tragen; fremd: Schleppen von Flächen weiter vorne, durch die sie fahren */
  schleppe(gruppe, fremd = []) {
    const X = this.x, faeden = [], streifen = []; for (const s of this.E) if (s.lang && (gruppe.includes(s.f) || fremd.includes(s.f))) { const g = (s.plus >= 0 ? X[s.plus] : 0) - (s.minus >= 0 ? X[s.minus] : 0); faeden.push([s.A[1], s.A[2], g * (gruppe.includes(s.f) ? 1 : 2), s.k]); } for (const f of gruppe) for (let j = 0; j < f.n; j++) streifen.push([f.G[f.m][j], f.G[f.m][j + 1], X[f.r0 + (f.m - 1) * f.n + j]]);
    let D = 0; for (const [A, B, G] of streifen) { const y = (A[1] + B[1]) / 2, z = (A[2] + B[2]) / 2; let v = 0, w = 0; for (const [a, b, g, k] of faeden) for (const [p, q, m] of [[a, b, 1], ...(this.spiegel ? [[a, -b, -1]] : []), ...(this.boden ? [[-a, b, -1]] : []), ...(this.boden && this.spiegel ? [[-a, -b, 1]] : [])]) { const dy = y - p, dz = z - q, r = 2 * PI * (dy * dy + dz * dz + k * .02); v += g * m * dz / r; w -= g * m * dy / r; } D += G * (w * (B[1] - A[1]) - v * (B[2] - A[2])); } return D * (this.spiegel ? 2 : 1);
  }
  /* Druckbeiwert auf den Körperflächen: −1 heißt starker Sog, 1 heißt Stau */
  druck() { return this.Q.map(q => { const V = this.tempo(q[0], q[1], q[2], 1); return 1 - V[0] * V[0] - V[1] * V[1] - V[2] * V[2]; }); }
}
