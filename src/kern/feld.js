/* Das Fahrerfeld: Wer fährt wie? Alle Gegner fahren dasselbe Grundauto mit derselben Physik wie du. Sie unterscheiden sich nur im Fahrstil.
   Je Fahrer: eigenes Können (-1 bis 1 rund um die eingestellte Stärke), Angriffslust, Fehler, Reifen schonen, Start (0 bis 1). Alles erfunden. */
import { TEAMS } from './teams.js'; import { koennenAus } from './wochenende.js';
const STIL = [
  [.5, .5, .2, .5, .5], [.35, .45, .15, .7, .6], [.9, .7, .15, .6, .8], [.4, .9, .5, .3, .7], [.6, .3, .1, .9, .4], [.1, .6, .3, .5, .6], [.7, .8, .3, .4, .5], [.2, .4, .2, .8, .5], [1, .5, .1, .7, .6], [-.1, .5, .3, .6, .4], [0, .8, .6, .3, .9],
  [-.3, .3, .2, .7, .5], [.3, .6, .25, .5, .3], [-.2, .7, .4, .4, .7], [-.5, .9, .7, .2, .6], [.15, .2, .1, 1, .4], [-.4, .5, .3, .6, .5], [-.7, .6, .5, .4, .8], [-.6, .3, .2, .8, .3], [-.8, .8, .6, .3, .6], [-.9, .4, .4, .6, .4], [-1, .5, .5, .5, .5]
];
const PLATZ = [0, 1, 8, 2, 4, 6, 3, 12, 7, 15, 5, 9, 13, 10, 11, 16, 14, 18, 17, 20, 19, 21];      // welcher Stil zu welchem Fahrer gehört, damit starke und schwache Fahrer in allen Teams sitzen
export const fahrerZahl = TEAMS.length * 2;
/* Fahrstil eines Stammfahrers: [eigenes Können, Angriffslust, Fehler, Reifen schonen, Start] */
export const stil = i => STIL[PLATZ[i]];
/* Fahrer i: 0 bist du, 1 dein Teamkollege, dann der Reihe nach die anderen Teams */
export function fahrer(i, staerke = 60) { const T = TEAMS[i >> 1], f = T.fahrer[i & 1], [eigen, angriff, fehler, schonung, start] = STIL[PLATZ[i]]; return { i, name: f.name, kurz: f.kurz, nr: f.nr, team: i >> 1, farbe: T.haupt, zweit: T.zweit, art: { koennen: koennenAus(staerke, eigen), angriff, fehler, schonung, start } }; }
export const fahrerfeld = (n, staerke) => Array.from({ length: n }, (_, i) => fahrer(i, staerke));
/* Sprit für die Renndistanz mit etwas Reserve, gemessen auf dem Werkskurs: rund 1,07 kg je Runde, mit voller Leistung etwas mehr. je: Menge auf anderen Strecken */
export const spritFuer = (runden, einfuehrung = false, je = 1.16) => Math.min(100, runden * je + (einfuehrung ? 1 : 0) + 1.2);
