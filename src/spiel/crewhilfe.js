/* Verbindung zwischen den Seiten „Setup“ und „Renningenieur“ und dem Spiel: aus Einstellungen wird ein fahrbares Auto */
import { MISCHUNGEN, ROHLING } from '../kern/daten.js'; import { mitWinkel } from '../kern/form.js'; import { wagenDaten } from '../kern/teile.js'; import { klemme, frisch } from '../kern/entwurf.js'; import { einstellen, klemmeSetup } from '../kern/setup.js'; import { ausKasten } from '../kern/regeln.js'; import { rechneFeld } from './rechnen.js';
const GRAD = Math.PI / 180, klemm = (v, a, b) => v < a ? a : v > b ? b : v, zahlOder = (v, a, b, sonst) => typeof v === 'number' && Number.isFinite(v) ? klemm(v, a, b) : sonst, FREI = [[-6, 6], [-10, 8]];
export const luftform = E => JSON.stringify([E.vorn.blaetter, E.vorn.platte, E.heck.blaetter, E.heck.platte, { ...E.boden, bau: 0 }]);
const NORMAL = luftform(frisch()), felder = new Map();
/* Entwurf mit Flügelwinkeln in Grad */
export const gestellt = (E, w) => mitWinkel(w[0] * GRAD, w[1] * GRAD, E);
/* Wie steil dürfen die Klappen stehen, ohne aus dem Maßkasten zu ragen? */
export function winkelgrenzen(E, regeln) { if (!regeln) return FREI; return ['vorn', 'heck'].map((teil, i) => { const [a, b] = FREI[i], drin = v => ausKasten(gestellt(E, i ? [0, v] : [v, 0]), ROHLING, teil).every(m => Math.max(m.vor, m.hinter, m.ueber, m.unter, m.breit) <= .0005); if (!drin(Math.min(0, b))) return [a, 0]; let v = 0; while (v + .5 <= b && drin(v + .5)) v += .5; return [a, v]; }); }
/* Kennfeld der Luft für diese Winkel: bekannt, gemerkt oder neu gerechnet. jetzt: { winkel, feld, last } des eingebauten Autos */
export function feldFuer(E, winkel, jetzt, melde) {
  const form = luftform(E); if (!winkel.some(v => v) && form === NORMAL) return Promise.resolve({ feld: null, last: null }); if (jetzt.feld && jetzt.winkel.every((v, i) => v === winkel[i])) return Promise.resolve({ feld: jetzt.feld, last: jetzt.last }); const k = winkel.join() + form; let f = felder.get(k); if (!f) { f = reihe = reihe.catch(() => {}).then(() => rechneFeld(gestellt(E, winkel), melde)); felder.set(k, f); f.catch(() => felder.delete(k)); if (felder.size > 12) felder.delete(felder.keys().next().value); } return f;
}
let reihe = Promise.resolve();      // höchstens ein Kennfeld gleichzeitig, sonst stehen sich die Fäden im Weg
/* Sturz und Spur gehören zum Entwurf der Aufhängung */
export const mitRaedern = (E, n) => { const N = structuredClone(E); [N.lenkerV.sturz, N.lenkerH.sturz] = n.sturz; [N.lenkerV.spur, N.lenkerH.spur] = n.spur; return klemme(N); };
export const wagenMit = (E, n, f) => einstellen(wagenDaten(gestellt(mitRaedern(E, n), n.winkel), ROHLING, f?.feld || ROHLING.luftfeld, f?.last || ROHLING.last).d, n.setup);
/* Gespeichertes Setup in x übernehmen, jeder Wert geprüft */
export function leseStand(x, w, G) { if (!w || typeof w !== 'object') return; x.setup = klemmeSetup(w.setup); for (const [k, a, b] of [['winkel'], ['sturz', -5, 0], ['spur', -.6, .6]]) x[k] = x[k].map((v, i) => zahlOder(w[k]?.[i], ...(k === 'winkel' ? G[i] : [a, b]), v)); x.druckV = zahlOder(w.druckV, 1.72, 2.12, x.druckV); x.druckH = zahlOder(w.druckH, 1.65, 2.05, x.druckH); if (Number.isInteger(w.mischung) && MISCHUNGEN[w.mischung]) x.mischung = w.mischung; }
