/* Setup: alles, was sich am fertigen Auto einstellen lässt, ohne neue Teile zu bauen. Jeder Wert ist eine echte Größe, daraus entstehen neue Fahrzeugdaten.
   Die Flügelwinkel ändern die Luft, sie liegen darum beim Entwurf (form.js, mitWinkel), Sturz und Spur bei den Querlenkern. */
import { klemm } from './mathe.js'; import { ROHLING } from './daten.js';
const F = ROHLING.feder, rund = (v, n = 1) => Math.round(v * n) / n;
/* k: Name, von/bis/st: Grenzen und Schritt, e: Einheit, mehr und weniger: was es beim Fahren bewirkt */
export const REGLER = [
  { k: 'hoeheV', g: 'fahrwerk', name: 'Bodenabstand vorne', von: 28, bis: 50, st: 1, e: 'mm', ab: ROHLING.boden.vorn * 1000, mehr: 'Setzt seltener auf, weniger Abtrieb vorne', weniger: 'Mehr Abtrieb vorne, setzt eher auf' },
  { k: 'hoeheH', g: 'fahrwerk', name: 'Bodenabstand hinten', von: 45, bis: 70, st: 1, e: 'mm', ab: ROHLING.boden.hinten * 1000, mehr: 'Diffusor zieht stärker, mehr Abtrieb', weniger: 'Schwerpunkt tiefer, weniger Abtrieb' },
  { k: 'federV', g: 'fahrwerk', name: 'Federn vorne', von: 80, bis: 280, st: 5, e: 'N/mm', ab: F.kV / 1000, mehr: 'Reagiert schneller, vorne weniger Halt auf Wellen', weniger: 'Mehr Halt vorne, bewegt sich mehr' },
  { k: 'federH', g: 'fahrwerk', name: 'Federn hinten', von: 70, bis: 260, st: 5, e: 'N/mm', ab: F.kH / 1000, mehr: 'Heck dreht williger mit', weniger: 'Mehr Halt beim Beschleunigen' },
  { k: 'hubV', g: 'fahrwerk', name: 'Dritte Feder vorne', von: 0, bis: 450, st: 10, e: 'N/mm', ab: F.hubV / 1000, mehr: 'Hält die Nase bei Tempo oben', weniger: 'Schluckt Bodenwellen besser' },
  { k: 'hubH', g: 'fahrwerk', name: 'Dritte Feder hinten', von: 0, bis: 400, st: 10, e: 'N/mm', ab: F.hubH / 1000, mehr: 'Hält das Heck bei Tempo oben', weniger: 'Schluckt Bodenwellen besser' },
  { k: 'stabV', g: 'fahrwerk', name: 'Stabilisator vorne', von: 0, bis: 200, st: 5, e: 'N/mm', ab: F.stabV / 1000, mehr: 'Schiebt eher über die Vorderräder', weniger: 'Lenkt besser ein, Heck wird leichter' },
  { k: 'stabH', g: 'fahrwerk', name: 'Stabilisator hinten', von: 0, bis: 200, st: 5, e: 'N/mm', ab: F.stabH / 1000, mehr: 'Lenkt besser ein, Heck wird leichter', weniger: 'Heck liegt ruhiger' },
  { k: 'daempfV', g: 'fahrwerk', name: 'Dämpfer vorne', von: 40, bis: 200, st: 5, e: '%', ab: 100, mehr: 'Nase wippt weniger, härter auf Randsteinen', weniger: 'Rad folgt Wellen besser, Nase wippt nach' },
  { k: 'daempfH', g: 'fahrwerk', name: 'Dämpfer hinten', von: 40, bis: 200, st: 5, e: '%', ab: 100, mehr: 'Heck ruhiger, härter auf Randsteinen', weniger: 'Rad folgt Wellen besser, Heck wippt nach' },
  { k: 'bremse', g: 'antrieb', name: 'Bremskraft vorne', von: 48, bis: 68, st: .5, e: '%', ab: ROHLING.bremse.vorn * 100, mehr: 'Stabil, Vorderräder blockieren früher', weniger: 'Dreht beim Anbremsen ein, Heck kann ausbrechen' },
  { k: 'diffVor', g: 'antrieb', name: 'Differential: Vorspannung', von: 0, bis: 200, st: 5, e: 'Nm', ab: ROHLING.diff.vor, mehr: 'Heck ruhiger, lenkt träger ein', weniger: 'Lenkt williger ein' },
  { k: 'diffZug', g: 'antrieb', name: 'Differential: Sperre unter Gas', von: 0, bis: 80, st: 5, e: '%', ab: ROHLING.diff.zug * 100, mehr: 'Beide Räder schieben, Heck bricht plötzlicher aus', weniger: 'Kurveninneres Rad dreht eher durch' },
  { k: 'diffSchub', g: 'antrieb', name: 'Differential: Sperre beim Bremsen', von: 0, bis: 90, st: 5, e: '%', ab: ROHLING.diff.schub * 100, mehr: 'Heck ruhig beim Anbremsen', weniger: 'Lenkt beim Bremsen besser ein' },
  { k: 'sprit', g: 'antrieb', name: 'Sprit an Bord', von: 5, bis: 100, st: 1, e: 'kg', ab: ROHLING.antrieb.tank, mehr: 'Reicht länger, das Auto ist schwerer', weniger: 'Leichter und schneller, reicht nicht so weit' }
];
const NACH = Object.fromEntries(REGLER.map(r => [r.k, r]));
export const regler = k => NACH[k];
export const grundSetup = () => Object.fromEntries(REGLER.map(r => [r.k, rund(r.ab, 10)]));
/* Fremde oder alte Daten: nur bekannte Werte, jeder in seinen Grenzen */
export const klemmeSetup = s => Object.fromEntries(REGLER.map(r => { const v = s && typeof s === 'object' && Object.hasOwn(s, r.k) ? s[r.k] : r.ab; return [r.k, typeof v === 'number' && Number.isFinite(v) ? rund(klemm(v, r.von, r.bis), 10) : rund(r.ab, 10)]; }));
export const istGrund = s => REGLER.every(r => Math.abs(s[r.k] - rund(r.ab, 10)) < 1e-9);
/* Fertige Einstellungen zum Ausprobieren */
export const SETUPS = [
  ['Grundsetup', 'Ausgewogen, für den Anfang', {}],
  ['Ruhiges Heck', 'Verzeiht viel Gas aus der Kurve', { stabV: 80, stabH: 50, federH: 115, diffVor: 90, diffSchub: 50, bremse: 57 }],
  ['Lenkt scharf ein', 'Dreht willig in die Kurve, das Heck will aufgepasst werden', { stabV: 45, stabH: 85, diffVor: 40, diffSchub: 25, bremse: 54 }],
  ['Schlechte Straße', 'Weich und etwas höher, schluckt Wellen und Randsteine', { federV: 115, federH: 100, hubV: 150, hubH: 120, stabV: 50, stabH: 55, daempfV: 85, daempfH: 85, hoeheV: 41, hoeheH: 63 }],
  ['Eine schnelle Runde', 'Tief, steif und fast ohne Sprit', { federV: 175, federH: 150, hubV: 280, hubH: 220, hoeheV: 33, hoeheH: 56, sprit: 8 }]
];
/* Neue Fahrzeugdaten mit diesem Setup. hs0 bleibt die Höhe ohne Setup, damit das Bild weiß, wie weit das Auto angehoben ist */
export function einstellen(d, setup) {
  const s = klemmeSetup(setup); if (istGrund(s)) return { ...d, hs0: d.hs }; const vorn = s.hoeheV / 1000, hinten = s.hoeheH / 1000, a = d.lf - .35, b = -d.lr + .35, mitte = (v, h) => h + (v - h) * (0 - b) / (a - b), B = d.feder;
  return { ...d, hs0: d.hs, hs: rund(d.hs + mitte(vorn, hinten) - mitte(d.boden.vorn, d.boden.hinten), 1e6), boden: { ...d.boden, vorn, hinten }, bremse: { ...d.bremse, vorn: s.bremse / 100 }, diff: { vor: s.diffVor, zug: s.diffZug / 100, schub: s.diffSchub / 100 }, antrieb: { ...d.antrieb, tank: s.sprit },
    feder: { ...B, kV: s.federV * 1000, kH: s.federH * 1000, hubV: s.hubV * 1000, hubH: s.hubH * 1000, stabV: s.stabV * 1000, stabH: s.stabH * 1000, zugV: B.zugV * s.daempfV / 100, druckV: B.druckV * s.daempfV / 100, zugH: B.zugH * s.daempfH / 100, druckH: B.druckH * s.daempfH / 100 } };
}
