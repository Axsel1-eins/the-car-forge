/* Was auf der Straße liegt: Staub, eingefahrener Gummi und lose Gummikrümel, in Feldern von 4 m Länge und einem halben Meter Breite.
   Jedes Rad fegt Staub und Krümel weg, legt etwas Gummi ab und wirft den Rest nach außen. So wird die Linie mit der Zeit
   griffiger und der Bereich daneben schlechter. Ein Feld gehört zu einer Fahrt, nicht zur Strecke.
   Größenordnung: bis zu 2 s je Runde zwischen grüner und eingefahrener Strecke (Nextgen-Auto, „Track evolution in Formula 1“).
   Wie sich das auf Staub, Gummi und Krümel aufteilt, ist eine Annahme. */
import { klemm, exp, pow } from './mathe.js'; import { haftNass, abfluss, gleichstand, VERDUNSTUNG } from './wetter.js';
export const LANG = 4, BREIT = 0.5, SPALTEN = 44, MITTE = SPALTEN / 2;

const VERDRAENGT = [.010, .016, .022];      // Anteil des Wassers, den ein Rad beim Überrollen mitnimmt: Bei zwanzig Autos ist die Linie nach fünf bis acht Runden trocken (Annahme)
export class Gummi {
  constructor(S, linie = null, stand = 1) {
    this.M = Math.ceil(S.laenge / LANG); this.L = S.laenge; const n = this.M * SPALTEN; this.staub = new Float32Array(n); this.gummi = new Float32Array(n); this.kruemel = new Float32Array(n); this.kr = new Float32Array(this.M); for (let i = 0; i < this.M; i++) this.kr[i] = S.punkt ? S.punkt(i * LANG).k : 0; this.S = S; this.linie = linie; this.wasser = null; this.nass = false; this.mittel = 0; this.zeile = 0; this.rest = 0; this.letzt = 1; this.eile = 1; this.setze(stand, linie);
  }
  /* 0: grün, nach Regen oder am ersten Tag; 1: eingefahren wie nach dem Training; 2: viel Gummi wie am Ende eines Rennens */
  setze(stand, linie) {
    this.staub.fill(stand === 0 ? 1 : 0.55); this.gummi.fill(0); this.kruemel.fill(0); if (!stand || !linie) return this; const voll = stand === 1 ? 0.65 : 1; for (let i = 0; i < this.M; i++) {
      const q = i * LANG / linie.ds, a = Math.floor(q) % linie.M, b = (a + 1) % linie.M, f = q - Math.floor(q), n0 = linie.n[a] + (linie.n[b] - linie.n[a]) * f, kurve = klemm(Math.abs(this.kr[i]) * 60, 0, 1), aussen = this.kr[i] > 0 ? -1 : 1; for (let j = 0; j < SPALTEN; j++) {
        const x = (j - MITTE + 0.5) * BREIT - n0, r = Math.max(0, Math.abs(x) - 0.8), spur = exp(-r * r / 1.1), z = i * SPALTEN + j; this.gummi[z] = voll * spur; this.staub[z] *= 1 - spur; const seit = x * aussen - 3.6; this.kruemel[z] = (stand === 1 ? 0.35 : 0.9) * (0.25 + 0.75 * kurve) * exp(-seit * seit / (seit > 0 ? 5 : 1.2));      // Krümel sammeln sich außen neben der Linie
      }
    } return this;
  }
  /* ---- Wasser ---- in mm je Feld. Es läuft zur tiefen Seite ab, verdunstet und wird von Reifen verdrängt */
  /* regen: Stärke in mm/h, die vor dem Start lange gefallen ist; eile: Zeitraffer */
  nassMachen(regen = 0, eile = 1) {
    const S = this.S, M = this.M; this.eile = eile; this.wasser = new Float32Array(M * SPALTEN); this.ab = new Float32Array(M * SPALTEN); for (let i = 0; i < M; i++) {
      const p = S.punkt(i * LANG), q = Math.abs(p.quer), senke = .5 + .5 * Math.abs(((i * .137) % 2) - 1) * Math.abs(((i * .0313 + .4) % 2) - 1) * 2, neig = Math.sqrt(q * q + p.steigung * p.steigung * .3 + .00022) * senke; for (let j = 0; j < SPALTEN; j++) { const x = (j - MITTE + .5) * BREIT, weg = q > .01 ? 2 + Math.abs(x + Math.sign(p.quer) * 6.5) : 2.5 + Math.abs(x); this.ab[i * SPALTEN + j] = abfluss(neig, weg); if (regen) this.wasser[i * SPALTEN + j] = pow(regen / 3600 / this.ab[i * SPALTEN + j], .6); }      // flache Stellen (Senken) halten das Wasser länger, dort stehen Pfützen
    } if (regen) { this.gummi.forEach((g, z) => { this.gummi[z] = g * .55; }); this.staub.fill(0); this.kruemel.fill(0); } this.nass = regen > 0; this.messe(); return this;
  }
  tiefe(s, n) { if (!this.nass) return 0; const u = s / LANG, v = klemm(n / BREIT + MITTE - .5, 0, SPALTEN - 1.001), i = Math.floor(u), a = i % this.M, b = (a + 1) % this.M, f = u - i, j = Math.floor(v), g = v - j, p = a * SPALTEN + j, q = b * SPALTEN + j, A = this.wasser; return (A[p] * (1 - g) + A[p + 1] * g) * (1 - f) + (A[q] * (1 - g) + A[q + 1] * g) * f; }
  /* Mittleres Wasser auf der Ideallinie, in jedem Linienpunkt dort, wo die Räder laufen */
  messe() { const L = this.linie, W = this.linieW ||= new Float32Array(L ? L.M : 0); let s = 0; if (L) for (let j = 0; j < L.M; j++) s += W[j] = (this.tiefe(j * L.ds, L.n[j] - .75) + this.tiefe(j * L.ds, L.n[j] + .75)) / 2; this.mittel = L ? s / L.M : 0; }
  /* Einen Zeitschritt Regen, Abfluss und Verdunstung. Jeder Aufruf schafft nur ein paar Reihen, nach einer Sekunde sind alle dran */
  wetter(dt, regen) {
    if (!this.wasser || !regen && !this.nass) return; this.rest += this.M * dt; const h = this.eile, dazu = regen / 3600 * h, weg = VERDUNSTUNG / 3600 * h, spuelt = regen / 3600 * h * .25, W = this.wasser; while (this.rest >= 1) {
      this.rest--; const q = this.zeile * SPALTEN; for (let j = q; j < q + SPALTEN; j++) { let w = W[j]; w += dazu; if (w > .012) w -= this.ab[j] * w * pow(w, .6667) * h; w -= weg; W[j] = w > 0 ? w : 0; if (spuelt) { this.gummi[j] -= this.gummi[j] * spuelt; this.kruemel[j] -= this.kruemel[j] * Math.min(1, spuelt * 6); this.staub[j] -= this.staub[j] * Math.min(1, spuelt * 6); } }
      if (++this.zeile >= this.M) { this.zeile = 0; this.nass = true; this.messe(); if (!regen) { let da = false; for (let j = 0; j < W.length; j++) if (W[j] > .002) { da = true; break; } this.nass = da; } }
    } if (regen) this.nass = true;
  }
  sichern() { return this.wasser ? { w: this.nass ? this.wasser.slice() : null, z: this.zeile, r: this.rest, m: this.mittel, n: this.nass } : null; }
  laden(o) { if (!o || !this.wasser) return; if (o.w) this.wasser.set(o.w); else this.wasser.fill(0); this.zeile = o.z; this.rest = o.r; this.nass = o.n; this.messe(); this.mittel = o.m; }
  /* Haftung an einer Stelle, 1 = voll eingefahren. art, v, profil: Reifen und Tempo, nur bei Nässe wichtig. letzt: der Anteil, den das Wasser kostet, hier: das Wasser in mm */
  haft(s, n, art = 0, tempo = 0, profil = 1) {
    const u = s / LANG, v = klemm(n / BREIT + MITTE - 0.5, 0, SPALTEN - 1.001), i = Math.floor(u), a = i % this.M, b = (a + 1) % this.M, f = u - i, j = Math.floor(v), g = v - j, p = a * SPALTEN + j, q = b * SPALTEN + j, m = A => (A[p] * (1 - g) + A[p + 1] * g) * (1 - f) + (A[q] * (1 - g) + A[q + 1] * g) * f;
    const g0 = m(this.gummi), t = 1 - 0.03 * m(this.staub) - 0.04 * (1 - g0) - 0.07 * m(this.kruemel); if (!this.nass) { this.letzt = 1; this.hier = 0; return t; } const w = this.hier = m(this.wasser), x = w / (w + .1); this.letzt = haftNass(art, w, tempo, profil); return (t * (1 - x) + (.97 - .05 * g0) * x) * this.letzt;      // im Nassen ist die eingefahrene Linie eher rutschig
  }
  /* Ein Rad rollt darüber: weg in m, dab: Abrieb in mm */
  fahre(s, n, weg, dab, art = 0) {
    const i = Math.floor(s / LANG) % this.M, j = Math.floor(klemm(n / BREIT + MITTE, 1, SPALTEN - 2)), t = weg / LANG, q = i * SPALTEN; if (this.nass) { const W = this.wasser, r = Math.min(.5, VERDRAENGT[art] * t * this.eile); for (let d = -1; d <= 1; d++) { const z = q + j + d, x = W[z] * r * (d ? .5 : 1); W[z] -= x; const o = z + (d < 0 ? -4 : 4); if (o > q && o < q + SPALTEN) W[o] += x * .3; } } for (let d = -1; d <= 1; d++) { const z = q + j + d, w = d ? 0.35 : 1; this.staub[z] -= this.staub[z] * 0.09 * w * t; this.kruemel[z] -= this.kruemel[z] * 0.12 * w * t; this.gummi[z] += (1 - this.gummi[z]) * Math.min(0.2, 0.0012 * t + dab * 0.9) * w; }
    const k = j + (this.kr[i] > 0 ? -7 : 7); if (k > 0 && k < SPALTEN) this.kruemel[q + k] = Math.min(1, this.kruemel[q + k] + dab * 1.5);
  }
}
