/* Was auf der Straße liegt: Staub, eingefahrener Gummi und lose Gummikrümel, in Feldern von 4 m Länge und einem halben Meter Breite.
   Jedes Rad fegt Staub und Krümel weg, legt etwas Gummi ab und wirft den Rest nach außen. So wird die Linie mit der Zeit
   griffiger und der Bereich daneben schlechter. Ein Feld gehört zu einer Fahrt, nicht zur Strecke.
   Größenordnung: bis zu 2 s je Runde zwischen grüner und eingefahrener Strecke (Nextgen-Auto, „Track evolution in Formula 1“).
   Wie sich das auf Staub, Gummi und Krümel aufteilt, ist eine Annahme. */
import { klemm, exp } from './mathe.js';
const LANG = 4, BREIT = 0.5, SPALTEN = 44, MITTE = SPALTEN / 2;

export class Gummi {
  constructor(S, linie = null, stand = 1) {
    this.M = Math.ceil(S.laenge / LANG); this.L = S.laenge; const n = this.M * SPALTEN; this.staub = new Float32Array(n); this.gummi = new Float32Array(n); this.kruemel = new Float32Array(n); this.kr = new Float32Array(this.M); for (let i = 0; i < this.M; i++) this.kr[i] = S.punkt ? S.punkt(i * LANG).k : 0; this.setze(stand, linie);
  }
  /* 0: grün, nach Regen oder am ersten Tag; 1: eingefahren wie nach dem Training; 2: viel Gummi wie am Ende eines Rennens */
  setze(stand, linie) {
    this.staub.fill(stand === 0 ? 1 : 0.55); this.gummi.fill(0); this.kruemel.fill(0); if (!stand || !linie) return this; const voll = stand === 1 ? 0.65 : 1; for (let i = 0; i < this.M; i++) {
      const q = i * LANG / linie.ds, a = Math.floor(q) % linie.M, b = (a + 1) % linie.M, f = q - Math.floor(q), n0 = linie.n[a] + (linie.n[b] - linie.n[a]) * f, kurve = klemm(Math.abs(this.kr[i]) * 60, 0, 1), aussen = this.kr[i] > 0 ? -1 : 1; for (let j = 0; j < SPALTEN; j++) {
        const x = (j - MITTE + 0.5) * BREIT - n0, r = Math.max(0, Math.abs(x) - 0.8), spur = exp(-r * r / 1.1), z = i * SPALTEN + j; this.gummi[z] = voll * spur; this.staub[z] *= 1 - spur; const seit = x * aussen - 3.6; this.kruemel[z] = (stand === 1 ? 0.35 : 0.9) * (0.25 + 0.75 * kurve) * exp(-seit * seit / (seit > 0 ? 5 : 1.2));      // Krümel sammeln sich außen neben der Linie
      }
    } return this;
  }
  /* Haftung an einer Stelle, 1 = voll eingefahren */
  haft(s, n) {
    const u = s / LANG, v = klemm(n / BREIT + MITTE - 0.5, 0, SPALTEN - 1.001), i = Math.floor(u), a = i % this.M, b = (a + 1) % this.M, f = u - i, j = Math.floor(v), g = v - j, p = a * SPALTEN + j, q = b * SPALTEN + j, m = A => (A[p] * (1 - g) + A[p + 1] * g) * (1 - f) + (A[q] * (1 - g) + A[q + 1] * g) * f;
    return 1 - 0.03 * m(this.staub) - 0.04 * (1 - m(this.gummi)) - 0.07 * m(this.kruemel);
  }
  /* Ein Rad rollt darüber: weg in m, dab: Abrieb in mm */
  fahre(s, n, weg, dab) {
    const i = Math.floor(s / LANG) % this.M, j = Math.floor(klemm(n / BREIT + MITTE, 1, SPALTEN - 2)), t = weg / LANG, q = i * SPALTEN; for (let d = -1; d <= 1; d++) { const z = q + j + d, w = d ? 0.35 : 1; this.staub[z] -= this.staub[z] * 0.09 * w * t; this.kruemel[z] -= this.kruemel[z] * 0.12 * w * t; this.gummi[z] += (1 - this.gummi[z]) * Math.min(0.2, 0.0012 * t + dab * 0.9) * w; }
    const k = j + (this.kr[i] > 0 ? -7 : 7); if (k > 0 && k < SPALTEN) this.kruemel[q + k] = Math.min(1, this.kruemel[q + k] + dab * 1.5);
  }
}
