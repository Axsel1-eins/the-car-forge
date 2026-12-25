/* Das ganze Auto: ein starrer Körper mit vier Rädern, die einzeln ein- und ausfedern und sich drehen.
   Alle äußeren Kräfte greifen dort an, wo sie in echt angreifen: am Reifen, an den Flügeln, am Unterboden.
   Lastverlagerung, Nicken, Wanken und das Aufstützen kommen dadurch von selbst heraus und sind nirgends eingetragen. */
import { sin, cos, atan2, klemm, misch, hyp } from './mathe.js';
import { Koerper } from './koerper.js'; import { Reifen } from './reifen.js'; import { Antrieb } from './antrieb.js'; import { MISCHUNGEN } from './daten.js';
export const G = 9.81, DT = 1 / 500;

export const eingabe = () => ({ lenk: 0, gas: 0, bremse: 0, kupplung: 0, hoch: false, runter: false, ers: 1, ueberholen: false, flach: false, handkupplung: false });
export const HILFEN = { automatik: true, tc: 0, abs: 0 };

export class Auto {
  constructor(daten, strecke, hilfen = {}) {
    const d = this.d = daten; this.strecke = strecke; this.hilfen = { ...HILFEN, ...hilfen }; this.k = new Koerper({ m: d.masse, Ixx: d.Ixx, Iyy: d.Iyy, Izz: d.Izz, Ixy: d.Ixy }); this.antrieb = new Antrieb(d.antrieb); this.e = eingabe(); this.zeit = 0;
    const g = d.masse * G, L = d.lf + d.lr, rad = (vorn, seite) => { const m = vorn ? d.rad.mV : d.rad.mH, Fz = g * (vorn ? d.lr : d.lf) / L / 2, R = vorn ? d.rad.RV : d.rad.RH, tief = Fz / d.rad.kt; return { vorn, seite, m, R, J: vorn ? d.rad.JV : d.rad.JH, x: vorn ? d.lf : -d.lr, z: seite * (vorn ? d.spurV : d.spurH) / 2, y0: R - tief - d.hs, F0: Fz - m * G, q: 0, dq: 0, w: 0, Fz, Fs: 0, winkel: 0, reifen: new Reifen(vorn ? d.reifenV : d.reifenH, (vorn ? d.waermeV : d.waermeH) || null), boden: {}, auf: false, haft: 1, grip: 1, vh: 0, neu: true, bremse: 0, tief, ddq: 0 }; };
    this.raeder = [rad(true, -1), rad(true, 1), rad(false, -1), rad(false, 1)]; this.lenkmoment = 0; this.schleift = 0; this.aufprall = 0; this.cw = d.luft.cwA; this.ca = [d.luft.caV, d.luft.caH]; this.flach = 0; this.weg = 0; this.sog = 0; this.regel = [1, 1, 1, 1, 1]; this.tcAn = false; this.absAn = false;      // regel: wie weit Schlupfregelung und Blockierschutz gerade zurücknehmen
    const x = d.lf, h = d.hs; this.punkte = [[x - 0.35, d.boden.vorn - h, -0.12], [x - 0.35, d.boden.vorn - h, 0.12], [-d.lr + 0.35, d.boden.hinten - h, -0.4], [-d.lr + 0.35, d.boden.hinten - h, 0.4], [x + 0.95, 0.11 - h, -0.9], [x + 0.95, 0.11 - h, 0.9], [-d.lr - 0.75, 0.2 - h, -0.5], [-d.lr - 0.75, 0.2 - h, 0.5], [-d.lr - 0.7, 0.9 - h, 0], [-0.2, 0.95 - h, 0], [x, 0.35 - h, -0.95], [x, 0.35 - h, 0.95], [-d.lr, 0.35 - h, -0.95], [-d.lr, 0.35 - h, 0.95]];      // Unterboden, Flügel, Überrollbügel, Räder außen: was aufsetzen oder anstoßen kann
    this.o = { h: 0 }; this.r = [0, 0, 0]; this.t = [0, 0, 0]; this.c = [0, 0, 0]; this.gummi = null; this.grad = { luft: 25, boden: 35 }; this.eile = 1; if (d.waermeV) this.reifenNeu();      // gummi: Zustand der Straße, gehört zur Fahrt; grad: Luft und Asphalt in °C; eile: Zeitraffer beim Verschleiß, 0 schaltet ihn ab
  }
  /* Vier frische Reifen. mischung: Nummer aus MISCHUNGEN, druck: vorne und hinten in Pa, gemessen bei der Vorwärmung */
  reifenNeu(mischung = 2, druck = null, vorgewaermt = 70) { const d = this.d; this.mischung = mischung; for (const r of this.raeder) { const W = r.vorn ? d.waermeV : d.waermeH; if (W) { r.reifen.schleif = this.strecke.rauheit || 1; r.reifen.eile = this.eile; r.reifen.neu(MISCHUNGEN[mischung], druck ? druck[r.vorn ? 0 : 1] : W.pMin, vorgewaermt); } } return this; }
  get kmh() { return this.vor * 3.6; }
  get vor() { const R = this.k.R, v = this.k.v; return R[0] * v[0] + R[3] * v[1] + R[6] * v[2]; }      // Tempo in Fahrtrichtung
  /* Stellt das Auto ruhig oder mit Tempo auf die Strecke */
  stelle(s, n = 0, v = 0, gang = 0) {
    const S = this.strecke, k = this.k, p = S.punkt ? S.punkt(s, n) : (() => { const o = S.boden(s, n, {}); return { x: s, z: n, y: o.h, tx: 1, tz: 0, quer: S.quer || 0, steigung: o.nx / -o.ny }; })(), gier = -atan2(p.tz, p.tx) / 2;
    const b = S.boden(p.x, p.z, {}), Q = [cos(gier), 0, sin(gier), 0]; k.q = Q; k.matrix(); const up = [b.nx, b.ny, b.nz], R = k.R, a = [R[4] * up[2] - R[7] * up[1], R[7] * up[0] - R[1] * up[2], R[1] * up[1] - R[4] * up[0]], c = R[1] * up[0] + R[4] * up[1] + R[7] * up[2], w = 1 + c, l = Math.sqrt(w * w + a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), A = [w / l, a[0] / l, a[1] / l, a[2] / l];      // so kippen, dass das Dach senkrecht zur Straße zeigt
    k.q = [A[0] * Q[0] - A[1] * Q[1] - A[2] * Q[2] - A[3] * Q[3], A[0] * Q[1] + A[1] * Q[0] + A[2] * Q[3] - A[3] * Q[2], A[0] * Q[2] - A[1] * Q[3] + A[2] * Q[0] + A[3] * Q[1], A[0] * Q[3] + A[1] * Q[2] - A[2] * Q[1] + A[3] * Q[0]]; k.h[0] = k.h[1] = k.h[2] = 0; k.L = [0, 0, 0]; k.dreh();
    k.p = [p.x + up[0] * this.d.hs, b.h + up[1] * this.d.hs, p.z + up[2] * this.d.hs]; const f = k.zurWelt(1, 0, 0, [0, 0, 0]); k.v = [f[0] * v, f[1] * v, f[2] * v];
    for (const r of this.raeder) { r.q = r.dq = 0; r.w = v / (r.R - r.tief / 3); r.reifen.leer(); r.neu = true; r.boden = {}; } const m = this.antrieb; m.gang = gang; m.we = gang > 0 ? Math.max(this.raeder[2].w * m.stufe, m.d.leerlauf / 9.55) : m.d.leerlauf / 9.55; m.schalt = m.sperre = 0; this.kreisel(); k.setzeDreh(0, 0, 0); this.o = { h: 0 }; this.zeit = 0; this.weg = 0; return this;
  }
  kreisel() { const h = this.k.h; h[0] = this.antrieb.we * this.d.antrieb.J; h[1] = 0; h[2] = 0; for (const r of this.raeder) { h[0] += r.J * r.w * sin(r.winkel); h[2] -= r.J * r.w * cos(r.winkel); } }
  /* Fahrhilfen: Schlupfregelung und Blockierschutz, beides abschaltbar */
  helfer(e, dt) {
    const H = this.hilfen, R = this.raeder; const gas = e.gas; let schnitt = 1; const f = this.regel, stell = (i, s, grenze) => { f[i] = klemm(f[i] + klemm((grenze - s) * 14, -30, 5) * dt, 0.04, 1); return f[i] < 0.97; }; this.tcAn = this.absAn = false;
    if (H.tc > 0) { const s = Math.max(R[2].reifen.rho * (R[2].reifen.u > 0 ? 1 : 0.6), R[3].reifen.rho * (R[3].reifen.u > 0 ? 1 : 0.6)); const ziel = (H.tc > 1 ? 0.75 : 1) * (this.vor < 10 && R[2].boden.belag?.id > 1 ? 2.5 : 1); this.tcAn = stell(4, s, ziel) && gas > 0.05; schnitt = f[4] * klemm(1 - (s - ziel) * 0.7, 0.1, 1); } else f[4] = 1;      // im Kies müssen die Räder wühlen dürfen, sonst bleibt man stecken
    for (let i = 0; i < 4; i++) { const r = R[i].reifen; if (H.abs > 0 && e.bremse > 0) { if (stell(i, r.u < 0 ? r.rho : 0, H.abs > 1 ? 0.8 : 1)) this.absAn = true; } else f[i] = 1; } return [schnitt, e.bremse, f];
  }
  schritt(e = this.e, dt = DT) {
    const { d, k, raeder: R, strecke: S, antrieb: M, r, t, c } = this, A = k.R; this.e = e; k.m = d.masse + M.sprit; k.leer(); k.kraft(0, -G * k.m, 0); const ux = A[1], uy = A[4], uz = A[7], fx = A[0], fy = A[3], fz = A[6];
    /* Lenkung: das kurveninnere Rad schlägt etwas stärker ein */
    const w0 = e.lenk * d.lenkung.max, L = d.lf + d.lr, extra = d.lenkung.ackermann * w0 * w0 * d.spurV / 2 / L; R[0].winkel = w0 - (w0 > 0 ? extra : -extra); R[1].winkel = w0 + (w0 > 0 ? extra : -extra);
    /* Luft */
    const f = d.luft, v = this.vor, vx = k.v[0], vy = k.v[1], vz = k.v[2], qv = 0.5 * f.rho * v * v, quer = vx * A[2] + vy * A[5] + vz * A[8]; this.flach += ((e.flach ? 1 : 0) - this.flach) * Math.min(1, dt / 0.15); const sg = 1 - this.sog, cw = this.cw = (f.cwA - f.flachCw * this.flach) * sg, cv = this.ca[0] = f.caV - f.flachCaV * this.flach, ch = this.ca[1] = f.caH - f.flachCaH * this.flach, F1 = qv * cv * (1 - this.sog * 0.7), F2 = qv * ch * (1 - this.sog * 0.5);
    this.punkt(d.lf, 0, 0, r); k.kraft(-ux * F1, -uy * F1, -uz * F1, r); this.punkt(-d.lr, 0, 0, r); k.kraft(-ux * F2, -uy * F2, -uz * F2, r); this.punkt(0, f.hoehe - d.hs, 0, r); const D = -qv * cw * (v < 0 ? -1 : 1), Q = -0.5 * f.rho * f.seite * quer * hyp(v, quer); k.kraft(fx * D + A[2] * Q, fy * D + A[5] * Q, fz * D + A[8] * Q, r);
    /* Räder: Federung und Reifen */
    const [schnitt, bremse, br] = this.helfer(e, dt); for (const a of [0, 2]) { const p = R[a], q = R[a + 1], vorn = a === 0, B = d.feder, kf = vorn ? B.kV : B.kH, hub = vorn ? B.hubV : B.hubH, stab = vorn ? B.stabV : B.stabH; for (const o of [p, q]) { const g = o === p ? q : p; let Fs = Math.max(0, o.F0 + kf * o.q + hub * (o.q + g.q) / 2) + stab * (o.q - g.q); if (o.q < -0.03) Fs += 400000 * (o.q + 0.03); if (o.q > 0.045) Fs += 600000 * (o.q - 0.045); o.Fs = Fs; } }
    let lm = 0; for (const o of R) {
      const vorn = o.vorn, B = d.feder; this.punkt(o.x, o.y0 + o.q, o.z, r); k.tempo(r, t); const vh = t[0] * ux + t[1] * uy + t[2] * uz; const cx = k.p[0] + r[0], cy = k.p[1] + r[1], cz = k.p[2] + r[2], b = S.boden(cx, cz, o.boden), nx = b.nx, ny = b.ny, nz = b.nz, ab = (cy - b.h) * ny, steht = ux * nx + uy * ny + uz * nz, tief = steht > 0.25 ? Math.min(o.R - ab, 0.14) : -1; o.tief = tief; let Fx = 0, Fy = 0, Fz = 0;
      /* Achse des Rades, Rollrichtung und Querrichtung in der Straße */
      const sn = sin(o.winkel), cs = cos(o.winkel), ax = -A[0] * sn + A[2] * cs, ay = -A[3] * sn + A[5] * cs, az = -A[6] * sn + A[8] * cs; let lx = ny * az - nz * ay, ly = nz * ax - nx * az, lz = nx * ay - ny * ax; const l = 1 / Math.sqrt(lx * lx + ly * ly + lz * lz); lx *= l; ly *= l; lz *= l; const qx = ly * nz - lz * ny, qy = lz * nx - lx * nz, qz = lx * ny - ly * nx;
      const hoch = vh + o.dq, gx = t[0] + ux * o.dq, gy = t[1] + uy * o.dq, gz = t[2] + uz * o.dq; o.auf = tief > 0; if (o.auf) {
        const rauf = gx * nx + gy * ny + gz * nz; Fz = klemm(d.rad.kt * o.reifen.steif * tief - d.rad.ct * rauf, 0, 45000); c[0] = r[0] - nx * ab; c[1] = r[1] - ny * ab; c[2] = r[2] - nz * ab; k.tempo(c, t); const px = t[0] + ux * o.dq, py = t[1] + uy * o.dq, pz = t[2] + uz * o.dq, Vx = px * lx + py * ly + pz * lz, Vy = px * qx + py * qy + pz * qz, Re = o.R - tief / 3; o.Vx = Vx; o.Vy = Vy; const y = o.reifen; const fest = b.belag.id < 2, U = this.gummi; o.grip = o.haft * b.belag.grip * (U && fest ? U.haft(b.s, b.n) : 1); y.schritt(dt, Fz, Vx, Vy, o.w * Re, o.grip, this.grad.luft, this.grad.boden, b.belag.rau ?? 1); Fx = y.Fx; Fy = y.Fy; if (U && fest && Vx > 1) U.fahre(b.s, b.n, Vx * dt, y.dab / y.eile * dt);
        const roll = Fz * (y.cr + b.belag.roll) * klemm(Vx * 2, -1, 1), X = lx * (Fx - roll) + qx * Fy + nx * Fz, Y = ly * (Fx - roll) + qy * Fy + ny * Fz, Z = lz * (Fx - roll) + qz * Fy + nz * Fz; k.kraft(X, Y, Z, c); o.M = -Fx * Re; if (vorn) lm += y.Mz - Fy * d.lenkung.nachlauf;
        const geo = (vorn ? B.rollV : B.rollH) * 2 / (vorn ? d.spurV : d.spurH) * -o.seite, nick = vorn ? B.nickV * (Fx < 0 ? 1 : 0) : -B.nickH * (Fx > 0 ? 0.6 : 1); o.Q = X * (ux + A[2] * geo + fx * nick) + Y * (uy + A[5] * geo + fy * nick) + Z * (uz + A[8] * geo + fz * nick);      // was davon die Feder zusammendrückt; einen Teil tragen die Lenker selbst
      } else { o.reifen.schritt(dt, 0, v, 0, 0, 1, this.grad.luft, this.grad.boden); o.M = 0; o.Q = 0; }
      o.Fz = Fz; o.Fx = Fx; o.Fy = Fy; const ah = o.neu ? 0 : (vh - o.vh) / dt; o.vh = vh; o.neu = false; const dz = o.dq > 0 ? (vorn ? B.druckV : B.druckH) : (vorn ? B.zugV : B.zugH), dq0 = o.dq, frei = (o.Q - o.Fs) / o.m - ah - G * uy; o.dq = (o.dq + frei * dt) / (1 + dz / o.m * dt); o.q += o.dq * dt; if (o.q > 0.07) { o.q = 0.07; o.dq = Math.min(0, o.dq); } if (o.q < -0.05) { o.q = -0.05; o.dq = Math.max(0, o.dq); } const T = -o.m * (o.dq - dq0) / dt; o.ddq = (o.dq - dq0) / dt; k.kraft(ux * T, uy * T, uz * T, r);
    } this.lenkmoment = lm;
    /* Antrieb, Bremsen, Differential */
    const B = d.bremse, zug = bremse * B.max * B.scheibe, wl = (R[2].w + R[3].w) / 2, Jr = R[2].J + R[3].J, voll = { ...e, schnitt }; if (this.hilfen.automatik) M.automatik(wl, e.gas, e.bremse); else { if (e.hoch) M.schalte(true, wl); if (e.runter) M.schalte(false, wl); }
    M.rutscht = (R[2].reifen.rho > 1.6 || R[3].reifen.rho > 1.6) && R[2].reifen.u > 0; const hinten = zug * (1 - B.vorn), aus = M.schritt(dt, voll, wl, Jr, hinten * Math.min(br[2], br[3]), v * 3.6, R[2].M + R[3].M), Ta = aus.achse * (aus.achse > 0 ? d.antrieb.wirkungsgrad : 1);
    const frei2 = R[2].w + (R[2].M + Ta / 2) / R[2].J * dt, frei3 = R[3].w + (R[3].M + Ta / 2) / R[3].J * dt, sp = d.diff, grenze = sp.vor + Math.abs(Ta) * (Ta > 0 ? sp.zug : sp.schub), Ts = klemm((frei3 - frei2) / (1 / R[2].J + 1 / R[3].J) / dt, -grenze, grenze);
    R.forEach((o, i) => { let w = o.vorn ? o.w + o.M / o.J * dt : i === 2 ? frei2 + Ts / o.J * dt : frei3 - Ts / o.J * dt; const m = (o.vorn ? zug * B.vorn / 2 : aus.rest / 2) * br[i], brems = m / o.J * dt; o.bremse = m; w = w > brems ? w - brems : w < -brems ? w + brems : 0; o.w = w; });      // die Bremse hält das Rad höchstens an
    this.anstoss(dt); this.kreisel(); k.schritt(dt); this.weg += v * dt; this.zeit += dt; return this;
  }
  punkt(x, y, z, o) { return this.k.zurWelt(x, y, z, o); }
  /* Unterboden, Flügel und Seiten gegen Straße und Mauer. Beim Zurückfedern ist die Kraft viel kleiner: Ein Aufprall schluckt Energie, er gibt keine her.
     Über der Mauer steht ein Fangzaun, darum gibt es keine Höhe, ab der man darüber hinwegfliegt */
  anstoss(dt) {
    const { k, r, t, o } = this; this.schleift = 0; let stoss = 0; for (const p of this.punkte) {
      this.punkt(p[0], p[1], p[2], r); const x = k.p[0] + r[0], y = k.p[1] + r[1], z = k.p[2] + r[2], b = this.strecke.boden(x, z, o), tief = (b.h - y) * b.ny; if (tief > 0) { k.tempo(r, t); const vn = t[0] * b.nx + t[1] * b.ny + t[2] * b.nz, N = klemm(900000 * tief - 9000 * vn, 0, 60000) * (vn > 0.3 ? 0.25 : 1), a = t[0] - b.nx * vn, c = t[1] - b.ny * vn, e = t[2] - b.nz * vn, l = Math.sqrt(a * a + c * c + e * e), m = -N * 0.22 * Math.min(1, l) / Math.max(l, 1e-6); k.kraft(b.nx * N + a * m, b.ny * N + c * m, b.nz * N + e * m, r); this.schleift += N * l * 0.22; if (vn < -2.5) stoss = Math.max(stoss, -vn); }
      if (b.mauer < 0) { const vz = b.n > 0 ? -1 : 1, l0 = hyp(b.tx, b.tz), nx = -b.tz / l0 * vz, nz = b.tx / l0 * vz; k.tempo(r, t); const vn = t[0] * nx + t[2] * nz, N = klemm(-350000 * b.mauer - 14000 * vn, 0, 90000) * (vn > 0.3 ? 0.2 : 1), a = t[0] - nx * vn, c = t[1], e = t[2] - nz * vn, l = Math.sqrt(a * a + c * c + e * e), m = -N * 0.3 * Math.min(1, l) / Math.max(l, 1e-6); k.kraft(nx * N + a * m, c * m, nz * N + e * m, r); if (vn < -1) stoss = Math.max(stoss, -vn); }
    } this.aufprall = stoss;
  }
  /* Beschleunigungen im Auto in g: längs, quer, hoch */
  get g() { const a = this.k.a, o = this.k.zumAuto(a[0], a[1] + G, a[2], [0, 0, 0]); return [o[0] / G, o[2] / G, o[1] / G]; }
  /* Alles, was den Zustand ausmacht, als Zahlenreihe: für Zurückspulen, Aufzeichnung und den Vergleich zwischen Geräten */
  sichern() { const k = this.k, m = this.antrieb, z = [...k.p, ...k.v, ...k.q, ...k.L, m.we, m.gang, m.schalt, m.sperre, m.neu, m.druck, m.soc, m.geladen, m.sprit, m.rutscht ? 1 : 0, m.rampe, this.flach, this.zeit, this.weg, ...this.regel]; for (const r of this.raeder) z.push(r.q, r.dq, r.w, r.vh, r.winkel, r.reifen.u, r.reifen.w, r.reifen.rho, r.reifen.To, r.reifen.Tk, r.reifen.Tg, r.reifen.ab, r.reifen.p0, r.reifen.T0, r.reifen.m ? MISCHUNGEN.indexOf(r.reifen.m) : -1, r.boden.i ?? -1); return Float64Array.from(z); }
  laden(z) { const k = this.k, m = this.antrieb; let i = 0; for (const a of [k.p, k.v, k.q, k.L]) for (let j = 0; j < a.length; j++) a[j] = z[i++]; for (const n of ['we', 'gang', 'schalt', 'sperre', 'neu', 'druck', 'soc', 'geladen', 'sprit']) m[n] = z[i++]; m.rutscht = z[i++] === 1; m.rampe = z[i++]; this.flach = z[i++]; this.zeit = z[i++]; this.weg = z[i++]; for (let j = 0; j < 5; j++) this.regel[j] = z[i++]; for (const r of this.raeder) { r.q = z[i++]; r.dq = z[i++]; r.w = z[i++]; r.vh = z[i++]; r.winkel = z[i++]; r.reifen.u = z[i++]; r.reifen.w = z[i++]; r.reifen.rho = z[i++]; for (const n of ['To', 'Tk', 'Tg', 'ab', 'p0', 'T0']) r.reifen[n] = z[i++]; r.reifen.m = MISCHUNGEN[z[i++]] || null; r.reifen.werte(); r.boden = { i: z[i++] }; r.neu = false; } this.kreisel(); k.dreh(); return this; }
}
/* Prüfzahl über einen Zustand */
export function pruefzahl(z) { const v = new DataView(new ArrayBuffer(8)); let h = 2166136261; for (const x of z) { v.setFloat64(0, x); for (let i = 0; i < 8; i++) h = Math.imul(h ^ v.getUint8(i), 16777619) >>> 0; } return h; }
