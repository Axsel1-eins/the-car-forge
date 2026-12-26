/* Wetter zum Ansehen: bringt Wasserfeld, Wolken, Regen und Gischt zum Zeichner und zeigt Lage und Regenradar an.
   Gerechnet wird in kern/wetter.js und kern/gummi.js, hier wird nichts verändert. */
import { SPALTEN } from '../kern/gummi.js'; import { regenwort, linienwort } from '../kern/wetter.js';
const $ = s => document.querySelector(s), { min, max, sqrt, round } = Math, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
export const QUELLEN = 20, TIEFST = 1.6;      // Stellen, an denen Gischt entsteht; Wassertiefe in mm, die im Bild als „ganz voll“ gilt
const ZEICHEN = { sonne: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', wolke: '<path d="M7 18a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.6 1.2A3.5 3.5 0 0 1 17.5 18z"/>', regen: '<path d="M7 14a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.6 1.2A3.5 3.5 0 0 1 17.5 14zM8 17l-1 4M12.5 17l-1 4M17 17l-1 4"/>' };
export class Wetterbild {
  /* H.himmel(): { G (Gummi), W (Wetter), regen, wolken, t } oder null bei trockenem Wetter. H.autos(): alle sichtbaren Autos */
  constructor(H) { this.H = H; this.feld = null; this.takt = 9; this.nass = 0; this.regen = 0; this.wolken = 0; this.q = new Float32Array(QUELLEN * 4); this.v = new Float32Array(QUELLEN * 4); this.leer = true; this.text = ''; this.anzeigeT = 9; }
  frisch() { this.takt = 9; this.hart = true; this.anzeigeT = 9; }
  bild(dt, auge, B) {
    const h = this.H.himmel(); if (!B.wetter) return; if (!h) { if (!this.leer) { this.leer = true; this.nass = this.regen = this.wolken = 0; this.feld?.fill(0); this.q.fill(0); B.wetter({ wolken: 0, regen: 0, nass: 0, feld: this.feld, quellen: this.q, tempo: this.v }); } return; }
    const G = h.G, M = G.M; let neu = null; this.takt += dt; if (!this.feld || this.feld.length !== M * SPALTEN) { this.feld = new Uint8Array(M * SPALTEN); this.takt = 9; } if (this.takt > .25) { this.takt = 0; neu = this.feld; let s = 0; if (G.nass) for (let i = 0; i < neu.length; i++) { const w = G.wasser[i]; neu[i] = w > .0015 ? 255 * sqrt(min(1, w / TIEFST)) : 0; if (i % 7 === 0) s += min(1, w / .08); } else neu.fill(0); this.nassZiel = s / (neu.length / 7); }
    const f = this.hart ? 1 : 1 - Math.exp(-dt / 2.5); this.hart = false; this.leer = false; this.nass += (this.nassZiel - this.nass) * f; this.regen += (klemm(sqrt(h.regen / 22), 0, 1) - this.regen) * f; this.wolken += (h.wolken - this.wolken) * f;
    const L = this.H.autos().map(a => [(a.k.p[0] - auge[0]) ** 2 + (a.k.p[2] - auge[2]) ** 2, a]).sort((a, b) => a[0] - b[0]).slice(0, QUELLEN / 2); this.q.fill(0); L.forEach(([d, a], i) => { const R = a.k.R, p = a.k.p, D = a.d; for (const s of [0, 1]) { const r = a.raeder[2 + s], w = r.boden?.belag?.id < 2 && r.auf ? min(1, (r.wasser || 0) / .22) : 0, x = -D.lr - .2, y = -D.hs + .1, z = s ? .78 : -.78, o = (i * 2 + s) * 4; this.q[o] = p[0] + R[0] * x + R[1] * y + R[2] * z; this.q[o + 1] = p[1] + R[3] * x + R[4] * y + R[5] * z; this.q[o + 2] = p[2] + R[6] * x + R[7] * y + R[8] * z; this.q[o + 3] = d < 9e4 ? klemm((a.vor - 6) / 55, 0, 1) * w : 0; this.v.set([a.k.v[0], a.k.v[1], a.k.v[2], 0], o); } });
    B.wetter({ wolken: this.wolken, regen: this.regen, nass: this.nass, feld: neu, quellen: this.q, tempo: this.v });
  }
  /* Kleines Feld beim Fahren: Lage, Linie und das Regenradar für die nächsten Abschnitte */
  anzeige(dt, zeigen) {
    const z = $('#wetter'), h = zeigen ? this.H.himmel() : null; if (!h) { if (!z.hidden) { z.hidden = true; this.text = ''; } return; } this.anzeigeT += dt; if (this.anzeigeT < .5 && !z.hidden) return; this.anzeigeT = 0; const t = this.html(h, 4); if (t !== this.text) { z.innerHTML = this.text = t; } z.hidden = false;
  }
  html(h, n) { const r = h.regen, k = r > .08 ? 'regen' : h.wolken > .4 ? 'wolke' : 'sonne'; return `<svg viewBox="0 0 24 24" aria-hidden="true">${ZEICHEN[k]}</svg><p><b>${regenwort(r)}</b><small>${linienwort(h.G.mittel)}</small></p>${radar(h.W, h.t, n)}`; }
}
/* Regenradar als Balken: Höhe ist das Risiko, darunter steht, in wie vielen Minuten */
export function radar(W, t, n = 4) { const V = W.vorschau(t, n); return `<div class="radar" role="img" aria-label="Regenradar: ${V.map(([d, p]) => `in ${minuten(d)} Minuten ${round(p * 10) * 10} Prozent`).join(', ')}">${V.map(([d, p]) => `<span><i style="transform:scaleY(${(max(.04, round(p * 20) / 20)).toFixed(2)})"></i><em>${minuten(d)}′</em></span>`).join('')}</div>`; }
const minuten = d => d < 570 ? (round(d / 30) / 2).toString().replace('.', ',') : round(d / 60).toString();
