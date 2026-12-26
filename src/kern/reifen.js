/* Reifen nach der Magic Formula (Pacejka), kombiniert für längs und quer.
   Statt des reinen Schlupfs steckt im Reifen eine Verformung (u längs, w quer), die sich beim Rollen auf- und abbaut.
   Dadurch reagiert er mit kleiner Verzögerung wie in echt, hält das Auto im Stand am Hang und bleibt auch
   bei Schrittgeschwindigkeit ruhig. Vorbild: „transient single contact point“, Pacejka, Tire and Vehicle Dynamics, Kap. 7.

   Wärme und Verschleiß nach West und Limebeer, „Optimal tyre management for a high-performance race car“ (Vehicle System
   Dynamics 60, 2022), angepasst an Messdaten eines Formel-1-Autos in Barcelona. Drei Schichten: Oberfläche (schnell),
   Karkasse (träge) und die Luft darin, aus der sich der Druck ergibt. Reifen ohne Wärmedaten haften immer gleich gut. */
import { PI, sin, tan, atan, klemm, pow } from './mathe.js';

/* Form der Kurve: Höchstwert 1 genau bei x = 1, danach fällt sie ab */
export function kurve(C, E) {
  const ziel = tan(PI / (2 * C)); let a = 0, b = 50; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (m - E * (m - atan(m)) < ziel) a = m; else b = m; } const B = (a + b) / 2;
  return { B, f: x => { const y = B * x; return sin(C * atan(y - E * (y - atan(y)))); }, anstieg: B * C };
}

/* Sturz: Lehnt sich das Rad zur Kurvenmitte, haftet es quer etwas besser, am besten bei 2,5 Grad gegenüber der Straße. Lehnt es sich weg, verliert es. Beim Bremsen und Beschleunigen kostet jede Neigung.
   Größenordnung wie bei Rennreifen üblich: 2 % Gewinn, 2 % Verlust längs bei 3 Grad (Annahme, Messwerte gibt kein Hersteller heraus) */
const NEIG0 = .0436, NEIG_Y = 10.5, NEIG_X = 7.3;

export const LUFTDRUCK = 101325, NULL_C = 273.15;
/* Haftung je nach Temperatur der Oberfläche: im Fenster voll, darunter 0,186 % und darüber 0,091 % weniger je Grad (West/Limebeer, Bild 2a) */
export const haftWarm = (T, [a, b], ueber = 0.00091) => Math.max(0.6, T < a ? 1 - 0.00186 * (a - T) : T > b ? 1 - ueber * (T - b) : 1);
/* Haftung je nach abgefahrenem Anteil des Gummis (Bild 2b), hinter 1 kommt das Gewebe */
const ALT = [[0.08, 1], [0.2, 0.994], [0.4, 0.982], [0.5, 0.97], [0.6, 0.95], [0.7, 0.931], [0.8, 0.912], [0.88, 0.895], [0.95, 0.85], [1, 0.8], [1.1, 0.55]];
export function haftAlt(x) { if (x <= ALT[0][0]) return 1; for (let i = 1; i < ALT.length; i++) if (x < ALT[i][0]) { const [a, p] = ALT[i - 1], [b, q] = ALT[i]; return p + (q - p) * (x - a) / (b - a); } return 0.55; }

export class Reifen {
  constructor(d, warm = null) {
    this.d = d; const k = kurve(d.C, d.E); this.f = k.f; this.anstieg = k.anstieg; this.u = 0; this.w = 0;
    this.Fx = 0; this.Fy = 0; this.Mz = 0; this.rho = 0; this.kappa = 0; this.alpha = 0;      // Kräfte, Rückstellmoment, Auslastung (1 = Höchstwert), Schlupf
    this.W = warm; this.haft = 1; this.steif = 1; this.weich = 1; this.cr = 0.012; this.To = this.Tk = this.Tg = 20; this.ab = 0; this.reib = 0; this.dab = 0; this.eile = this.schleif = 1; this.m = null; this.p0 = this.p = warm ? warm.pNenn : 0; this.T0 = 70; this.nass = 0;      // nass: Wasser unter dem Reifen in mm, setzt das Auto; haft: Haftung gegenüber dem besten Zustand; cr: Rollwiderstand; reib: Gleitleistung in W; eile: Zeitraffer beim Verschleiß; schleif: wie rau der Asphalt der Strecke ist
    if (warm) { const L = 1 / (1 / warm.D + 1 / warm.B); warm.hk ??= 0.0287 / L * 0.0239 * pow(L / 1.9e-5, 0.805); warm.A ??= PI * warm.D * warm.B; }      // Wärmeübergang an den Fahrtwind, Gleichung 10; Fläche rundum
  }
  mux(Fz) { const d = this.d; return Math.max(0.5, d.mux + d.dmu * (Fz - d.Fz0)); }
  muy(Fz) { const d = this.d; return Math.max(0.5, d.muy + d.dmu * (Fz - d.Fz0)); }
  leer() { this.u = this.w = this.Fx = this.Fy = this.Mz = this.rho = 0; }
  /* Frischer Reifen: Mischung, Druck in Pa (gemessen bei T0 Grad) und Vorwärmung */
  neu(m, druck, T0 = 70) { this.m = m; this.p0 = druck; this.T0 = this.To = this.Tk = this.Tg = T0; this.ab = this.eile ? 0 : this.glatt; this.werte(); return this; }
  /* So viel muss herunter, bis die neue, glatte Oberfläche eingefahren ist, in mm */
  get glatt() { return 0.15 * this.m.tempo * this.schleif; }
  /* Alles, was aus Temperatur, Druck und Verschleiß folgt */
  werte() {
    const W = this.W, m = this.m; if (!W || !m) { this.haft = this.steif = this.weich = 1; this.cr = 0.012; return; } this.p = (this.p0 + LUFTDRUCK) * (this.Tg + NULL_C) / (this.T0 + NULL_C) - LUFTDRUCK; const q = klemm(this.p / W.pNenn - 1, -0.6, 0.6), ein = this.ab / this.glatt, roh = ein < 1 ? 1 - ein : 0;
    this.haft = m.haft * haftWarm(this.To, m.fenster, m.ueber) * haftAlt(this.ab / W.profil) * (1 - 0.065 * roh * roh) * (1 - 0.08 * q - 0.25 * q * q);      // neu ist die Oberfläche noch glatt, nach rund einer Runde ist sie eingefahren
    this.steif = 1 + 0.7 * q; this.weich = 1 - 0.3 * q; this.cr = 0.012 * (1 - 0.4 * q + 0.28 * q * q);      // mehr Druck: steifer, reagiert früher, rollt leichter (Rollwiderstand ~ Druck^-0,4 nach SAE J2452)
  }
  /* Vx, Vy: Tempo des Aufstandspunkts längs und quer; Vr: Umfangsgeschwindigkeit des Rades; luft, boden: Grad Celsius; rau: wie stark der Belag am Gummi reibt; neig: Neigung des Rades zur Straße nach rechts (rad) */
  schritt(dt, Fz, Vx, Vy, Vr, grip, luft = 25, boden = 35, rau = 1, neig = 0) {
    const d = this.d, V = Vx < 0 ? -Vx : Vx, gx = Vr - Vx, gy = -Vy; if (Fz <= 0) { this.leer(); this.reib = this.dab = 0; if (this.m) this.waerme(dt, 0, V, luft, boden, 0); return; }
    const u0 = this.u, w0 = this.w; this.u = (this.u + gx * dt) / (1 + V * dt / d.lx); this.w = (this.w + gy * dt) / (1 + V * dt / d.ly);
    const last = (1 + d.kLast * (Fz / d.Fz0 - 1)) * this.weich, kp = d.kappa * last, ap = d.alpha * last, ruhe = 0.005 * klemm(1 - V / 3, 0, 1); let sx = (this.u + gx * ruhe) / d.lx / kp, sy = (this.w + gy * ruhe) / d.ly / ap, rho = Math.sqrt(sx * sx + sy * sy);
    const max = 3 + 9 * klemm(V / 10, 0, 1); if (rho > max) { const k = max / rho; this.u *= k; this.w *= k; sx *= k; sy *= k; rho = max; }      // völlig rutschend verformt er sich nicht weiter
    const g = rho > 1e-9 ? this.f(rho) / rho : this.anstieg, h = grip * this.haft, in_ = neig * sy / Math.sqrt(rho * rho + .02), mx = this.mux(Fz) * h * (1 - NEIG_X * neig * neig), my = this.muy(Fz) * h * (1 + Math.max(-.2, NEIG_Y * in_ * (2 * NEIG0 - in_))); this.Fx = mx * Fz * g * sx; this.Fy = my * Fz * g * sy; this.rho = rho; this.kappa = this.u / d.lx; this.alpha = atan(this.w / d.ly);
    this.Mz = -this.Fy * d.nachlauf * Math.max(0, 1 - rho * 0.7);      // der pneumatische Nachlauf verschwindet kurz vor dem Rutschen: Die Lenkung wird leicht
    if (this.m) { this.reib = Math.max(0, this.Fx * (gx - (this.u - u0) / dt) + this.Fy * (gy - (this.w - w0) / dt)); this.waerme(dt, Fz, V, luft, boden, rau); }      // was nicht in die Verformung geht, wird Reibung
  }
  waerme(dt, Fz, V, luft, boden, rau) {
    const W = this.W, m = this.m, x = this.nass > 0 && Fz > 1 ? this.nass / (this.nass + .15) : 0, weich = m.art ? 1 - x : 0, Q1 = W.p1 * this.reib * rau * (1 + weich), Q2 = this.cr * V * (Fz + 0.1 * (Math.abs(this.Fx) + Math.abs(this.Fy))), auf = Fz > 1 ? W.auf * 0.056 * pow(Fz / 1000, 0.7) * Math.sqrt(W.pNenn / Math.max(5e4, this.p)) : 0;      // Reibung am Boden, Walken der Karkasse, Aufstandsfläche. Die Blöcke eines Regenreifens knicken auf trockener Straße hin und her: viel mehr Wärme, und der heiße Gummi reibt sich schnell ab (Annahme)
    const Q3 = (12 + (V > 0.1 ? W.hk * pow(V, 0.805) : 0)) * (1 + x) * (W.A - auf) * (this.To - luft), Q4 = W.strasse * (1 + 5 * x) * auf * (0.8 - 0.5 * Math.min(1, this.rho)) * (this.To - (boden + (luft + 1 - boden) * x)), Q5 = W.p3 * W.A * (this.Tk - this.To);      // an die Luft, an die Straße, aus der Karkasse. Wasser kühlt viel stärker als trockener Asphalt und nimmt der Straße die Wärme (Annahme: bis sechsmal so viel)
    this.Q = [Q1, Q2, Q3, Q4, Q5]; this.To += (Q1 - Q3 - Q4 + Q5) / (W.mt * W.ct) * dt; this.Tk += (Q2 - Q5) / (W.mk * W.ck) * dt; this.Tg += ((this.Tk - this.Tg) / 60 - (this.Tg - luft) / 260) * dt;
    const kalt = Math.max(0, m.ruhe - this.To), heiss = Math.max(0, this.To - m.ruhe), arbeit = Q1 / 10000; this.dab = Q1 > 1 ? m.tempo * this.eile * this.schleif * (1 - 0.55 * weich) * (0.09 * pow(Q1 / 150000, 1.6) + arbeit * (0.4e-5 * m.tempo * m.tempo * kalt * kalt + 0.8e-5 * heiss * heiss)) : 0; this.ab = Math.min(W.profil * 1.15, this.ab + this.dab * dt);      // Abrieb in mm: Reibung, Körnen bei zu kaltem und Blasen bei zu heißem Gummi (Gleichungen 16 bis 18). In der Quelle körnt ein kalter Reifen auch, wenn er steht; hier zählt es erst mit der Arbeit, im Verhältnis zu 10 kW, dem Mittel ihrer Messrunde. Harte Mischungen körnen seltener (Annahme)
    this.werte();
  }
  /* Farbe der Anzeige: −1 zu kalt, 0 im Fenster, 1 zu heiß; fließend dazwischen */
  get lage() { if (!this.m) return 0; const [a, b] = this.m.fenster; return this.To < a ? -Math.min(1, (a - this.To) / 40) : this.To > b ? Math.min(1, (this.To - b) / 45) : 0; }
}
