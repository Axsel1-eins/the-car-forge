/* Fahrzeugdaten. „gemessen“ heißt: aus einer Quelle. „Annahme“ heißt: von mir plausibel gewählt und so gekennzeichnet. */
const GAENGE = (oben, unten) => [1, 0.795, 0.655, 0.555, 0.478, 0.416, 0.366, 0.327].map(v => unten + (v - 0.327) / 0.673 * (oben - unten));
const fest = (a, s) => a.map(v => Math.round(v * s) / s);

/* Vergleichsauto: Datensatz der TU München (laptime-simulation, F1_Shanghai.ini), Rennwagen der Hybrid-Zeit bis 2025 */
export const VERGLEICH = {
  name: 'Vergleichswagen', masse: 733, lf: 1.968, lr: 1.632, hs: 0.335, spurV: 1.6, spurH: 1.6,      // gemessen
  Ixx: 130, Iyy: 1100, Izz: 1020, Ixy: 0,                   // Annahme (Größenordnung veröffentlichter Formelwagen)
  luft: { rho: 1.18, cwA: 1.56, caV: 2.20, caH: 2.68, flachCw: 0.17 / 1, flachCaV: 0, flachCaH: 0.10, seite: 1.6, hoehe: 0.30 },      // gemessen: c·A in m²
  rad: { RV: 0.33, RH: 0.33, mV: 20, mH: 24, JV: 1.0, JH: 1.25, kt: 270000, ct: 700 },      // Radius gemessen (Umfang 2,073 m), Rest Annahme
  reifenV: { Fz0: 3000, mux: 1.65, muy: 1.85, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.09, alpha: 0.10, kLast: 0.05, lx: 0.12, ly: 0.32, nachlauf: 0.035 },      // Reibwerte gemessen, Form Annahme
  reifenH: { Fz0: 3000, mux: 1.95, muy: 2.15, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.095, alpha: 0.092, kLast: 0.05, lx: 0.12, ly: 0.36, nachlauf: 0.035 },
  feder: { kV: 160000, kH: 140000, hubV: 220000, hubH: 170000, stabV: 70000, stabH: 75000, zugV: 18000, zugH: 16000, druckV: 13000, druckH: 12000, rollV: 0.03, rollH: 0.06, nickV: 0.12, nickH: 0.15 },      // Annahme
  boden: { vorn: 0.035, hinten: 0.055 }, lenkung: { max: 0.33, ackermann: 0.4, nachlauf: 0.02 }, spurV_grad: 0.0, bremse: { max: 34000, vorn: 0.56, scheibe: 0.33 },
  antrieb: { leistung: 575000, kennlinie: n => n < 10500 ? 0.45 + 0.55 * Math.max(0, n - 3000) / 7500 : n < 12200 ? 1 : Math.max(0.4, 1 - (n - 12200) / 3500), wirkung: 0.5, tank: 60, heizwert: 43e6, schlepp0: 25, schlepp1: 0.0035, leerlauf: 4500, begrenzer: 13000, hoch: 12200, J: 0.055, lader: 0.12, sauger: 0.5,
    gaenge: fest(GAENGE(13.6, 4.45), 1000), rueckwaerts: 13, schaltzeit: 0.035, kupplung: 1400, anfahren: 9500, speicher: 4e6, eMax: 120000, eMoment: 200, eWirkung: 0.95, rueck: 2e6, segeln: 20000, wirkungsgrad: 0.95 },
  diff: { vor: 60, zug: 0.25, schub: 0.35 }
};

/* Der eigene Rennwagen, nach den Regeln von 2026: leichter, schmaler, viel mehr Strom, Flügel zum Flachstellen */
export const ROHLING = {
  name: 'Rohling 01', masse: 768, lf: 1.82, lr: 1.56, hs: 0.30, spurV: 1.62, spurH: 1.56,      // Mindestmasse mit Reifen und Radstand unter 3,40 m nach Regel, Aufteilung 46 : 54
  Ixx: 125, Iyy: 1040, Izz: 960, Ixy: 8,
  luft: { rho: 1.2, cwA: 1.18, caV: 1.72, caH: 2.18, flachCw: 0.36, flachCaV: 0.70, flachCaH: 0.95, seite: 1.4, hoehe: 0.32 },      // Annahme, bis der Aerodynamik-Rechner da ist
  rad: { RV: 0.3525, RH: 0.355, mV: 19, mH: 23, JV: 1.0, JH: 1.25, kt: 280000, ct: 700 },
  reifenV: { Fz0: 3000, mux: 1.62, muy: 1.80, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.09, alpha: 0.10, kLast: 0.05, lx: 0.12, ly: 0.32, nachlauf: 0.035 },
  reifenH: { Fz0: 3000, mux: 1.90, muy: 2.08, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.095, alpha: 0.092, kLast: 0.05, lx: 0.12, ly: 0.36, nachlauf: 0.035 },
  feder: { kV: 150000, kH: 130000, hubV: 220000, hubH: 170000, stabV: 65000, stabH: 70000, zugV: 18000, zugH: 16000, druckV: 13000, druckH: 12000, rollV: 0.03, rollH: 0.06, nickV: 0.12, nickH: 0.15 },
  boden: { vorn: 0.035, hinten: 0.055 }, lenkung: { max: 0.33, ackermann: 0.4, nachlauf: 0.02 }, bremse: { max: 34000, vorn: 0.55, scheibe: 0.33 },
  antrieb: { leistung: 400000, wirkung: 0.48, tank: 70, heizwert: 41e6, schlepp0: 25, schlepp1: 0.0035, leerlauf: 4500, begrenzer: 13500, hoch: 12300, J: 0.055, lader: 0.35, sauger: 0.45,      // 3000 MJ/h · 48 % = 400 kW
    gaenge: fest(GAENGE(14.4, 4.72), 1000), rueckwaerts: 13, schaltzeit: 0.035, kupplung: 1500, anfahren: 9500, speicher: 4e6, eMax: 350000, eMoment: 500, eWirkung: 0.95, rueck: 8.5e6, segeln: 80000, wirkungsgrad: 0.95 },
  diff: { vor: 60, zug: 0.25, schub: 0.35 }
};
