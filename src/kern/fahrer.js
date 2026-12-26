/* Ideallinie, Tempo-Plan und ein Autopilot, der sie abfährt.
   Er sitzt im selben Auto wie der Spieler und bedient nur Lenkrad und Pedale. Damit prüfen die Tests ganze Runden,
   die Linie lässt sich als Fahrhilfe einblenden, und später bauen die KI-Fahrer darauf auf. */
import { sin, atan2, klemm, hyp } from './mathe.js';
import { eingabe, G } from './auto.js'; import { haftNass } from './wetter.js';

/* Linie mit möglichst wenig Krümmung innerhalb der Fahrbahn: Jeder Punkt rückt dorthin, wo ein biegsamer Stab läge */
export function ideallinie(S, rand = 1.15) {
  const M = Math.round(S.laenge / 5), ds = S.laenge / M, C = [], n = new Float64Array(M), X = new Float64Array(M), Z = new Float64Array(M); for (let j = 0; j < M; j++) { const p = S.punkt(j * ds), i = Math.round(j * ds / S.ds) % S.N; C.push([p.x, p.z, -p.tz, p.tx, S.links[i] - rand, S.rechts[i] - rand]); X[j] = p.x; Z[j] = p.z; }
  for (let r = 0; r < 2500; r++) for (let j = 0; j < M; j++) { const a = (j + M - 2) % M, b = (j + M - 1) % M, d = (j + 1) % M, e = (j + 2) % M, c = C[j], zx = (4 * (X[b] + X[d]) - X[a] - X[e]) / 6, zz = (4 * (Z[b] + Z[d]) - Z[a] - Z[e]) / 6, soll = n[j] + ((zx - X[j]) * c[2] + (zz - Z[j]) * c[3]) * 1.5; n[j] = klemm(soll, -c[4], c[5]); X[j] = c[0] + c[2] * n[j]; Z[j] = c[1] + c[3] * n[j]; }
  const k = new Float64Array(M), l = new Float64Array(M); for (let j = 0; j < M; j++) { const b = (j + M - 1) % M, d = (j + 1) % M, ax = X[j] - X[b], az = Z[j] - Z[b], bx = X[d] - X[j], bz = Z[d] - Z[j], la = hyp(ax, az), lb = hyp(bx, bz); k[j] = 2 * (ax * bz - az * bx) / (la * lb * hyp(X[d] - X[b], Z[d] - Z[b])); l[j] = lb; } return { M, ds, n, X, Z, k, l };
}

export class Fahrer {
  constructor(auto, linie, mut = 0.93) { this.auto = auto; this.linie = linie; this.mut = mut; this.e = eingabe(); this.haft = this.alt = this.spuer(); this.planen(); }
  /* Wie gut die Reifen gerade haften, die schwächere Achse zählt */
  spuer() { const m = a => { const [p, q] = [this.auto.raeder[a], this.auto.raeder[a + 1]]; return (p.reifen.haft * (p.trocken ?? p.grip) + q.reifen.haft * (q.trocken ?? q.grip)) / 2; }; return Math.min(m(0), m(2)); }
  /* Alle hundertstel Sekunden aufrufen: Ändert sich die Haftung merklich, gilt ein neuer Tempo-Plan */
  fuehlen() { if (this.auto.raeder[0].boden.belag?.id > 0) return; this.haft += (this.spuer() - this.haft) * 0.004; if (Math.abs(this.haft - this.alt) > 0.003 || this.nassNeu()) { this.alt = this.haft; this.planen(); } }
  /* Bei Nässe zählt, wie viel Wasser an jeder Stelle steht. Das ändert sich, darum alle vier Sekunden ein neuer Plan */
  nassNeu() { const U = this.auto.gummi; if (!U || !U.nass && !this.warNass) return false; if ((this.zaehlt = (this.zaehlt || 0) + 1) < 400) return false; this.zaehlt = 0; this.warNass = U.nass; return true; }
  /* Wie viel Haftung lässt das Wasser hier gerade übrig? */
  naesse(v) { const a = this.auto, U = a.gummi; if (!U || !U.nass) return 1; const r = a.raeder; return haftNass(a.art, Math.max(U.mittel, (r[0].wasser || 0) * .5 + (r[1].wasser || 0) * .5), v); }
  /* Wie schnell geht es an jeder Stelle? Erst die Kurven, dann rückwärts die Bremswege */
  planen() { this.v = this.plan(this.linie, this.v); }
  /* Tempo-Plan für eine Linie: k Krümmung und l Abstand zum nächsten Punkt */
  plan(L, v) {
    const { d } = this.auto, M = L.M, m = d.masse + this.auto.antrieb.sprit, l = this.auto.luft.typ, c = 0.5 * d.luft.rho * l.ca / m, w = 0.5 * d.luft.rho * l.cw / m, U = this.auto.gummi, nass = !!(U && U.nass), y = this.auto.raeder[2].reifen, art = this.auto.art, prof = y.m && y.W ? 1 - y.ab / y.W.profil : 1, W = nass ? L.n.map((n, j) => Math.max(U.tiefe(j * L.ds, n - .75), U.tiefe(j * L.ds, n + .75))) : null, mu = (v, j) => (d.reifenV.muy * 0.905 - 0.0030 * v) * this.mut * this.alt * (nass ? haftNass(art, W[j], v, prof) * .97 : 1); v ||= new Float64Array(M); for (let j = 0; j < M; j++) { let u = nass ? 40 : 95; const k = Math.abs(L.k[j]); for (let r = 0; r < 12; r++) { const m = mu(u, j), z = k > m * c + 1e-4 ? Math.min(95, Math.sqrt(m * G / (k - m * c))) : 95; u = nass ? (u + z) / 2 : z; } v[j] = u; }
    for (let r = 0; r < 2; r++) for (let j = M - 1; j >= 0; j--) { const z = v[(j + 1) % M], k = Math.abs(L.k[j]), alles = mu(z, j) * (G + c * z * z), quer = Math.min(1, z * z * k / alles), a = alles * 0.86 * Math.sqrt(Math.max(0.03, 1 - quer * quer)) + w * z * z; v[j] = Math.min(v[j], Math.sqrt(z * z + 2 * a * L.l[j])); } return v;
  }
  lenken() {
    this.fuehlen();
    const a = this.auto, L = this.linie, S = a.strecke, k = a.k, e = this.e, o = a.raeder[0].boden, s = o.s || 0, v = Math.max(3, a.vor), M = L.M, vor = 5 + v * 0.16, u = s / L.ds, bei = x => { const q = ((x % M) + M) % M, i = Math.floor(q), f = q - i, j = (i + 1) % M; return [L.X[i] + (L.X[j] - L.X[i]) * f, L.Z[i] + (L.Z[j] - L.Z[i]) * f]; }, [zx, zz] = bei(u + vor / L.ds), dx = zx - k.p[0], dz = zz - k.p[2], R = k.R, lx = dx * R[0] + dz * R[6], lz = dx * R[2] + dz * R[8], l = hyp(lx, lz), soll = 2 * (a.d.lf + a.d.lr) * lz / (l * l);
    const eta = Math.max(0, v - 8) * 0.0011, k1 = L.k[Math.floor(u + v * 0.06 / L.ds + 0.5) % M], ist = -k.w[1], will = v * 2 * lz / (l * l); let w = soll + eta * v * 2 * lz / (l * l) / 9.81 * 0.9 + (will - ist) * 0.045; e.lenk += klemm(klemm(w / a.d.lenkung.max, -1, 1) - e.lenk, -0.03, 0.03);
    const jetzt = this.v[Math.floor(u + 0.5) % M], gleich = this.v[Math.floor(u + v * 0.12 / L.ds + 1) % M], ziel = Math.min(jetzt, gleich), f = ziel - v; if (f < -0.3) { e.gas = 0; e.bremse += klemm(klemm(-f * 0.30, 0, 1) - e.bremse, -0.05, 0.05); } else { e.bremse = 0; e.gas += klemm(klemm(0.25 + f * 0.35, 0, 1) - e.gas, -0.08, 0.02); }
    e.flach = Math.abs(k1) < 1 / 900 && Math.abs(L.k[Math.floor(u + v * 0.9 / L.ds) % M]) < 1 / 500 && f > -0.3 && e.gas > 0.9; return e;
  }
}
/* Fährt ganze Runden; liefert Zeiten und Beobachtungen */
export function runden(auto, linie, anzahl, mut, jeden) {
  const F = new Fahrer(auto, linie, mut), S = auto.strecke, zeit = []; let alt = auto.raeder[0].boden.s || 0, t0 = auto.zeit, max = 0, aus = 0; for (let i = 0; i < 500 * 200 * anzahl && zeit.length < anzahl; i++) { if (i % 5 === 0) F.lenken(); auto.schritt(F.e); const s = auto.raeder[0].boden.s; if (alt > S.laenge * 0.8 && s < S.laenge * 0.2) { zeit.push(auto.zeit - t0); t0 = auto.zeit; auto.antrieb.geladen = 0; } alt = s; max = Math.max(max, auto.kmh); if (auto.raeder.every(r => r.boden.belag && r.boden.belag.id > 1)) aus++; if (jeden) jeden(auto, F, i); } return { zeit, max, aus: aus / 500, F };
}
