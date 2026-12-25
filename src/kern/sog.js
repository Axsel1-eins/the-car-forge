/* Windschatten: Ein Auto zieht Luft hinter sich her. Wer darin fährt, hat weniger Widerstand, aber auch weniger Abtrieb.
   Wie viel Bewegung in der Luft steckt, folgt aus dem Impulssatz: Das vordere Auto verliert je Sekunde so viel Schwung an die Luft, wie sein Widerstand groß ist. Die Schleppe wird nach hinten breiter und dadurch schwächer.
   Jedes Auto merkt sich, wo es gefahren ist. Die Luft bleibt dort stehen, darum liegt der Windschatten auch in Kurven auf seiner Spur.
   Der Zuschlag je Bauteil ist so gewählt, dass 10 m dahinter rund 80 % und 20 m dahinter rund 90 % des Abtriebs bleiben (CFD der FIA zu den Autos von 2026, The Race, Achse zu Achse gemessen) */
import { PI, exp } from './mathe.js';
const FELD = 5, ZUSCHLAG = [1.55, 1.35, 1.15, 1, 1], WEITE = 90;
export class Spur {
  constructor(S) { this.L = S.laenge; this.M = Math.ceil(S.laenge / FELD); this.n = new Float64Array(this.M); this.v = new Float64Array(this.M); this.c = new Float64Array(this.M); this.s = 0; }
  /* Beim Fahren laufend aufrufen */
  merke(a) { const b = a.raeder[0].boden; if (b.s === undefined) return; this.s = b.s; const i = Math.floor(b.s / FELD) % this.M; this.n[i] = b.n; this.v[i] = Math.max(0, a.vor); this.c[i] = a.cw * a.d.luft.rho / 1.2; }
}
/* Wie stark der Staudruck an den fünf Teilen eines Autos bei s, n mit Tempo v sinkt. o: fünf Faktoren, 1 heißt freie Luft. Rückgabe: Anteil, um den der Widerstand sinkt */
export function windschatten(o, s, n, v, spuren, eigene) {
  let d0 = 0; if (v > 8) for (const P of spuren) { if (P === eigene) continue; let d = P.s - s; if (d < -P.L / 2) d += P.L; else if (d > P.L / 2) d -= P.L; if (d < 3.4 || d > WEITE) continue; const i = Math.floor((((s + 1.5) % P.L) + P.L) % P.L / FELD) % P.M, w = .75 + .035 * d, q = n - P.n[i], tief = P.c[i] / (4 * PI * w * w) * exp(-q * q / (2 * w * w)) * P.v[i] / v, nah = Math.min(1, (d - 3.4) / 1.6) * Math.min(1, (WEITE - d) / 20); d0 += tief * nah; }
  d0 = Math.min(.35, d0); const f = 1 - (1 - d0) * (1 - d0); for (let i = 0; i < 5; i++) o[i] = 1 - Math.min(.7, f * ZUSCHLAG[i]); return f;
}
