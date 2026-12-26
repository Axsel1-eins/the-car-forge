/* Arbeiter im Hintergrund: rechnet Aerodynamik, ohne das Bild aufzuhalten. Kommt eine neue Aufgabe, wird die alte nicht zu Ende gerechnet. */
import { ROHLING } from '../kern/daten.js'; import { stuetze } from '../kern/luft.js'; import { lasten } from '../kern/teile.js'; import { messen, werte, druckNetz, faden, RAUCH } from './kanal-rechner.js'; import { messfahrt, rundenzeit } from '../kern/messfahrt.js'; import { streckeVon } from '../kern/strecken.js'; import { ideallinie } from '../kern/fahrer.js';
let neu = 0, r = null, von = 0; const luft = () => new Promise(ja => setTimeout(ja));
async function rauchen(nr, art) { const F = []; for (const [y, z] of RAUCH[art]) { F.push(faden(r.s, ROHLING, y, z)); await luft(); if (nr !== neu) return; } postMessage({ art: 'rauch', nr, faeden: F }); }
const kurse = {}, strecke = id => { if (!kurse[id]) { const S = streckeVon(id); kurse[id] = [ideallinie(S), S]; } return kurse[id]; };
onmessage = async ({ data: a }) => {
  try {
    if (a.art === 'messfahrt') { const M = messfahrt(a.d, a.wahl); M.runde = rundenzeit(M, ...strecke(a.wahl.kurs || 'werk')); postMessage({ art: 'messfahrt', nr: a.nr, M }); return; }
    if (a.art === 'stuetze') { postMessage({ art: 'stuetze', nr: a.nr, w: stuetze(a.E, ROHLING, a.nr) }); return; } if (a.art === 'last') { const r = messen(a.E, ROHLING, { hv: .02, hh: .045 }); postMessage({ art: 'last', nr: a.nr, last: lasten(a.E, ROHLING, r), w: werte(r) }); return; } neu = a.nr; await luft(); if (a.nr !== neu) return;      // beim Ziehen am Regler zählt nur die letzte Stellung
    if (a.art === 'messen') { r = messen(a.E, ROHLING, a.lage); von = a.nr; postMessage({ art: 'werte', nr: a.nr, w: werte(r) }); const n = druckNetz(r); postMessage({ art: 'druck', nr: a.nr, v: n.v, i: n.i }, [n.v.buffer, n.i.buffer]); await luft(); if (a.nr !== neu) return; } if (r) await rauchen(a.nr, a.rauch);
  } catch (f) { postMessage({ art: 'fehler', nr: a.nr, t: String(f.stack || f) }); }
};
