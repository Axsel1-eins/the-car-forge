/* Schnellmenü beim Fahren: Bremsbalance, Differential, Energie und der nächste Boxenstopp, ohne anzuhalten. Auch echte Fahrer stellen das am Lenkrad um.
   Bedient mit vier Tasten, dem Steuerkreuz oder dem Finger. Verschwindet nach ein paar Sekunden von selbst */
import { MISCHUNGEN } from '../kern/daten.js'; import { FRAGEN } from './funker.js';
const $ = s => document.querySelector(s), klemm = (v, a, b) => v < a ? a : v > b ? b : v, komma = v => v.toFixed(1).replace('.', ',');
export const ENERGIE = ['Sparen', 'Normal', 'Angriff'];
export class Schnellmenue {
  constructor(H) { this.H = H; this.i = 0; this.bis = 0; this.ers = 1; const z = $('#schnellmenue'); z.addEventListener('click', e => { const b = e.target.closest('button'), r = e.target.closest('[data-i]'); if (r) this.i = +r.dataset.i; if (b) this.stelle(+b.dataset.d); this.zeige(); }); }
  frisch() { this.ers = 1; this.i = 0; this.zu(); }
  get offen() { return performance.now() < this.bis; }
  zu() { this.bis = 0; $('#schnellmenue').hidden = true; }
  auf() { if (this.offen) { this.zu(); return; } this.zeige(); }
  zeilen() {
    const H = this.H, a = H.auto(), rb = H.rb, R = rb.R, w = rb.w, l = []; if (R && !w.aus) { const s = w.wunsch; l.push(['Boxenstopp', R.art !== 'rennen' ? (s ? 'Zurück in die Garage' : 'Nein') : s && s.mischung !== undefined ? MISCHUNGEN[s.mischung].name : 'Nein', d => { if (R.art !== 'rennen') { rb.box(); return; } const L = R.wetter ? [null, 3, 2, 1, 5, 6] : [null, 3, 2, 1], j = (L.indexOf(s?.mischung ?? null) + d + L.length) % L.length; if (L[j] === null) { if (s) rb.box(); } else rb.box(L[j]); }]); }
    l.push(['Energie', ENERGIE[this.ers], d => { this.ers = klemm(this.ers + d, 0, 2); }], ['Bremskraft vorne', komma(a.d.bremse.vorn * 100) + ' %', d => { a.d.bremse.vorn = klemm(Math.round(a.d.bremse.vorn * 200 + d) / 200, .48, .68); }]); if (a.d.diff) l.push(['Differential, Gas', Math.round(a.d.diff.zug * 100) + ' %', d => { a.d.diff.zug = klemm(Math.round(a.d.diff.zug * 20 + d) / 20, 0, .8); }], ['Differential, Bremse', Math.round(a.d.diff.schub * 100) + ' %', d => { a.d.diff.schub = klemm(Math.round(a.d.diff.schub * 20 + d) / 20, 0, .9); }]); if (H.set.funk > 0 && !H.zwei.an) { const F = FRAGEN.filter(f => f[0] !== 'lage' || R); this.frage = klemm(this.frage || 0, 0, F.length - 1); l.push(['Box fragen', F[this.frage][1], d => { if (d < 0) this.frage = (this.frage + 1) % F.length; else H.frag(F[this.frage][0]); }, ['↻', '?'], ['nächste Frage', 'fragen']]); } return l;
  }
  stelle(d) { this.zeilen()[this.i]?.[2](d); }
  taste(t) { const war = this.offen, n = this.zeilen().length; if (war || t === 'mLinks' || t === 'mRechts') { if (t === 'mAuf') this.i = (this.i + n - 1) % n; if (t === 'mAb') this.i = (this.i + 1) % n; if (war && t === 'mLinks') this.stelle(-1); if (war && t === 'mRechts') this.stelle(1); } this.zeige(); }
  zeige() { this.bis = performance.now() + 5000; const z = $('#schnellmenue'), L = this.zeilen(); this.i = Math.min(this.i, L.length - 1); z.hidden = false; z.innerHTML = L.map(([n, v, , z = ['‹', '›'], s = ['weniger', 'mehr']], i) => `<div data-i="${i}" class="${i === this.i ? 'an' : ''}"><span>${n}</span><button data-d="-1" aria-label="${n}: ${s[0]}">${z[0]}</button><b>${v}</b><button data-d="1" aria-label="${n}: ${s[1]}">${z[1]}</button></div>`).join(''); }
  bild() { if (this.bis && !this.offen) this.zu(); }
}
