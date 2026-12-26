/* Rennfahrer am Computer. Sie sitzen im gleichen Auto mit der gleichen Physik wie der Spieler und bedienen nur Lenkrad, Pedale und Schalter.
   Niemand wird schneller, weil er zurückliegt. Wie gut jemand ist, steckt nur darin, wie nah er an die Grenze der Reifen geht, wie oft er Fehler macht und wie er sich im Zweikampf verhält.
   Der Weg: Ausgang ist die Ideallinie. Zum Überholen, Verteidigen oder Platzmachen mischt sich eine Spur weiter links oder rechts dazu, für jede gibt es einen eigenen Tempo-Plan. */
import { klemm, hyp, zufall, atan2, weich } from './mathe.js';
import { Fahrer } from './fahrer.js'; import { G } from './auto.js';
const SPURRAND = 1.7, LANG = 5.4, FREI = .5;      // Abstand der Außenspur vom Rand, Länge eines Autos, Luft zwischen zwei Autos nebeneinander

/* Seitlicher Ort der Automitte: Mittel aus allen vier Rädern */
export const mitte = a => { const r = a.raeder; return ((r[0].boden.n || 0) + (r[1].boden.n || 0) + (r[2].boden.n || 0) + (r[3].boden.n || 0)) / 4; };

/* Zwei Außenspuren links und rechts, einmal je Strecke */
const spuren = new WeakMap(); export function aussenspuren(S, L) {
  let r = spuren.get(L); if (r) return r; const M = L.M, eine = v => { const n = new Float64Array(M), X = new Float64Array(M), Z = new Float64Array(M), k = new Float64Array(M), l = new Float64Array(M); for (let j = 0; j < M; j++) { const i = Math.round(j * L.ds / S.ds) % S.N; n[j] = v * ((v < 0 ? S.links[i] : S.rechts[i]) - SPURRAND); const p = S.punkt(j * L.ds, n[j]); X[j] = p.x; Z[j] = p.z; } for (let j = 0; j < M; j++) { const b = (j + M - 1) % M, d = (j + 1) % M, ax = X[j] - X[b], az = Z[j] - Z[b], bx = X[d] - X[j], bz = Z[d] - Z[j], la = hyp(ax, az), lb = hyp(bx, bz); k[j] = 2 * (ax * bz - az * bx) / (la * lb * hyp(X[d] - X[b], Z[d] - Z[b])); l[j] = lb; } for (let r = 0; r < 4; r++) { const g = k.slice(); for (let j = 0; j < M; j++) k[j] = (g[(j + M - 1) % M] + 2 * g[j] + g[(j + 1) % M]) / 4; } return { M, ds: L.ds, n, X, Z, k, l }; };
  spuren.set(L, r = { links: eine(-1), rechts: eine(1) }); return r;
}

/* koennen: 0 bis 1. angriff, fehler, schonung, start: 0 bis 1, Eigenheiten eines Fahrers. saat: gleicher Wert, gleicher Verlauf */
export const FAHRART = { koennen: .8, angriff: .5, fehler: .3, schonung: .5, start: .6 };
export const mutAus = koennen => .80 + .17 * koennen;
export class Renner extends Fahrer {
  constructor(auto, linie, art = {}, saat = 1) {
    super(auto, linie, mutAus(art.koennen ?? FAHRART.koennen)); this.art = { ...FAHRART, ...art }; this.R = zufall(saat); this.aus = aussenspuren(auto.strecke, linie); this.seiten(); this.spur = 0; this.anteil = 0; this.nMin = -99; this.nMax = 99; this.ziel = null; this.plan2 = 'linie'; this.vMax = 99; this.takt = 0; this.eigen = (this.R() - .5) * .5; this.patzer = null; this.patzerBei = 0; this.verteidigt = -1; this.fest = 0; this.rueck = 0; this.ruhig = 1; this.bahn = null; this.halt = null; this.haltN = 0; this.darf = false; this.faktor = 1; this.grenze = 99; this.sSpur = 0; this.sAnteil = 0; this.haltQ = null; this.wegBox = s => auto.strecke.boxenlinie(s, this.halt === null ? null : this.haltQ ?? this.halt); this.wegPlatz = s => { const l = this.linieQ((s < 0 ? s + auto.strecke.laenge : s) / this.linie.ds); return l + (this.haltN - l) * weich((s - this.halt + 75) / 55); }; this.folgt = 0; this.boost = false; this.n0 = 0; this.vers = 0; this.versV = 0;
  }
  seiten() { this.vL = this.plan(this.aus.links, this.vL); this.vR = this.plan(this.aus.rechts, this.vR); }
  /* Neuer Plan erst bei merklicher Änderung: Für 22 Autos zählt jede Rechnung */
  fuehlen() { if (this.auto.raeder[0].boden.belag?.id > 0) return; this.haft += (this.spuer() - this.haft) * .004; if (Math.abs(this.haft - this.alt) > .008 || this.nassNeu()) { this.alt = this.haft; this.planen(); this.seiten(); } }
  neuPlanen() { this.alt = this.haft; this.planen(); this.seiten(); }
  linieN(j) { const L = this.linie; return L.n[((j % L.M) + L.M) % L.M]; }
  linieQ(j) { const M = this.linie.M, q = ((j % M) + M) % M, i = Math.floor(q), f = q - i, A = this.linie.n; return A[i] + (A[(i + 1) % M] - A[i]) * f; }
  /* Gewünschter seitlicher Ort an Stelle j (in Linienpunkten) */
  ort(j) { const M = this.linie.M, q = ((j % M) + M) % M, i = Math.floor(q), f = q - i, e = (i + 1) % M, m = A => A[i] + (A[e] - A[i]) * f, n = m(this.linie.n) + this.eigen, s = this.spur < 0 ? -m(this.aus.links.n) : m(this.aus.rechts.n), z = this.spur * s; return n + (z - n) * this.anteil; }
  /* Tempo an Stelle j, wenn das Auto dort bei n fährt: Mischung der Pläne nach Krümmung */
  tempo(j, n) { const M = this.linie.M, i = ((Math.floor(j) % M) + M) % M, a = this.v[i], l = this.linie.n[i], d = n - l; if (Math.abs(d) < .6) return a; const A = d < 0 ? this.vL : this.vR, r = (d < 0 ? this.aus.links : this.aus.rechts).n[i], f = klemm(d / (r - l || 1e-6), 0, 1), b = A[i]; return 1 / Math.sqrt((1 - f) / (a * a) + f / (b * b)); }

  /* Zehnmal je Sekunde: Wer ist um mich herum, was habe ich vor?
     um: alle Autos in der Nähe als { w, d: Abstand nach vorne in m, n: seitlicher Ort, vn: seitliches Tempo, v, b: halbe Breite quer zur Strecke, box }, aufsteigend nach d.
     lage: { gelb, ruhig (Safety Car), halten (Kolonne), blau, start, grenze, faktor, abstand } */
  denke(um, lage = {}) {
    const a = this.auto, S = a.strecke, L = this.linie, s = a.raeder[0].boden.s || 0, n = mitte(a), v = Math.max(1, a.vor), j = s / L.ds, i0 = Math.round(s / S.ds) % S.N, li = S.links[i0], re = S.rechts[i0], ruhe = lage.gelb || lage.ruhig || lage.halten; const drin = !!a.raeder[0].boden.gasse; let vor = null, hinten = null, lo = -99, ro = 99, eng = false;
    for (const o of um) {
      if (o.box) continue; if (o.d > 0 && o.d < 150 && (!vor || o.d < vor.d)) vor = o; if (o.d < 0 && (!hinten || o.d > hinten.d)) hinten = o;
      const nah = LANG + 1.2 + Math.abs(v - o.v) * .6; if (Math.abs(o.d) < nah) { const br = o.b + .95 + FREI, hart = o.b + .95 + .14; if (o.n > n) ro = Math.min(ro, Math.max(o.n - br, Math.min(n - .15, o.n - hart))); else lo = Math.max(lo, Math.min(o.n + br, Math.max(n + .15, o.n + hart))); }      // neben mir: Diese Seite ist zu. Wer schon da ist, darf seinen Platz behalten und muss erst weichen, wenn es wirklich eng wird
    }
    const kl = -li + 1.1, kr = re - 1.1; if (Math.max(lo, kl) > Math.min(ro, kr)) eng = true; this.nMin = Math.max(lo, kl); this.nMax = Math.min(ro, kr); if (this.nMin > this.nMax) { const m = lo > -99 && ro < 99 ? (lo + ro) / 2 : lo > -99 ? kr : kl; this.nMin = this.nMax = klemm(m, kl, kr); }
    /* Nächste Bremszone und ihre Richtung */
    let brems = 999, seite = 0; for (let q = 1; q < 70; q++) { const i = Math.floor(j + q) % L.M; if (this.v[i] < v * .86 && this.v[i] < 70) { let k = 0; for (let e = 0; e < 30; e++) { const w = L.k[(i + e) % L.M]; if (Math.abs(w) > Math.abs(k)) k = w; } brems = q * L.ds; seite = k > 0 ? 1 : -1; break; } }
    const gerade = Math.abs(L.k[Math.floor(j) % L.M]) < 1 / 500; this.boost = false; let spur = 0, anteil = 0, plan = 'linie'; const zuN = (x, p) => klemm(x / (p < 0 ? li - SPURRAND : re - SPURRAND), -1, 1);
    /* Ist neben o auf Seite p Platz? Ränder und andere Autos zählen */
    const platz = (o, p) => { let r = p < 0 ? o.n - o.b + li : re - o.n - o.b; for (const x of um) if (x.w !== o.w && !x.box && x.d > -LANG - 6 - Math.max(0, x.v - v) * 1.6 && x.d < o.d + LANG + 8 && (x.n - o.n) * p > .3) r = Math.min(r, (x.n - o.n) * p - x.b - o.b); return r; };
    if (this.weg) plan = 'weg';
    else if (lage.start) { plan = 'start'; const p = n < 0 ? -1 : 1; spur = zuN(this.startN ??= n, p); anteil = 1; }
    else if (vor && !lage.halten && vor.v < Math.max(9, v * .5) && vor.d < 150 && (vor.d - LANG) / Math.max(1, v - vor.v) < 5) {      // Hindernis: dorthin, wo mehr Platz ist
      plan = 'ausweichen'; if (this.umN !== vor.w || !this.umP) { this.umN = vor.w; const l = platz(vor, -1), r = platz(vor, 1); this.umP = r + (n > vor.n ? .8 : -.8) > l ? 1 : -1; } const x = klemm(vor.n + this.umP * (vor.b + 1.5), -li + 1.1, re - 1.1); spur = zuN(Math.abs(x) < .3 ? .3 * this.umP : x, x < 0 ? -1 : 1); anteil = 1;
    } else if (lage.blau && hinten && !ruhe) { plan = 'platz'; spur = (hinten.n > n ? -1 : 1) * .75; if (brems < 160) spur = -seite * .7; anteil = gerade ? 1 : .5; if (v < 24) { spur = zuN(n, n < 0 ? -1 : 1); anteil = 1; } }
    else if (!ruhe) {
      const zeitV = vor ? (vor.d - LANG) / v : 9, lust = .25 + .75 * this.art.angriff, da = this.ziel === null ? null : um.find(o => o.w === this.ziel); this.sperre = Math.max(0, (this.sperre || 0) - .1);
      if (this.ziel !== null && (!da || da.d < -8 || da.d > 40 || da.d > LANG + 1 && platz(da, this.fest) < 2.0)) { this.ziel = null; this.sperre = 1.5; }
      if (this.ziel === null && !this.sperre && vor && zeitV < .3 + .6 * lust && (gerade || brems < 200) && (v - vor.v > .8 || zeitV < .5 * lust || brems < 220 && zeitV < .7 * lust) && this.v[Math.floor(j) % L.M] > 28) { let p = seite && brems < 420 ? seite : vor.n > 0 ? -1 : 1; if (platz(vor, p) < 2.5) p = -p; if (platz(vor, p) >= 2.5) { this.ziel = vor.w; this.fest = p; } }
      if (this.ziel !== null) { const o = um.find(x => x.w === this.ziel), p = this.fest; plan = 'vorbei'; let x = o.n + p * (o.b + .95 + FREI + .35); if (brems < 170 && p === seite) x = p > 0 ? Math.max(x, re - 2.2) : Math.min(x, -li + 2.2); x = klemm(x, -li + 1.2, re - 1.2); spur = zuN(Math.abs(x) < .3 ? .3 * p : x, x < 0 ? -1 : 1); anteil = o.d > 0 ? klemm(1 - (o.d - 15) / 22, 0, 1) : 1; this.boost = o.d > -3; }
      else if (hinten && gerade && brems < 420 && brems > 60) { const zeitH = (-hinten.d - LANG) / Math.max(5, hinten.v), hier = Math.ceil(s / 600); if (zeitH < .5 && zeitH > .06 && this.verteidigt !== hier) { this.verteidigt = hier; if (this.R() < .2 + .6 * this.art.angriff) { this.deckt = 26; this.deckSeite = seite; } } if (zeitH < .5) this.boost = true; }
      if (this.deckt > 0) { this.deckt--; if (this.ziel === null) { plan = 'deckt'; spur = this.deckSeite * .5; anteil = 1; } }
    } else { this.ziel = null; this.deckt = 0; }
    if (!lage.start) this.startN = undefined; this.plan2 = plan; this.sSpur = spur; this.sAnteil = anteil;
    /* Nie schneller auf jemanden zufahren, als dass man noch ohne Berührung abbremsen kann */
    this.folgt = 99; const rutschig = Math.min(1, this.naesse(v) * 1.1), ab = (lage.halten ? 5 : ruhe ? 8 : 9 + v * .27) * rutschig; for (const o of um) {
      if (o.d <= 0 || o.d > 160 || o.box && this.bahn !== 'box' || !o.box && drin) continue; const breit = o.b + .95 + .22, p = o.n + o.vn * .3; if (!this.weg && !lage.halten) { const dort = klemm(this.ort((s + Math.min(o.d, 30)) / L.ds), this.nMin, this.nMax); if (Math.abs(dort - p) > breit && Math.abs(n - p) > breit) continue; } else if (this.weg && Math.abs(o.n - n) > 2 && Math.abs(o.n - this.weg(S.rel((s + o.d) % S.laenge))) > 2) continue;
      const min = LANG + (o.b - .95) * .5 + (lage.abstand ?? .5 + v * .028), frei = o.d - min; this.folgt = Math.min(this.folgt, frei > 0 ? Math.sqrt(o.v * Math.abs(o.v) + 2 * ab * frei + (o.v < 0 ? 2 * o.v * o.v : 0)) : Math.max(0, o.v + frei * 1.8));
    }
    if (eng && vor && vor.d < LANG + 4) this.folgt = Math.min(this.folgt, vor.v - 2.5);      // eingeklemmt: zurückstecken
    /* Fehler: selten, vor Bremszonen, bei Druck von hinten öfter. Dann bremst man zu spät und muss sehen, wie man die Kurve noch bekommt */
    if (this.patzer && (this.patzer.bis -= .1) <= 0) this.patzer = null; const stelle = Math.floor(j / 12); if (!ruhe && !this.weg && brems < 130 && brems > 40 && this.patzerBei !== stelle) { this.patzerBei = stelle; const druck = hinten && -hinten.d < 14 ? 1.7 : 1; if (this.R() < .0045 * this.art.fehler * druck * (1.6 - this.art.koennen)) this.patzer = { bis: 3.2, um: 1.05 + this.R() * .10 }; }
    this.grenze = lage.grenze ?? 99; this.faktor += klemm((lage.faktor ?? 1) - this.faktor, -.05, .08);      // langsam ändern, damit bei Gelb niemand eine Vollbremsung macht
  }

  lenken() {
    this.fuehlen(); const a = this.auto, L = this.linie, S = a.strecke, k = a.k, e = this.e, o = a.raeder[0].boden, s = o.s || 0, n = mitte(a), v = Math.max(3, a.vor), u = s / L.ds, M = L.M; e.kupplung = 0; e.ers = 1; e.ueberholen = this.boost && this.darf && a.antrieb.soc > .25 * a.antrieb.d.speicher && a.antrieb.gang > 3;
    /* Festgefahren oder verkehrt herum: ein Stück zurück */
    if (this.rueck > 0) { this.rueck -= .01; a.antrieb.gang = -1; e.gas = .45; e.bremse = 0; const q = this.richtung(s, n); e.lenk = klemm(-q * 2, -1, 1); if (this.rueck <= 0) { a.antrieb.gang = 1; } return e; }
    /* Der gewünschte Weg ist Ideallinie plus Versatz. Der Versatz wandert weich dorthin, wo der Plan ihn haben will, höchstens 3,5 m je Sekunde. Wird das Auto weggeschoben, fängt er dort neu an */
    this.spur = this.sAnteil ? this.sSpur : this.spur; this.anteil = this.sAnteil || 0; const vor = 5 + v * .16, box = this.weg, linie = q => box ? box(S.rel(((s + q) % S.laenge + S.laenge) % S.laenge)) : this.linieQ((s + q) / L.ds), hier = linie(0);
    { const dt = .01, q = v * .3, will = box ? 0 : klemm(this.ort((s + q) / L.ds), Math.min(this.nMin, n + 1.5), Math.max(this.nMax, n - 1.5)) - linie(q), ab = n - hier - this.vers; if (Math.abs(ab) > .6) { this.vers += ab - Math.sign(ab) * .6; if (Math.abs(ab) > 3) this.versV = 0; } const w0 = 1.9; this.versV = klemm(this.versV + klemm(w0 * w0 * (will - this.vers) - 2 * w0 * this.versV, -6, 6) * dt, -3.5, 3.5); this.vers += this.versV * dt; }
    const nz = klemm(linie(vor) + this.vers + this.versV * vor / v, box ? -99 : Math.min(this.nMin, n + .5), box ? 99 : Math.max(this.nMax, n - .5)), z = S.punkt(s + vor, nz), dx = z.x - k.p[0], dz = z.z - k.p[2], R = k.R, lx = dx * R[0] + dz * R[6], lz = dx * R[2] + dz * R[8], l = hyp(lx, lz);
    const kw = 2 * lz / (l * l), kl = L.k[Math.floor(u + v * .06 / L.ds + .5) % M], ruhig = klemm(1 - (v - 45) / 40, .5, 1), eta = Math.max(0, v - 8) * .0011, ist = -k.w[1]; let w = (a.d.lf + a.d.lr) * kw + eta * v * v * (kl + (kw - kl) * ruhig) / 9.81 * .9 + (v * kw - ist) * .045; const q = k.v[0] * R[2] + k.v[2] * R[8], rollt = v > 8 ? atan2(q - k.w[1] * a.d.lf, v) : 0, rutsch = v > 8 ? atan2(q + k.w[1] * a.d.lr, v) : 0; if (v > 8) w = klemm(w, rollt - .115, rollt + .115);      // Vorderräder höchstens beim besten Schräglauf: Bricht das Heck aus, lenken sie dadurch von selbst gegen
    const schnell = Math.abs(rutsch) > .11 ? .07 : .03; e.lenk += klemm(klemm(w / a.d.lenkung.max, -1, 1) - e.lenk, -schnell, schnell);
    /* Tempo */
    let ziel; if (box) ziel = this.wegTempo(S.rel(s), v, u, n); else { const w1 = this.tempo(u + .5, n), w2 = this.tempo(u + v * .12 / L.ds + 1, linie(v * .12) + this.vers); ziel = Math.min(w1, w2); const sog = (a.sog[0] + a.sog[1] + a.sog[2]) / 3; if (ziel < 82) ziel *= 1 - .24 * (1 - sog); if (this.patzer) ziel *= this.patzer.um; if (o.belag?.id > 1) ziel = Math.min(ziel, 24 + this.art.koennen * 8); }
    ziel = Math.min(box ? ziel : ziel * this.faktor, this.folgt, this.grenze, this.vMax); const f = ziel - Math.max(0, a.vor); if (f < -.3) { e.gas = 0; e.bremse += klemm(klemm(-f * .30, 0, 1) - e.bremse, -.05, .05); } else { e.bremse = ziel < .3 ? 1 : 0; e.gas += klemm(klemm(.25 + f * .35, 0, ziel < .3 ? 0 : 1) - e.gas, -.08, .02); }
    if (ziel < .3 && v < 3.5) { e.gas = 0; e.bremse = 1; } if (Math.abs(rutsch) > .13) { e.gas = Math.min(e.gas, .25); if (Math.abs(rutsch) > .3 && v > 14) { e.gas = 0; e.bremse = Math.max(e.bremse, .35); } } const drau = a.raeder.filter(r => r.boden.belag?.id > 1).length; if (drau > 1) e.gas = Math.min(e.gas, .55);
    const k1 = L.k[Math.floor(u + v * .06 / L.ds + .5) % M]; e.flach = !this.weg && Math.abs(rutsch) < .05 && Math.abs(k1) < 1 / 900 && Math.abs(L.k[Math.floor(u + v * .9 / L.ds) % M]) < 1 / 500 && f > -.3 && e.gas > .9; return e;
  }
  /* Winkel zwischen Auto und Strecke, 0 heißt geradeaus */
  richtung() { const a = this.auto, S = a.strecke, s = a.raeder[0].boden.s || 0, p = S.punkt(s), R = a.k.R, l = hyp(R[0], R[6]); const c = (R[0] * p.tx + R[6] * p.tz) / l, q = (p.tx * R[6] - p.tz * R[0]) / l; return c > 0 ? q : q > 0 ? 2 - q : -2 - q; }
  /* Feste Bahnen statt Ideallinie. 'box': durch die Boxengasse, halt ist die Stelle des eigenen Platzes oder null zum Durchfahren. 'platz': auf den Startplatz. Stellen relativ zur Startlinie, für die Automitte */
  get weg() { return this.bahn === 'box' ? this.wegBox : this.bahn === 'platz' ? this.wegPlatz : null; }
  indieBox(halt = null) { this.bahn = 'box'; this.halt = this.haltQ = halt;      // haltQ: eingelenkt wird immer zum eigenen Platz, auch wenn dahinter gewartet werden muss
    this.ziel = null; this.patzer = null; }
  zumPlatz(k) { const p = this.auto.strecke.startplatz(k); this.bahn = 'platz'; this.halt = this.auto.strecke.rel(p.s); this.haltN = p.n; this.ziel = null; this.patzer = null; }
  frei() { this.bahn = null; this.halt = null; }
  wegTempo(sv, v, u, n) {
    const S = this.auto.strecke, b = S.box, s = sv - this.auto.d.lf, h = this.naesse(v); let z = 99; if (this.bahn === 'box') z = s < b.tempo[0] ? Math.sqrt(21.8 * 21.8 + 2 * (h < 1 ? 13.5 * h : 19) * (b.tempo[0] - s)) : s < b.tempo[1] ? 21.8 : 99;
    if (this.bahn === 'platz' || s < b.ein[0] + 30 || s > b.aus[0]) z = Math.min(z, this.faktor * Math.min(this.tempo(u + .5, n), this.tempo(u + v * .12 / this.linie.ds + 1, n))); if (this.halt !== null && s < this.halt + 2) { const r = this.halt - s; z = Math.min(z, r < .1 ? 0 : Math.sqrt(2 * (this.bahn === 'box' ? 7 * Math.min(1, h * 1.05) : 3.5 * Math.min(1, h * 1.3)) * r) * .97 + .05); } return z;
  }
  /* Alles Veränderliche, fürs Zurückspulen */
  sichern() { const o = { R: this.R.stand(), e: { ...this.e }, patzer: this.patzer && { ...this.patzer } }; for (const k of MERKT) o[k] = this[k]; return o; }
  laden(o) { for (const k of MERKT) this[k] = o[k]; this.R.stand(o.R); Object.assign(this.e, o.e); this.patzer = o.patzer && { ...o.patzer }; this.neuPlanen(); }
}
const MERKT = ['haft', 'alt', 'spur', 'anteil', 'sSpur', 'sAnteil', 'nMin', 'nMax', 'ziel', 'plan2', 'vMax', 'eigen', 'patzerBei', 'verteidigt', 'deckt', 'deckSeite', 'fest', 'rueck', 'folgt', 'boost', 'darf', 'vers', 'versV', 'sperre', 'umN', 'umP', 'startN', 'grenze', 'faktor', 'bahn', 'halt', 'haltQ', 'haltN', 'mut'];
