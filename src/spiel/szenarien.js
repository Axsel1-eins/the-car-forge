/* Herausforderungen: feste Aufgaben mit Medaillen. Gefahren wird mit derselben Rennleitung und Physik wie jedes Rennen, hier steht nur, wie es losgeht.
   strecke: ohne Angabe der Werkskurs, start: Startplatz, ziele: Platz für Gold, Silber und Bronze, reifen: [Mischung, Abrieb in mm] vorgegeben, sprit: kg im Tank, saat: legt Wetter und Gegner fest, zeit: Tageszeit */
import * as W from '../kern/wochenende.js'; import { streckeVon } from '../kern/strecken.js'; import { fahrer } from '../kern/feld.js';
export const SZENARIEN = [
  { k: 'jagd', name: 'Aufholjagd', text: 'Du stehst ganz hinten. Fünf Runden Zeit, um nach vorne zu kommen.', runden: 5, n: 10, start: 10, staerke: 20, saat: 3, ziele: [2, 4, 7] },
  { k: 'tank', name: 'Der letzte Tropfen', text: 'Jemand hat zu wenig getankt. Geh früher vom Gas und lass das Auto rollen, sonst bleibst du stehen.', runden: 6, n: 10, start: 2, staerke: 40, saat: 4, sprit: 5.6, ziele: [1, 3, 6] },
  { k: 'alt', name: 'Abgefahren', text: 'Du führst, aber deine Reifen sind fast am Ende. Die anderen haben frische. Halte sie vier Runden lang auf.', runden: 4, n: 10, start: 1, staerke: 42, saat: 6, reifen: [2, 2.9], ziele: [1, 3, 5] },
  { k: 'schauer', name: 'Nach dem Schauer', text: 'Es hat gerade aufgehört zu regnen. Die Linie trocknet ab. Wann holst du dir Slicks?', runden: 8, n: 12, start: 8, staerke: 38, lage: 'wechsel', saat: 1, ziele: [1, 3, 5] },
  { k: 'himmel', name: 'Der Himmel zieht zu', text: 'Noch ist es trocken, aber das Regenradar zeigt Blau. Wer im richtigen Moment wechselt, gewinnt.', runden: 8, n: 12, start: 6, staerke: 45, lage: 'wechsel', saat: 5, ziele: [1, 3, 5] },
  { k: 'regen', name: 'Von Platz 15 aufs Podium', text: 'Regen vom Start bis ins Ziel, vierzehn Autos vor dir und viel Gischt.', runden: 8, n: 16, start: 15, staerke: 25, lage: 'regen', saat: 2, ziele: [3, 6, 9] },
  { k: 'pole', name: 'Eine schnelle Runde', text: 'Qualifying auf nasser Strecke, vier Minuten. Sie trocknet: Je später du fährst, desto schneller geht es.', quali: 240, n: 16, staerke: 50, lage: 'nass', saat: 8, ziele: [1, 3, 8] },
  { k: 'nacht', name: 'Nachtschicht', text: 'Flutlicht, kalter Asphalt und nasse Straße. Bring die Reifen auf Temperatur.', runden: 6, n: 14, start: 10, staerke: 40, lage: 'nass', zeit: 'nacht', saat: 9, ziele: [2, 4, 7] },
  { k: 'flut', name: 'Land unter', text: 'Starkregen. Auf der Geraden kann das Auto aufschwimmen, also Gefühl im rechten Fuß.', runden: 5, n: 16, start: 8, staerke: 55, lage: 'stark', saat: 10, ziele: [1, 3, 6] },
  { k: 'klippe', name: 'Über den Klippen', text: 'Kap Kupfer andersherum. Schnelle Kurven, links das Meer, vor dir sieben Autos.', strecke: 'kap-r', runden: 5, n: 12, start: 8, staerke: 48, saat: 12, ziele: [2, 4, 7] },
  { k: 'sand', name: 'Heißer Sand', text: 'Lange Geraden und heißer Asphalt. Deine weichen Reifen sind schnell weg, also teil sie dir ein.', strecke: 'duene', runden: 6, n: 14, start: 5, staerke: 45, saat: 13, reifen: [3, .6], ziele: [1, 3, 6] },
  { k: 'pass', name: 'Gewitter am Pass', text: 'Regen im Gebirge, und unten im Tal steht das Wasser. Bergab wird jeder Bremsweg länger.', strecke: 'firn', runden: 6, n: 14, start: 9, staerke: 40, lage: 'regen', saat: 14, ziele: [2, 4, 7] },
  { k: 'gasse', name: 'Zwischen den Mauern', text: 'Nachtviertel. Kein Kies, kein Platz für Fehler. Wer die Mauer streift, verliert.', strecke: 'nacht', runden: 4, n: 10, start: 6, staerke: 50, saat: 15, ziele: [3, 4, 6] },
  { k: 'beste', name: 'Gegen die Besten', text: 'Volles Feld, alle fahren am Limit. Hier hilft nur ein gutes Auto und eine saubere Fahrt.', runden: 5, n: 22, start: 11, staerke: 92, saat: 11, ziele: [3, 6, 10] }
];
export const MEDAILLEN = ['', 'Gold', 'Silber', 'Bronze'];
export const medaille = (sz, platz, da = true) => !da ? 0 : platz <= sz.ziele[0] ? 1 : platz <= sz.ziele[1] ? 2 : platz <= sz.ziele[2] ? 3 : 0;
/* Ein Wochenende mit nur dieser einen Sitzung */
export function szenWoche(sz) {
  const w = W.neuesWochenende({ format: 'schnell', n: sz.n, runden: sz.runden, wetter: sz.lage, saat: sz.saat, strecke: sz.strecke, runde: streckeVon(sz.strecke || 'werk').runde }); w.szenario = sz.k;
  if (sz.quali) w.sitzungen = [{ k: 'q', name: 'Qualifying', art: 'quali', dauer: sz.quali, runden: 0, fertig: null }];
  else { const L = Array.from({ length: sz.n }, (_, i) => i).slice(1).sort((a, b) => fahrer(b, 50).art.koennen - fahrer(a, 50).art.koennen); L.splice(sz.start - 1, 0, 0); w.gitter = L; }
  if (sz.reifen) w.saetze = [{ id: 'fest', m: sz.reifen[0], ab: sz.reifen[1], runden: 9 }]; return w;
}
/* Was die Rennleitung anders macht als eingestellt. Fahrhilfen, Boxengasse und Zurückspulen bleiben, wie der Spieler sie mag */
export const szenWahl = (sz, wahl) => ({ ...wahl, staerke: sz.staerke, einfuehrung: false, sc: false, strafen: true, defekte: 0, anpassen: false, zuzweit: false, runden: sz.runden || 0, feld: sz.n });
