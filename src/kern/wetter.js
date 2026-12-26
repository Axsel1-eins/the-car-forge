/* Wetter: wann es wie stark regnet, wie Wasser die Haftung ändert und wie das Wasser abläuft.
   Grundlagen: Wassertiefe auf geneigtem Asphalt nach der Form von Gallaway (Regenstärke hoch 0,56 bis 0,6, längerer Weg tiefer, mehr Neigung flacher).
   Reifen: Pirelli nennt 85 Liter je Sekunde für den Regenreifen und 30 bis 40 für den Intermediate, jeweils bei 300 km/h. Auf 40 cm Breite sind das 2,5 mm und rund 1 mm Wasser.
   Umstieg vom Intermediate auf den Regenreifen laut Pirelli bei 118 % der trockenen Rundenzeit. Aufschwimmen eines glatten Reifens nach der NASA-Faustformel 10,35 · √p km/h, bei 1,8 bar rund 139 km/h.
   Wie sich die Haftung dazwischen aufteilt, ist angepasst und keine Messung. */
import { klemm, zufall, pow, exp } from './mathe.js';

/* Reifenart: glatt, Intermediate, Regenreifen. halb: Wassertiefe in mm, bei der die Hälfte des Verlusts da ist; verlust: höchster Verlust ohne Aufschwimmen; fasst: Wasser in mm, das ein neues Profil schluckt */
const ART = [{ halb: .13, verlust: .47, fasst: .10 }, { halb: .25, verlust: .20, fasst: .80 }, { halb: .50, verlust: .13, fasst: 2.4 }], VAUF = 38.6;
/* Haftung auf nasser Straße gegenüber trockener. w: Wasser in mm, v: Tempo in m/s, profil: was vom Gummi noch da ist (0 bis 1) */
export function haftNass(art, w, v, profil = 1) {
  if (w <= 0) return 1; const A = ART[art], h = w - (art ? A.fasst * (.25 + .75 * profil) : A.fasst), t = v / VAUF, auf = h > 0 ? h / (h + .5) * Math.min(1, t * t) * .85 : 0; return (1 - A.verlust * w / (w + A.halb)) * (1 - auf);
}
/* Ablauf je Feld, in 1/(s · mm^(2/3)): neigung als Steigung, weg in m bis zur höchsten Stelle. Dünner Film auf rauem Asphalt, Manning-Beiwert 0,05 */
export const abfluss = (neigung, weg) => Math.sqrt(neigung) / (.05 * weg) / 100;
/* Tiefe, die sich bei Dauerregen (mm/h) einstellt */
export const gleichstand = (regen, neigung = .02, weg = 6) => pow(regen / 3600 / abfluss(neigung, weg), .6);
export const VERDUNSTUNG = .7;      // mm je Stunde, bewölkter Tag mit Wind (Annahme)

/* Wetterlagen. nass: Wasser zu Beginn als Regenstärke, die es hinterlassen hätte. plan: [Anteil der Sitzung, mm/h] */
export const LAGEN = { trocken: 'Trocken', wechsel: 'Wechselhaft', regen: 'Regen', stark: 'Starkregen', nass: 'Nasse Strecke, kein Regen', zufall: 'Überraschung' };
export class Wetter {
  /* lage: aus LAGEN, dauer: Länge der Sitzung in s, eile: Zeitraffer für Regen und Trocknen, damit es auch in kurzen Rennen spannend wird */
  constructor({ lage = 'trocken', dauer = 600, saat = 1, eile = 1 } = {}) {
    const R = zufall(saat * 31 + 7); for (let i = 0; i < 3; i++) R(); if (lage === 'zufall') { const x = R(); lage = x < .5 ? 'trocken' : x < .8 ? 'wechsel' : x < .93 ? 'regen' : 'stark'; }
    this.lage = lage; this.dauer = dauer; this.saat = saat; this.eile = eile; this.start = 0; let P = [[0, 0]]; const zw = (a, b) => a + (b - a) * R();
    if (lage === 'regen' || lage === 'stark') { const m = lage === 'regen' ? 5 : 19; this.start = m; P = Array.from({ length: 9 }, (_, i) => [i / 6, m * zw(.6, 1.4)]); }
    if (lage === 'nass') this.start = 7;
    if (lage === 'wechsel') { if (R() < .55) { const a = zw(.12, .42), l = zw(.18, .34), m = zw(4, 15); P = [[0, 0], [a, 0], [a + .05, m * .6], [a + l * .5, m], [a + l, m * zw(.3, .8)], [a + l + .06, 0]]; if (R() < .35) P.push([a + l + .3, 0], [a + l + .36, m * .7], [a + l + .6, 0]); } else { const m = zw(5, 11), e = zw(.08, .4); this.start = m; P = [[0, m], [e, m * zw(.4, .9)], [e + .08, 0]]; } }
    this.plan = P.map(([a, r]) => [a * dauer, r]);
  }
  regen(t) { const P = this.plan; if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * (t - a) / (b - a); } return P[P.length - 1][1]; }
  /* Wolken 0 bis 1: ziehen vor dem Regen auf und bleiben danach noch etwas */
  wolken(t) { const v = this.dauer * .09; let m = 0; for (let i = -2; i <= 3; i++) m = Math.max(m, Math.min(1, this.regen(t + i * v / 2) / 3)); return Math.max(m, this.lage === 'trocken' ? 0 : .35); }
  /* Vorhersage für die nächsten Abschnitte: [Zeit bis dahin, Regenrisiko 0 bis 1, erwartete Stärke]. Je weiter weg, desto unsicherer, wie beim echten Radar */
  vorschau(t, schritte = 4, abstand = this.dauer / 8) { return Array.from({ length: schritte }, (_, i) => { const d = (i + 1) * abstand, z = t + d, k = Math.floor(z / abstand), f = zufall(this.saat * 101 + k * 17)() - .5, r = Math.max(this.regen(z), this.regen(z - abstand / 3) * .8), sicher = klemm(r / 1.5, 0, 1), unsicher = this.lage === 'trocken' ? .05 : Math.min(.45, .12 * (i + 1)); return [d, klemm(sicher * (1 - unsicher) + unsicher * (.5 + f), 0, 1), r]; }); }
}
/* Welche Reifenart passt? Mittlere Haftung einer Art auf den Wassertiefen W entlang der Linie, 1 = glatter Reifen im Trockenen. Mit mal und dazu lässt sich fragen, wie es bei mehr oder weniger Wasser wäre */
export const GRUND = [1, .82, .74];
export function bewerte(art, W, v = 45, mal = 1, dazu = 0) { let s = 0, n = 0; for (let j = 0; j < W.length; j += 9) { s += haftNass(art, Math.max(0, W[j] * mal + dazu), v); n++; } const m = n ? s / n : 1; return m * GRUND[art] * (art === 0 && m < .9 ? .97 : 1); }      // glatte Reifen kühlen im Nassen zusätzlich aus
/* Rundenzeit im Verhältnis zur trockenen Runde, je nach Haftung aus bewerte(). Gemessen mit dem Autopiloten auf dem Werkskurs */
const RUNDE = [[.2, 1.83], [.27, 1.71], [.34, 1.60], [.42, 1.47], [.53, 1.35], [.61, 1.26], [.7, 1.17], [.75, 1.123], [.8, 1.084], [.82, 1.064], [1, 1]];
export function rundeBei(g) { if (g <= RUNDE[0][0]) return RUNDE[0][1]; for (let i = 1; i < RUNDE.length; i++) if (g < RUNDE[i][0]) { const [a, x] = RUNDE[i - 1], [b, y] = RUNDE[i]; return x + (y - x) * (g - a) / (b - a); } return 1; }
export const artVon = m => m > 4 ? m - 4 : 0;      // Reifenart zur Nummer in MISCHUNGEN
/* Wie nass wird die Linie in den nächsten n Runden? Schätzung aus dem Regenradar. versatz: um wie viele Sekunden sich jemand dabei irrt */
export function aussicht(wetter, mittel, t, n, versatz = 0, runde = 72) { const A = []; let m = mittel; for (let i = 0; i < n; i++) { const z = gleichstand(wetter.regen(t + (i + .5) * runde + versatz)) * .9, h = wetter.eile; m = z > m ? m + (z - m) * Math.min(1, .45 * h) : z + (m - z) * exp(-.27 * h); A.push(m); } return A; }
/* Das Wetter einer Sitzung. Rennleitung und Seite davor rechnen hiermit gleich, darum stimmt das Radar. Kurze Rennen: Zeitraffer bis fünffach */
export function sitzungswetter({ lage, saat = 1, art = 'rennen', runden = 5, runde = 69, dauer = 300, einfuehrung = false, eile } = {}) { if (!lage || lage === 'trocken') return null; const d = art === 'rennen' ? runden * (runde + 5) + (einfuehrung ? 100 : 5) : dauer + 60; return new Wetter({ lage, saat, dauer: d, eile: eile ?? klemm(3000 / d, 1, 5) }); }
/* Luft und Asphalt in Grad: Wolken und Wasser kühlen beides ab. basis: trocken bei Sonne, o: wird beschrieben */
export function klima(o, basis, wolken, mittel) { const x = mittel / (mittel + .05); o.luft = basis.luft - 5 * wolken; o.boden = basis.boden - Math.max(0, basis.boden - o.luft - 1) * Math.max(x, .45 * wolken); return o; }
/* Worte für die Anzeige */
export const regenwort = r => r < .08 ? 'Kein Regen' : r < 2.5 ? 'Leichter Regen' : r < 11 ? 'Regen' : 'Starkregen', linienwort = m => m < .012 ? 'Linie trocken' : m < .1 ? 'Linie feucht' : m < .5 ? 'Linie nass' : 'viel Wasser';
