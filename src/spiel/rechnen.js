/* Aerodynamik auf mehrere Arbeiter verteilt: das ganze Kennfeld eines Entwurfs und die Lasten auf seine Teile */
import { kennfeld, STUETZEN } from '../kern/luft.js'; import { ROHLING } from '../kern/daten.js';
export const neuerArbeiter = () => new Worker(new URL('./arbeiter.js', import.meta.url), { type: 'module' });
/* melde: bekommt den Fortschritt in Prozent */
export async function rechneFeld(E, melde = () => {}) {
  const S = [], n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), alle = [], AUFGABEN = STUETZEN + 1; let dran = 0, fertig = 0, last = null;
  try { await new Promise((ja, nein) => { for (let i = 0; i < n; i++) { const a = neuerArbeiter(), los = () => { if (dran < AUFGABEN) { const nr = dran++; a.postMessage(nr ? { art: 'stuetze', nr: nr - 1, E } : { art: 'last', nr, E }); } }; alle.push(a); a.onerror = e => nein(new Error(e.message || 'Arbeiter startet nicht')); a.onmessage = ({ data }) => { if (data.art === 'fehler') return nein(new Error(data.t)); if (data.art === 'last') last = data.last; else S[data.nr] = data.w; melde(Math.round(++fertig / AUFGABEN * 100)); if (fertig === AUFGABEN) ja(); los(); }; los(); } }); } finally { alle.forEach(a => a.terminate()); }
  return { feld: kennfeld(E, ROHLING, S), last };
}

/* ---- Messfahrten ---- mehrere Arbeiter bleiben bereit, jede Messfahrt dauert rund eine Zehntelsekunde. Gleiche Fragen werden nur einmal gerechnet */
const pool = [], warte = [], gemerkt = new Map(); let lfd = 0;
function verteile() { while (warte.length) { let p = pool.find(p => !p.auftrag); if (!p) { if (pool.length >= Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2))) return; p = { a: neuerArbeiter(), auftrag: null }; const fertig = (f, v) => { const x = p.auftrag; p.auftrag = null; if (x) x[f](v); verteile(); }; p.a.onmessage = ({ data }) => data.art === 'fehler' ? fertig('nein', new Error(data.t)) : fertig('ja', data.M); p.a.onerror = e => fertig('nein', new Error(e.message || 'Arbeiter startet nicht')); pool.push(p); } p.auftrag = warte.shift(); p.a.postMessage({ art: 'messfahrt', nr: ++lfd, d: p.auftrag.d, wahl: p.auftrag.wahl }); } }
/* d: Fahrzeugdaten mit Setup, wahl: { mischung, druck, grad, fest }, name: woran man die Frage wiedererkennt */
export function messe(d, wahl, name) { let v = gemerkt.get(name); if (v) return v; v = new Promise((ja, nein) => { warte.push({ d, wahl, ja, nein }); }); gemerkt.set(name, v); v.catch(() => gemerkt.delete(name)); if (gemerkt.size > 400) gemerkt.delete(gemerkt.keys().next().value); verteile(); return v; }
