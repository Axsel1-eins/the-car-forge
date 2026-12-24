/* Reifen nach der Magic Formula (Pacejka), kombiniert für längs und quer.
   Statt des reinen Schlupfs steckt im Reifen eine Verformung (u längs, w quer), die sich beim Rollen auf- und abbaut.
   Dadurch reagiert er mit kleiner Verzögerung wie in echt, hält das Auto im Stand am Hang und bleibt auch
   bei Schrittgeschwindigkeit ruhig. Vorbild: „transient single contact point“, Pacejka, Tire and Vehicle Dynamics, Kap. 7. */
import { PI, sin, tan, atan, klemm } from './mathe.js';

/* Form der Kurve: Höchstwert 1 genau bei x = 1, danach fällt sie ab */
export function kurve(C, E) {
  const ziel = tan(PI / (2 * C)); let a = 0, b = 50; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (m - E * (m - atan(m)) < ziel) a = m; else b = m; } const B = (a + b) / 2;
  return { B, f: x => { const y = B * x; return sin(C * atan(y - E * (y - atan(y)))); }, anstieg: B * C };
}

export class Reifen {
  constructor(d) {
    this.d = d; const k = kurve(d.C, d.E); this.f = k.f; this.anstieg = k.anstieg; this.u = 0; this.w = 0;
    this.Fx = 0; this.Fy = 0; this.Mz = 0; this.rho = 0; this.kappa = 0; this.alpha = 0;      // Kräfte, Rückstellmoment, Auslastung (1 = Höchstwert), Schlupf
  }
  mux(Fz) { const d = this.d; return Math.max(0.5, d.mux + d.dmu * (Fz - d.Fz0)); }
  muy(Fz) { const d = this.d; return Math.max(0.5, d.muy + d.dmu * (Fz - d.Fz0)); }
  leer() { this.u = this.w = this.Fx = this.Fy = this.Mz = this.rho = 0; }
  /* Vx, Vy: Tempo des Aufstandspunkts längs und quer; Vr: Umfangsgeschwindigkeit des Rades */
  schritt(dt, Fz, Vx, Vy, Vr, grip) {
    const d = this.d, V = Vx < 0 ? -Vx : Vx, gx = Vr - Vx, gy = -Vy; if (Fz <= 0) { this.leer(); return; }
    this.u = (this.u + gx * dt) / (1 + V * dt / d.lx); this.w = (this.w + gy * dt) / (1 + V * dt / d.ly);
    const last = 1 + d.kLast * (Fz / d.Fz0 - 1), kp = d.kappa * last, ap = d.alpha * last, ruhe = 0.005 * klemm(1 - V / 3, 0, 1); let sx = (this.u + gx * ruhe) / d.lx / kp, sy = (this.w + gy * ruhe) / d.ly / ap, rho = Math.sqrt(sx * sx + sy * sy);
    const max = 3 + 9 * klemm(V / 10, 0, 1); if (rho > max) { const k = max / rho; this.u *= k; this.w *= k; sx *= k; sy *= k; rho = max; }      // völlig rutschend verformt er sich nicht weiter
    const g = rho > 1e-9 ? this.f(rho) / rho : this.anstieg, mx = this.mux(Fz) * grip, my = this.muy(Fz) * grip; this.Fx = mx * Fz * g * sx; this.Fy = my * Fz * g * sy; this.rho = rho; this.kappa = this.u / d.lx; this.alpha = atan(this.w / d.ly);
    this.Mz = -this.Fy * d.nachlauf * Math.max(0, 1 - rho * 0.7);      // der pneumatische Nachlauf verschwindet kurz vor dem Rutschen: Die Lenkung wird leicht
  }
}
