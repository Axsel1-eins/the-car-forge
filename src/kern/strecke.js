/* Die Strecke: eine geschlossene Linie mit Höhe, Querneigung, Breite, Randsteinen, Wiese, Kies und Mauern.
   Sie wird aus Geraden und Kurven beschrieben. Zwischen beiden nimmt die Krümmung gleichmäßig zu (Klothoide),
   so wie im echten Straßenbau. Zwei Geraden dürfen offen bleiben, sie werden so lang, dass sich der Kreis schließt.
   s: Weg entlang der Mitte, n: Abstand von der Mitte, nach rechts positiv. */
import { PI, sin, cos, tan, klemm, weich, streu, hyp } from './mathe.js';

export const BELAG = {                                    // grip: Haftung gegenüber trockenem Asphalt, roll: Rollwiderstand als Anteil der Last, rau: wie stark er am Gummi reibt
  asphalt: { id: 0, grip: 1, roll: 0, rau: 1 }, randstein: { id: 1, grip: 0.92, roll: 0, rau: 1 }, wiese: { id: 2, grip: 0.4, roll: 0.09, rau: 0.25 }, kies: { id: 3, grip: 0.55, roll: 0.32, rau: 0.4 }
};
const RAND = 1.3;                                         // Breite der Randsteine

/* Rauheit des Asphalts: ein paar Millimeter, überall gleich berechnet */
const welle = (x, saat) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = streu(i + saat), b = streu(i + 1 + saat); return a + (b - a) * u; };
const rau = (s, n) => { const k = Math.floor(n * 0.7 + 50), f = n * 0.7 + 50 - k, eine = m => 0.0016 * welle(s / 19, m * 7919) + 0.0008 * welle(s / 5.3, m * 104729 + 17) + 0.00035 * welle(s / 1.7, m * 1299709 + 31); return eine(k) * (1 - f) + eine(k + 1) * f; };

/* Ebene Fläche ohne Ende, für Prüfungen */
export class Ebene {
  constructor(o = {}) { this.belag = o.belag || BELAG.asphalt; this.neigung = o.neigung || 0; this.quer = o.quer || 0; this.laenge = Infinity; }
  boden(x, z, o) { const a = tan(this.neigung), b = tan(this.quer), l = 1 / Math.sqrt(1 + a * a + b * b); o.h = a * x + b * z; o.nx = -a * l; o.ny = l; o.nz = -b * l; o.belag = this.belag; o.s = x; o.n = z; o.mauer = Infinity; o.wand = 0; return o; }
}

export class Strecke {
  constructor(plan) {
    this.name = plan.name; this.plan = plan; this.runde = plan.runde || 69; this.rauheit = plan.rauheit || 1; const teile = this.teile = this.schliessen(plan.teile), roh = this.zeichnen(teile, 0.25);
    const N = this.N = Math.round(roh.L), ds = this.ds = roh.L / N; this.laenge = roh.L; const neu = () => new Float64Array(N);
    Object.assign(this, { x: neu(), z: neu(), y: neu(), dy: neu(), tx: neu(), tz: neu(), k: neu(), quer: neu(), links: neu(), rechts: neu(), wandL: neu(), wandR: neu(), kiesL: neu(), kiesR: neu(), steinL: neu(), steinR: neu() });
    const fx = roh.x[roh.n] - roh.x[0], fz = roh.z[roh.n] - roh.z[0]; this.fehler = hyp(fx, fz);
    for (let i = 0; i < N; i++) {                         // gleichmäßig alle etwa 1 m, der winzige Rest beim Schließen wird verteilt
      const u = i * ds / roh.h, j = Math.floor(u), f = u - j, a = i / N, m = q => q[j] + (q[j + 1] - q[j]) * f; this.x[i] = m(roh.x) - fx * a; this.z[i] = m(roh.z) - fz * a; const w = m(roh.w); this.tx[i] = cos(w); this.tz[i] = sin(w); this.k[i] = m(roh.k); this.quer[i] = m(roh.q); const b = m(roh.b) / 2; this.links[i] = this.rechts[i] = b;
    }
    for (let r = 0; r < 3; r++) { const g = this.quer.slice(), w = Math.round(9 / ds); for (let i = 0; i < N; i++) { let q = 0; for (let j = -w; j <= w; j++) q += g[(i + j + N) % N]; this.quer[i] = q / (2 * w + 1); } }      // Querneigung ohne Knick: Ein plötzlicher Beginn hebelte das Auto bei Tempo aus
    this.hoehen(plan.hoehe || [[0, 0]]); this.rand(); this.grenzen(); this.boxengasse(plan.box); this.ecken = roh.ecken.map(e => ({ ...e, s0: e.s0 / ds, s1: e.s1 / ds }));
  }
  /* Weg, Richtung und Krümmung aller Teile */
  zeichnen(teile, h) {
    const stuecke = []; let L = 0; const ecken = [];
    for (const t of teile) {
      if (!t.r) { stuecke.push({ l: t.l, k0: 0, k1: 0, q0: 0, q1: 0, b: t.b }); L += t.l; continue; }
      const g = t.grad * PI / 180, r = t.r, vz = g < 0 ? -1 : 1, k = vz / r, e = t.e || klemm(0.3 * Math.abs(g) * r, 12, 45), bogen = Math.abs(g) * r - e, q = (t.quer || 0) * PI / 180 * vz; if (bogen < 0) throw new Error('Übergang zu lang: r ' + r);
      ecken.push({ s0: L, s1: L + bogen + 2 * e, r, grad: t.grad, name: t.name || '' }); stuecke.push({ l: e, k0: 0, k1: k, q0: 0, q1: q, b: t.b }, { l: bogen, k0: k, k1: k, q0: q, q1: q, b: t.b }, { l: e, k0: k, k1: 0, q0: q, q1: 0, b: t.b }); L += bogen + 2 * e;
    }
    const n = Math.ceil(L / h); h = L / n; const x = new Float64Array(n + 1), z = new Float64Array(n + 1), w = new Float64Array(n + 1), k = new Float64Array(n + 1), q = new Float64Array(n + 1), b = new Float64Array(n + 1); let j = 0, s0 = 0, w0 = 0;
    const lage = s => { while (j < stuecke.length - 1 && s > s0 + stuecke[j].l) { const t = stuecke[j]; w0 += (t.k0 + t.k1) / 2 * t.l; s0 += t.l; j++; } const t = stuecke[j], u = s - s0, f = t.l ? u / t.l : 0; return [w0 + t.k0 * u + (t.k1 - t.k0) * u * f / 2, t.k0 + (t.k1 - t.k0) * f, t.q0 + (t.q1 - t.q0) * f, t.b || this.plan.breite || 13]; };
    for (let i = 0; i <= n; i++) { [w[i], k[i], q[i], b[i]] = lage(i * h); if (i === n) break; const m = lage((i + 0.5) * h)[0]; j = 0; s0 = 0; w0 = 0; const e = lage((i + 1) * h)[0]; x[i + 1] = x[i] + h / 6 * (cos(w[i]) + 4 * cos(m) + cos(e)); z[i + 1] = z[i] + h / 6 * (sin(w[i]) + 4 * sin(m) + sin(e)); j = 0; s0 = 0; w0 = 0; }
    return { x, z, w, k, q, b, n, h, L, ecken };
  }
  /* Längen der beiden offenen Geraden (l: '?') so wählen, dass Anfang und Ende zusammenpassen */
  schliessen(teile) {
    const auf = teile.map((t, i) => t.l === '?' ? i : -1).filter(i => i >= 0); if (!auf.length) return teile; const probe = (a, b) => { const l = teile.map((t, i) => i === auf[0] ? { ...t, l: a } : i === auf[1] ? { ...t, l: b } : t), q = this.zeichnen(l, 0.5); return [q.x[q.n], q.z[q.n], l]; };
    const [x0, z0] = probe(100, 100), [xa, za] = probe(200, 100), [xb, zb] = probe(100, 200), A = (xa - x0) / 100, B = (xb - x0) / 100, C = (za - z0) / 100, D = (zb - z0) / 100, det = A * D - B * C; if (Math.abs(det) < 0.05) throw new Error('Die beiden offenen Geraden laufen fast gleich'); const a = 100 + (-x0 * D + z0 * B) / det, b = 100 + (-z0 * A + x0 * C) / det; if (a < 20 || b < 20) throw new Error('Strecke schließt sich nicht: ' + a.toFixed(0) + ', ' + b.toFixed(0)); return probe(a, b)[2];
  }
  /* Höhen als glatte, geschlossene Kurve durch Stützpunkte [Anteil des Weges, Höhe] */
  hoehen(P) {
    const n = P.length, N = this.N; if (n < 3) { this.y.fill(P[0][1]); this.dy.fill(0); return; } const X = P.map(p => p[0] * this.laenge), Y = P.map(p => p[1]), h = X.map((x, i) => (i + 1 < n ? X[i + 1] : this.laenge + X[0]) - x), m = new Array(n).fill(0), d = Y.map((y, i) => (Y[(i + 1) % n] - y) / h[i]);
    for (let r = 0; r < 200; r++) for (let i = 0; i < n; i++) { const v = (i + n - 1) % n; m[i] = (6 * (d[i] - d[v]) - h[v] * m[v] - h[i] * m[(i + 1) % n]) / (2 * (h[v] + h[i])); }      // zweite Ableitungen eines kubischen Splines
    for (let i = 0; i < N; i++) { let s = i * this.ds; if (s < X[0]) s += this.laenge; let j = n - 1; while (j > 0 && X[j] > s) j--; const u = s - X[j], k = (j + 1) % n, H = h[j], a = d[j] - H * (2 * m[j] + m[k]) / 6; this.y[i] = Y[j] + u * (a + u * (m[j] / 2 + u * (m[k] - m[j]) / (6 * H))); this.dy[i] = a + u * (m[j] + u * (m[k] - m[j]) / (2 * H)); }
  }
  /* Randsteine: innen in der Kurve und außen am Ausgang */
  rand() {
    const { N, k } = this, setz = (f, a, b) => { for (let i = Math.floor(a); i <= b; i++) f[((i % N) + N) % N] = 1; }; let i = 0; while (i < N && Math.abs(k[i]) > 1 / 500) i++;
    for (let j = 0; j < N; j++) { const a = (i + j) % N; if (Math.abs(k[a]) < 1 / 320) continue; const vz = k[a] > 0; let l = 0; while (l < N && Math.abs(k[(a + l) % N]) >= 1 / 320 && k[(a + l) % N] > 0 === vz) l++; const innen = vz ? this.steinR : this.steinL, aussen = vz ? this.steinL : this.steinR; setz(innen, a + l * 0.12, a + l * 0.9); setz(aussen, a + l * 0.72, a + l + 26); setz(aussen, a - 22, a + 4); j += l; }
    for (const f of [this.steinL, this.steinR]) { const g = f.slice(); for (let q = 0; q < N; q++) { let s = 0; for (let w = -4; w <= 4; w++) s += g[(q + w + N) % N]; f[q] = s / 9; } }      // laufen sanft aus
  }
  /* Kies außen vor schnellen Bremszonen, Mauern überall */
  grenzen() {
    const { N, k } = this, eng = this.plan.wand || 1, weit = (i, a, b) => { let m = 0; for (let q = -a; q <= b; q += 4) { const v = k[(i + q + N) % N]; if (Math.abs(v) > Math.abs(m)) m = v; } return m; };
    for (let i = 0; i < N; i++) { const m = weit(i, 70, 30), s = klemm(Math.abs(m) * 90, 0, 1), a = m > 0 ? 'L' : 'R', b = m > 0 ? 'R' : 'L'; this['wand' + a][i] = this.links[i] + (5 + 19 * s) * eng; this['wand' + b][i] = this.rechts[i] + (5 + 4 * s) * eng; this['kies' + a][i] = s > 0.25 && eng === 1 ? this.links[i] + 4.5 : 99; this['kies' + b][i] = 99; }
    for (const f of [this.wandL, this.wandR]) for (let r = 0; r < 3; r++) { const g = f.slice(); for (let q = 0; q < N; q++) { let s = 0; for (let w = -12; w <= 12; w += 2) s += g[(q + w + N) % N]; f[q] = s / 13; } }
  }
  /* Boxengasse rechts neben der Startgeraden: gasse ist der Abstand ihrer Außenkante von der Mitte, 0 heißt keine Gasse, trenn 1 heißt Boxenmauer dazwischen.
     Stellen in Metern ab der Startlinie, vor ihr negativ */
  boxengasse(b) {
    this.gasse = new Float64Array(this.N); this.trenn = new Uint8Array(this.N); if (!b) return; const { N, ds } = this; this.box = b;
    for (let i = 0; i < N; i++) { let s = i * ds; if (s > this.laenge / 2) s -= this.laenge; const nah = klemm(Math.min((s - b.ein[0]) / 45, (b.aus[1] - s) / 45), 0, 1); if (nah > 0) this.wandR[i] += (b.mauer - this.wandR[i]) * nah; if (s < b.ein[0] || s > b.aus[1]) continue; const f = weich(Math.min((s - b.ein[0]) / (b.ein[1] - b.ein[0]), (b.aus[1] - s) / (b.aus[1] - b.aus[0]))); this.gasse[i] = this.wandR[i] + (b.aussen - this.wandR[i]) * f; this.trenn[i] = s >= b.ein[1] && s <= b.aus[0] ? 1 : 0; }
  }
  /* Fahrlinie durch die Gasse: seitlicher Ort an der Stelle s (vor der Startlinie negativ). halt: Stelle des eigenen Halteplatzes oder null zum Durchfahren */
  boxenlinie(s, halt = null) { const b = this.box, f = Math.min(1, Math.max(0, Math.min((s - b.ein[0] - 6) / (b.ein[1] - b.ein[0] + 6), (b.aus[1] - s) / (b.aus[1] - b.aus[0] + 14)))), n = (this.rechts[0] - 2) + (b.spur - this.rechts[0] + 2) * weich(f); if (halt === null) return n; const d = s - halt; return n + (b.platz - b.spur) * (d < 0 ? weich((d + 27) / 21) : weich((20 - d) / 17)); }
  /* Stelle relativ zur Startlinie: -halbe bis +halbe Runde */
  rel(s) { return s > this.laenge / 2 ? s - this.laenge : s; }
  /* Startplatz Nr. k (0 ist ganz vorne) */
  startplatz(k) { return { s: this.laenge - 14 - k * 8, n: k % 2 ? 2.4 : -2.4 }; }
  /* Nächster Punkt der Mittellinie: ab der letzten Stelle gesucht, ohne sie überall */
  suche(x, z, i, neu = true) {
    const { N, x: X, z: Z } = this, weg = j => { const a = X[j] - x, b = Z[j] - z; return a * a + b * b; }; if (!(i >= 0)) { let d = Infinity; i = 0; for (let j = 0; j < N; j += 4) { const w = weg(j); if (w < d) { d = w; i = j; } } }
    let d = weg(i); for (let r = 0; r < 60; r++) { const v = (i + 1) % N, u = (i + N - 1) % N, a = weg(v), b = weg(u); if (a < d) { i = v; d = a; } else if (b < d) { i = u; d = b; } else break; } return d > 3600 && neu ? this.suche(x, z, -1, false) : i;      // weit weg versetzt: überall suchen
  }
  /* Boden unter einem Punkt; o merkt sich die Stelle (o.i) für das nächste Mal */
  boden(x, z, o) {
    const i = o.i = this.suche(x, z, o.i), N = this.N, dx = x - this.x[i], dz = z - this.z[i], tx = this.tx[i], tz = this.tz[i], a = dx * tx + dz * tz, q = dz * tx - dx * tz, k = this.k[i], ds = klemm(a / Math.max(0.2, 1 - k * q), -this.ds, this.ds), n = q - k * ds * ds * 0.5 * (1 - k * q), f = ds / this.ds, j = f >= 0 ? (i + 1) % N : (i + N - 1) % N, g = f >= 0 ? f : -f, m = A => A[i] + (A[j] - A[i]) * g;
    const y0 = this.y[i], s0 = this.dy[i], s1 = this.dy[j], st = s0 + (s1 - s0) * g, qu = m(this.quer), tq = tan(qu), w = k * f * this.ds, wx = tx - tz * w, wz = tz + tx * w; let h = y0 + ds * (s0 + (s1 - s0) * g * 0.5) - n * tq, belag = BELAG.asphalt, hang = -tq;      // Höhe längs mit passender Steigung, quer mit der Neigung
    const rechts = n > 0, breit = m(rechts ? this.rechts : this.links), ueber = Math.abs(n) - breit; o.s = (i * this.ds + ds + this.laenge) % this.laenge; o.n = n; h += rau(o.s, n);
    const gasse = rechts ? this.gasse[i] : 0; o.gasse = false; o.wand = rechts ? -1 : 1; o.mauer = m(rechts ? this.wandR : this.wandL) - Math.abs(n);
    if (gasse && ueber > 0 && (!this.trenn[i] || n > this.box.mauer + 0.2)) { o.gasse = n > this.box.mauer; o.mauer = gasse - n; if (this.trenn[i] && n - this.box.mauer - 0.4 < o.mauer) { o.mauer = n - this.box.mauer - 0.4; o.wand = 1; } }      // Boxengasse: glatter Asphalt, innen die Boxenmauer, außen die Garagen
    else if (ueber > 0) {
      const stein = m(rechts ? this.steinR : this.steinL); if (stein > 0.02 && ueber < RAND) { belag = BELAG.randstein; const auf = weich(ueber / 0.25), p = o.s * 1.1, kante = p - Math.floor(p); h += stein * auf * (0.022 + 0.026 * ueber / RAND + 0.010 * (kante < 0.7 ? kante / 0.7 : (1 - kante) / 0.3)); }
      else { const kies = m(rechts ? this.kiesR : this.kiesL); belag = Math.abs(n) > kies ? BELAG.kies : BELAG.wiese; h += belag === BELAG.wiese ? 0.012 * welle(o.s / 2.6, 5) - 0.012 : 0.02 * welle(o.s / 1.5, 9) - 0.03; }
    }
    o.h = h; o.belag = belag; o.tx = wx; o.tz = wz; const gx = st * wx - hang * wz, gz = st * wz + hang * wx, l = 1 / Math.sqrt(1 + gx * gx + gz * gz); o.nx = -gx * l; o.ny = l; o.nz = -gz * l; return o;
  }
  /* Zonen, in denen sich die Flügel flach stellen dürfen: jede Gerade, die lang genug ist. Ergebnis: Reihen [Anfang, Ende] in Metern, das Ende darf hinter der Startlinie liegen */
  get zonen() {
    if (this.zo) return this.zo; const N = this.N, g = i => Math.abs(this.k[i % N]) < 1 / 700, Z = []; let a = 0; while (a < N && g(a)) a++; for (let i = a, an = -1; i <= a + N; i++) { const ja = i < a + N && g(i); if (ja && an < 0) an = i; if (!ja && an >= 0) { const l = (i - an) * this.ds; if (l > 220) Z.push([an * this.ds + 15, i * this.ds]); an = -1; } } return this.zo = Z.map(([p, q]) => p >= this.laenge ? [p - this.laenge, q - this.laenge] : [p, q]);
  }
  frei(s) { const L = this.laenge; for (const [a, b] of this.zonen) if (s >= a && s < b || s + L >= a && s + L < b) return true; return false; }
  /* Punkt auf der Strecke: Welt-Ort und Richtung zu s und n */
  punkt(s, n = 0) { const L = this.laenge, u = ((s % L) + L) % L / this.ds, i = Math.floor(u) % this.N, j = (i + 1) % this.N, f = u - Math.floor(u), m = A => A[i] + (A[j] - A[i]) * f; let tx = m(this.tx), tz = m(this.tz); const l = hyp(tx, tz); tx /= l; tz /= l; return { x: m(this.x) - tz * n, z: m(this.z) + tx * n, y: m(this.y) - n * tan(m(this.quer)), tx, tz, k: m(this.k), quer: m(this.quer), steigung: m(this.dy) }; }
}

/* Teststrecke „Werkskurs“: lange Gerade für Höchsttempo und Bremsen, Haarnadel, Schikane, schnelle Kurve, Steilkurve, Kuppe */
export const WERKSKURS = {
  name: 'Werkskurs', breite: 13, rauheit: 1.8,      // rauer Asphalt einer Teststrecke: Reifen nutzen sich schneller ab (Annahme)
  /* Startlinie 260 m hinter der letzten Kurve: davor stehen 22 Autos. Boxengasse rechts: ein und aus sind Anfang und Ende von Einfahrt und Ausfahrt, tempo die Linien, zwischen denen 80 km/h gelten */
  box: { ein: [-254, -192], aus: [206, 300], tempo: [-184, 134], mauer: 11.5, spur: 14.3, platz: 18.7, aussen: 21.6, erste: -146, abstand: 24, teams: 11 },
  teile: [
    { l: '?' }, { r: 26, grad: 112, name: 'Amboss' }, { l: 182 }, { r: 80, grad: -32, name: 'Zange' }, { l: 237 }, { r: 105, grad: 80, name: 'Esse' }, { l: '?' },
    { r: 42, grad: -54, name: 'Hammer eins' }, { l: 14 }, { r: 42, grad: 68, name: 'Hammer zwei' }, { l: 345 }, { r: 230, grad: 47, name: 'Funkenflug' }, { l: 178 }, { r: 62, grad: 69, quer: 9, name: 'Schale' }, { l: 391 }, { r: 120, grad: -30, name: 'Feile' }, { l: 137 }, { r: 78, grad: 100, quer: 3, name: 'Abstich' }, { l: 260 }
  ],
  hoehe: [[0, 0], [0.14, 0], [0.27, 3], [0.36, 11], [0.45, 18], [0.55, 13], [0.65, 6], [0.76, 8], [0.87, 2], [0.95, 0]].map(([s, h]) => [(s + 260 / 4273.5) % 1, h]).sort((a, b) => a[0] - b[0])
};
