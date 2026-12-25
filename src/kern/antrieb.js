/* Antrieb: Verbrenner mit Turbo, Elektromotor, Energiespeicher, Kupplung, Achtganggetriebe, Sperrdifferential.
   Grenzen nach FIA-Technikregeln 2026 (Ausgabe 17), Artikel C5.2: Kraftstoffstrom, Leistung des Elektromotors
   je nach Tempo, 4 MJ nutzbarer Speicher, 8,5 MJ Rückgewinnung je Runde, 500 Nm, im Startbereich erst ab 50 km/h. */
import { PI, klemm, exp, misch } from './mathe.js';
export const RPM = 60 / (2 * PI);

/* Höchstens erlaubter Energiestrom des Kraftstoffs in MJ/h (C5.2.3 und C5.2.4) */
export const strom = n => n >= 10500 ? 3000 : 0.27 * n + 165;
/* Höchstens erlaubte Leistung des Elektromotors in kW je nach km/h (C5.2.8) */
export const eGrenze = (v, ueberholen) => klemm(ueberholen ? 7100 - 20 * v : v < 340 ? 1800 - 5 * v : 6900 - 20 * v, 0, 350);

export class Antrieb {
  constructor(d) {
    this.d = d; this.we = d.leerlauf / RPM; this.gang = 0; this.schalt = 0; this.sperre = 0; this.druck = 0.3; this.soc = d.speicher * 0.9; this.geladen = 0; this.sprit = d.tank;
    this.gas = 0; this.PV = 0; this.PE = 0; this.Tk = 0; this.stand = true; this.rutscht = false; this.neu = 0; this.rampe = 0;      // PV, PE: gerade abgegebene Leistung in W; Tk: Moment durch die Kupplung
  }
  get n() { return this.we * RPM; }
  get stufe() { const g = this.d.gaenge; return this.gang > 0 ? g[this.gang - 1] : this.gang < 0 ? -this.d.rueckwaerts : 0; }
  /* Volllast-Moment des Verbrenners an der Kurbelwelle, Reibung schon abgezogen */
  voll(n) { const d = this.d; if (d.kennlinie) return d.kennlinie(n) * d.leistung / (n / RPM); const P = d.wirkung * strom(n) / 3.6 * 1000; return P / (Math.max(n, 1500) / RPM) * (n > 12500 ? Math.max(0.55, 1 - (n - 12500) / 5000) : 1); }
  schlepp(n) { return this.d.schlepp0 + this.d.schlepp1 * n; }      // Widerstand ohne Gas
  schalte(auf, wl) {                                      // ein Gang rauf oder runter, wenn der Motor das aushält
    const d = this.d, z = this.gang + (auf ? 1 : -1); if (this.schalt > 0 || this.sperre > 0 || z > d.gaenge.length || z < -1) return false; if (!auf && z > 0 && wl * d.gaenge[z - 1] * RPM > d.begrenzer + 300) return false; if (z === -1 && wl > 2) return false; this.gang = z; this.schalt = auf ? d.schaltzeit : d.schaltzeit * 1.4; this.sperre = 0.09; this.neu = auf ? 1 : -1; return true;
  }
  automatik(wl, gas, bremse, kurve = false) {
    const d = this.d, g = d.gaenge; if (this.gang < 0) return; if (this.gang === 0) { if (gas > 0.02) this.schalte(true, wl); return; } const n = wl * g[this.gang - 1] * RPM; if (n > d.hoch && gas > 0.1 && !this.rutscht) this.schalte(true, wl); else if (this.gang > 1) { const m = wl * g[this.gang - 2] * RPM; if (m < (bremse > 0.05 ? d.hoch - (kurve ? 2600 : 700) : gas > 0.6 ? 9300 : 8200)) this.schalte(false, wl); }
  }
  /* wl: mittlere Drehzahl der Hinterräder, Jr: Trägheit an der Hinterachse, bremsA: gewünschtes Bremsmoment hinten (beide Räder).
     Liefert das Moment an der Hinterachse; hydraulisch bleibt übrig, was der Elektromotor nicht schafft. */
  schritt(dt, e, wl, Jr, bremsA, kmh, Ta) {
    const d = this.d, n = this.n, i = this.stufe; if (this.schalt > 0) this.schalt -= dt; if (this.sperre > 0) this.sperre -= dt; this.gas = e.gas; const zu = this.schalt > 0;
    const soll = e.gas * klemm((n - 3500) / 6000, 0, 1); this.druck += (soll - this.druck) * (1 - exp(-dt / (soll > this.druck ? d.lader * misch(1.8, 0.8, klemm(n / 11000, 0, 1)) : 0.12)));      // Turbo ohne Elektrohilfe: braucht einen Moment
    const schub = this.schlepp(n), leer = n < d.leerlauf ? (d.leerlauf - n) * 0.25 + schub : 0, an = this.sprit > 0 && n < d.begrenzer && !(zu && this.neu > 0); const s = e.schnitt ?? 1; let Tv = an ? e.gas * s * this.voll(n) * misch(d.sauger, 1, this.druck) : 0;      // s: Die Schlupfregelung lässt Zündungen aus, der Turbo dreht dabei weiter
    if (this.sprit > 0) this.sprit -= Math.max(Tv, 0) * this.we / d.wirkung / d.heizwert * dt; Tv = Math.max(Tv - schub * (1 - e.gas) * (1 - (e.mitlauf || 0)), -schub) + leer; if (zu && this.neu < 0 && i) Tv += klemm((wl * i - this.we) * 6, 0, 260);      // Zwischengas
    /* Elektromotor */
    let Pe = 0; if (i > 0 && !zu && wl >= 0) {
      const S = d.speicher, voll = this.soc / S; if (bremsA > 1) { if (this.soc < S && this.geladen < d.rueck) Pe = -Math.min(d.eMax, bremsA * wl); }
      else if (e.gas > 0.02) { const grenz = Math.min(d.eMax, d.eMax === 350000 ? eGrenze(kmh, e.ueberholen) * 1000 : d.eMax); if (kmh > 50 && this.soc > 0) Pe = grenz * e.gas * s * (e.ers === 2 || e.ueberholen ? 1 : e.ers === 0 ? 0 : klemm((voll - 0.08) / 0.25, 0, 1) * klemm((330 - kmh) / 60, 0.35, 1)); if (e.ers === 0 && e.gas > 0.9 && kmh > 120 && this.geladen < d.rueck && voll < 1) Pe = -90000; }
      else if (kmh > 60 && this.soc < S && this.geladen < d.rueck) Pe = -d.segeln;      // vom Gas: ein wenig laden
    }
    if (Pe > this.rampe) Pe = Math.min(Pe, Math.max(0, this.rampe) + 1.2e6 * dt); this.rampe = Pe;      // die Leistung setzt nicht schlagartig ein: volle 350 kW nach 0,3 s
    let Te = this.we > 50 ? klemm(Pe / this.we, -d.eMoment, d.eMoment) : 0; if (Te < 0 && bremsA > 1) Te = Math.max(Te, -bremsA / i); this.PE = Te * this.we; this.PV = Tv * this.we;
    if (this.PE > 0) this.soc = Math.max(0, this.soc - this.PE / d.eWirkung * dt); else { const E = -this.PE * d.eWirkung * dt; this.soc = Math.min(d.speicher, this.soc + E); this.geladen += E; }
    /* Kupplung: überträgt genau so viel, dass beide Seiten gleich schnell werden, höchstens aber ihre Haltekraft. Drehen die Räder gegen den Gang, schleift sie und bremst sie ab */
    const T = Tv + Te, Je = d.J; let halt = i === 0 || (zu && this.neu > 0) ? 0 : d.kupplung * (1 - e.kupplung); if (this.sperre > 0 && this.neu > 0) halt = Math.min(halt, Math.abs(T) + 450);      // nach dem Hochschalten sanft einkuppeln
    const wg = wl * i, wart = (e.gas > 0.02 ? misch(d.leerlauf + 500, d.anfahren, klemm(e.gas * 1.4, 0, 1)) : d.leerlauf) / RPM; if (i && wg < wart && !e.handkupplung) halt = Math.min(halt, Math.max(0, e.gas > 0.02 ? T + (this.we - wart) * 9 : (this.we - wart) * 4));      // Anfahren: Die Automatik lässt sie schleifen
    if (!i) { this.we = Math.max(0, this.we + T / Je * dt); this.Tk = 0; return { achse: 0, rest: bremsA }; }
    const Jg = Jr / (i * i), a = this.we + T / Je * dt, b = wg + Ta * i / Jr * dt, k = klemm((a - b) / (1 / Je + 1 / Jg) / dt, -halt, halt); this.we = Math.max(0, a - k / Je * dt); this.Tk = k; return { achse: k * i, rest: Math.max(0, bremsA + Math.min(0, k) * i) };      // die Bremse hinten ergänzt nur, was wirklich über die Kupplung ankommt
  }
}
