/* Seite „Strecke“: Karten aller Kurse mit Umriss, Länge und eigener Bestzeit, vorwärts oder rückwärts */
import { STRECKEN, REIHE, streckeVon } from '../kern/strecken.js'; import { el, text, satz, wahl, knopf } from './bausteine.js';
const { min, max, round } = Math;
/* Umriss als kleines Bild. Oben ist, was auf der Karte oben liegt, der Strich zeigt die Startlinie, der Pfeil die Richtung */
export function umriss(S, b = 150, h = 96) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < S.N; i += 4) { x0 = min(x0, S.x[i]); x1 = max(x1, S.x[i]); z0 = min(z0, S.z[i]); z1 = max(z1, S.z[i]); } const k = min((b - 16) / (x1 - x0), (h - 16) / (z1 - z0)), X = i => ((b - (x1 - x0) * k) / 2 + (S.x[i] - x0) * k).toFixed(1), Z = i => ((h - (z1 - z0) * k) / 2 + (S.z[i] - z0) * k).toFixed(1); let d = ''; for (let i = 0; i < S.N; i += 8) d += (i ? 'L' : 'M') + X(i) + ' ' + Z(i);
  const tx = S.tx[0], tz = S.tz[0], x = +X(0), z = +Z(0), p = (a, q) => `${(x + tx * a - tz * q).toFixed(1)} ${(z + tz * a + tx * q).toFixed(1)}`; return `<svg viewBox="0 0 ${b} ${h}" aria-hidden="true"><path d="${d}Z" fill="none" stroke="#0a0c0f" stroke-width="6.5" stroke-linejoin="round"/><path d="${d}Z" fill="none" stroke="#eceae4" stroke-width="3.2" stroke-linejoin="round"/><path d="M${p(0, -6)}L${p(0, 6)}" stroke="#ff7a2f" stroke-width="3"/><path d="M${p(16, 0)}L${p(7, -4.5)}L${p(7, 4.5)}Z" fill="#ff7a2f"/></svg>`;
}
export class Streckenseite {
  constructor(H) { this.H = H; this.rueck = false; }
  auf() { this.rueck = /-r$/.test(this.H.S.kennung); this.bauen(); }
  bauen() {
    const H = this.H, F = el('div', 'strecken'); for (const k of REIHE) { const id = k + (this.rueck ? '-r' : ''), S = streckeVon(id), p = STRECKEN[k], b = H.bestzeit(id), z = knopf('', () => H.kurs(id, true)); z.innerHTML = umriss(S); z.append(text('b', '', p.name), text('small', '', `${(S.laenge / 1000).toFixed(2).replace('.', ',')} km, ${S.ecken.length} Kurven. ${p.ort}`), text('small', '', p.text), text('em', '', b ? `Deine Bestzeit: ${H.zeit(b)}` : 'Noch keine Zeit')); z.setAttribute('aria-pressed', H.S.kennung === id); F.append(z); }
    document.querySelector('#cStrecke').replaceChildren(wahl('Richtung', [[false, 'Vorwärts'], [true, 'Rückwärts']], this.rueck, v => { this.rueck = v; this.bauen(); }, 'Rückwärts ist fast eine neue Strecke, mit eigenen Bestzeiten'), F);
  }
}
