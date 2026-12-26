/* Fahrzeugdaten. „gemessen“ heißt: aus einer Quelle. „Annahme“ heißt: von mir plausibel gewählt und so gekennzeichnet. */
import { ROHLING_LUFT, ROHLING_LAST } from './rohling-luft.js'; import { ENTWURF } from './form.js';
const GAENGE = (oben, unten) => [1, 0.795, 0.655, 0.555, 0.478, 0.416, 0.366, 0.327].map(v => unten + (v - 0.327) / 0.673 * (oben - unten));
/* Fünf Mischungen. fenster: Oberfläche in °C mit voller Haftung, aus den Arbeitsbereichen von Pirelli (Saison 2019: 110–140, 110–135, 105–135, 90–120, 85–115 °C),
   innen um 5 und 10 Grad enger wie bei West/Limebeer; ruhe: Temperatur mit dem kleinsten Abrieb; tempo: Abrieb gegenüber der weichsten Mischung (Annahme aus üblichen Laufzeiten);
   haft: so gewählt, dass die Zeitabstände zu Pirellis Angaben passen (0,9, 0,7, 0,6 und 0,6 s je Runde) */
export const MISCHUNGEN = [
  { name: 'Sehr hart', fenster: [115, 130], ruhe: 125, tempo: 0.30, haft: 0.955, farbe: '#5aa9ff' }, { name: 'Hart', fenster: [115, 125], ruhe: 122, tempo: 0.41, haft: 0.980, farbe: '#f2f0ec' }, { name: 'Mittel', fenster: [110, 125], ruhe: 120, tempo: 0.55, haft: 1, farbe: '#ffc92e' },
  { name: 'Weich', fenster: [95, 110], ruhe: 105, tempo: 0.74, haft: 1.018, farbe: '#ff3b30' }, { name: 'Sehr weich', fenster: [90, 105], ruhe: 100, tempo: 1, haft: 1.036, farbe: '#c77dff' },
  /* Mit Profil. art: siehe wetter.js. Fenster, Haftung im Trockenen und Verschleiß sind Annahmen: Sie sollen im Nassen passen und im Trockenen schnell überhitzen */
  { name: 'Intermediate', art: 1, fenster: [48, 82], ruhe: 76, tempo: 0.95, haft: 0.82, ueber: .0030, farbe: '#2fc45a' }, { name: 'Regenreifen', art: 2, fenster: [40, 68], ruhe: 62, tempo: 1.15, haft: 0.74, ueber: .0040, farbe: '#2272ff' }
];
/* Wärmedaten nach West/Limebeer, Tabellen 2 bis 4 (Mittel aus links und rechts). strasse: im Text der Quelle 12 000 W/m²K, damit wäre der Wärmestrom zur Straße aber zehnmal so groß
   wie in ihrem Bild 5b (1 bis 3 kW). Hier gilt das Bild. pNenn: warmer Druck nach FIA/Pirelli, Barcelona 2026 (26,5 und 25,5 psi). Maße der Reifen von 2026. */
const PSI = 6894.76;
export const WAERME_V = { mt: 0.5, ct: 2400, mk: 9.5, ck: 1600, D: 0.705, B: 0.28, auf: 0.20, p1: 0.676, p3: 254, strasse: 900, profil: 5, pNenn: 26.5 * PSI, pMin: 25 * PSI };
export const WAERME_H = { mt: 0.5, ct: 2400, mk: 11.5, ck: 1600, D: 0.71, B: 0.375, auf: 0.22, p1: 0.539, p3: 202, strasse: 900, profil: 5, pNenn: 25.5 * PSI, pMin: 24 * PSI };

const fest = (a, s) => a.map(v => Math.round(v * s) / s);

/* Vergleichsauto: Datensatz der TU München (laptime-simulation, F1_Shanghai.ini), Rennwagen der Hybrid-Zeit bis 2025 */
export const VERGLEICH = {
  name: 'Vergleichswagen', masse: 733, lf: 1.968, lr: 1.632, hs: 0.335, spurV: 1.6, spurH: 1.6,      // gemessen
  Ixx: 130, Iyy: 1100, Izz: 1020, Ixy: 0,                   // Annahme (Größenordnung veröffentlichter Formelwagen)
  luft: { rho: 1.18, cwA: 1.56, caV: 2.20, caH: 2.68, flachCw: 0.17 / 1, flachCaV: 0, flachCaH: 0.10, seite: 1.6, hoehe: 0.30 },      // gemessen: c·A in m²
  rad: { RV: 0.33, RH: 0.33, mV: 20, mH: 24, JV: 1.0, JH: 1.25, kt: 270000, ct: 700 },      // Radius gemessen (Umfang 2,073 m), Rest Annahme
  reifenV: { Fz0: 3000, mux: 1.65, muy: 1.85, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.1075, alpha: 0.153, kLast: -0.08, lx: 0.12, ly: 0.32, nachlauf: 0.035 },      // Reibwerte gemessen; bester Schlupf 11 bis 10 % und 9 bis 8 Grad zwischen 2000 und 6000 N nach West/Limebeer; hinten 8 % steifer und Form der Kurve: Annahme
  reifenH: { Fz0: 3000, mux: 1.95, muy: 2.15, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.1075, alpha: 0.141, kLast: -0.08, lx: 0.12, ly: 0.36, nachlauf: 0.035 },
  feder: { kV: 160000, kH: 140000, hubV: 220000, hubH: 170000, stabV: 70000, stabH: 75000, zugV: 18000, zugH: 16000, druckV: 13000, druckH: 12000, rollV: 0.03, rollH: 0.06, nickV: 0.12, nickH: 0.15 },      // Annahme
  boden: { vorn: 0.035, hinten: 0.055 }, lenkung: { max: 0.33, ackermann: 0.4, nachlauf: 0.02 }, spurV_grad: 0.0, bremse: { max: 34000, vorn: 0.56, scheibe: 0.33 },
  antrieb: { leistung: 575000, kennlinie: n => n < 10500 ? 0.45 + 0.55 * Math.max(0, n - 3000) / 7500 : n < 12200 ? 1 : Math.max(0.4, 1 - (n - 12200) / 3500), wirkung: 0.5, tank: 60, heizwert: 43e6, schlepp0: 25, schlepp1: 0.0035, leerlauf: 4500, begrenzer: 13000, hoch: 12200, J: 0.055, lader: 0.12, sauger: 0.5,
    gaenge: fest(GAENGE(13.6, 4.45), 1000), rueckwaerts: 13, schaltzeit: 0.035, kupplung: 1400, anfahren: 9500, speicher: 4e6, eMax: 120000, eMoment: 200, eWirkung: 0.95, rueck: 2e6, segeln: 20000, wirkungsgrad: 0.95 },
  diff: { vor: 60, zug: 0.25, schub: 0.35 }
};

/* Der eigene Rennwagen, nach den Regeln von 2026: leichter, schmaler, viel mehr Strom, Flügel zum Flachstellen */
export const ROHLING = {
  name: 'Rohling 01', masse: 768, lf: 1.84, lr: 1.54, hs: 0.30, spurV: 1.62, spurH: 1.56,      // Mindestmasse mit Reifen und Radstand unter 3,40 m nach Regel, Aufteilung 45,6 : 54,4 (hinten sind 54 % vorgeschrieben)
  Ixx: 125, Iyy: 1040, Izz: 960, Ixy: 8,
  luft: { rho: 1.2, seite: 1.4, hoehe: 0.32 }, luftfeld: ROHLING_LUFT, last: ROHLING_LAST,      // Abtrieb und Widerstand rechnet luft.js aus der Form; nur die Seitenkraft ist eine Annahme
  rad: { RV: 0.3525, RH: 0.355, mV: 19, mH: 23, JV: 1.0, JH: 1.25, kt: 280000, ct: 700 },
  reifenV: { Fz0: 3000, mux: 1.65, muy: 1.84, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.1075, alpha: 0.153, kLast: -0.08, lx: 0.12, ly: 0.32, nachlauf: 0.035 },
  reifenH: { Fz0: 3000, mux: 1.88, muy: 2.04, dmu: -5e-5, C: 1.5, E: -1, kappa: 0.1075, alpha: 0.141, kLast: -0.08, lx: 0.12, ly: 0.36, nachlauf: 0.035 },      // zusammen gleich viel Haftung wie der Vergleichswagen abzüglich 3 %, aber gleichmäßiger verteilt, damit Setup und Flügel die Balance verschieben können (Annahme)
  waermeV: WAERME_V, waermeH: WAERME_H,
  feder: { kV: 150000, kH: 130000, hubV: 220000, hubH: 170000, stabV: 65000, stabH: 70000, zugV: 18000, zugH: 16000, druckV: 13000, druckH: 12000, iV: 0.462, iH: 0.447 }, lenkerV: ENTWURF.lenkerV, lenkerH: ENTWURF.lenkerH,      // Federraten am Rad, gültig bei der Übersetzung iV und iH; Rollzentrum, Nickausgleich, Sturz und Spur folgen aus den Querlenkern
  boden: { vorn: 0.035, hinten: 0.055 }, lenkung: { max: 0.33 }, bremse: { max: 34000, vorn: 0.55, scheibe: 0.33 },
  antrieb: { leistung: 400000, wirkung: 0.48, tank: 70, heizwert: 41e6, schlepp0: 25, schlepp1: 0.0035, leerlauf: 4500, begrenzer: 13500, hoch: 12300, J: 0.055, lader: 0.35, sauger: 0.45,      // 3000 MJ/h · 48 % = 400 kW
    gaenge: fest(GAENGE(14.4, 4.72), 1000), rueckwaerts: 13, schaltzeit: 0.035, kupplung: 1500, anfahren: 9500, speicher: 4e6, eMax: 350000, eMoment: 500, eWirkung: 0.95, rueck: 8.5e6, segeln: 80000, wirkungsgrad: 0.95 },
  diff: { vor: 60, zug: 0.25, schub: 0.35 }
};
