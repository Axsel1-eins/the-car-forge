/* Aerodynamik auf mehrere Arbeiter verteilt: das ganze Kennfeld eines Entwurfs und die Lasten auf seine Teile */
import { kennfeld, STUETZEN } from '../kern/luft.js'; import { ROHLING } from '../kern/daten.js';
export const neuerArbeiter = () => new Worker(new URL('./arbeiter.js', import.meta.url), { type: 'module' });
/* melde: bekommt den Fortschritt in Prozent */
export async function rechneFeld(E, melde = () => {}) {
  const S = [], n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), alle = [], AUFGABEN = STUETZEN + 1; let dran = 0, fertig = 0, last = null;
  try { await new Promise((ja, nein) => { for (let i = 0; i < n; i++) { const a = neuerArbeiter(), los = () => { if (dran < AUFGABEN) { const nr = dran++; a.postMessage(nr ? { art: 'stuetze', nr: nr - 1, E } : { art: 'last', nr, E }); } }; alle.push(a); a.onerror = e => nein(new Error(e.message || 'Arbeiter startet nicht')); a.onmessage = ({ data }) => { if (data.art === 'fehler') return nein(new Error(data.t)); if (data.art === 'last') last = data.last; else S[data.nr] = data.w; melde(Math.round(++fertig / AUFGABEN * 100)); if (fertig === AUFGABEN) ja(); los(); }; los(); } }); } finally { alle.forEach(a => a.terminate()); }
  return { feld: kennfeld(E, ROHLING, S), last };
}
