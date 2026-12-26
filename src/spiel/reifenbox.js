/* Alles, was man von den Reifen sieht: die Anzeige beim Fahren, die Seite „Reifen“ und die Liste der Runden. Gerechnet wird in kern/reifen.js. */
import { MISCHUNGEN } from '../kern/daten.js';
const $ = s => document.querySelector(s), { min, max, round, abs } = Math, komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
export const TEXTE = ['Hält am längsten, braucht aber viel Hitze. Für sehr lange Fahrten.', 'Hält lange, haftet dafür weniger.', 'Der Mittelweg: recht schnell und lange gut.', 'Schnell und bald warm. Passt für die meisten Fahrten.', 'Am schnellsten, aber auch am schnellsten abgefahren. Für einzelne schnelle Runden.', 'Für feuchte bis nasse Straße. Auf trockener Straße überhitzt er und ist schnell hin.', 'Für viel Wasser. Er drängt am meisten weg, ist aber langsam, sobald es abtrocknet.'];
export const GRAD = { tag: { luft: 25, boden: 35 }, abend: { luft: 20, boden: 26 }, nacht: { luft: 16, boden: 18 } };      // Luft und Asphalt in °C
const ORTE = ['Vorne links', 'Vorne rechts', 'Hinten links', 'Hinten rechts'], FARBEN = [[-1, [64, 140, 255]], [-.25, [70, 190, 190]], [0, [55, 208, 122]], [.35, [255, 195, 61]], [1, [255, 62, 48]]];
/* Farbe zu warm oder kalt: Blau zu kalt, Grün richtig, Gelb bis Rot zu heiß */
export function ton(l) { let i = 1; while (i < FARBEN.length - 1 && l > FARBEN[i][0]) i++; const [a, p] = FARBEN[i - 1], [b, q] = FARBEN[i], f = min(1, max(0, (l - a) / (b - a))); return `rgb(${p.map((v, k) => round(v + (q[k] - v) * f)).join(' ')})`; }
export const profil = r => max(0, 1 - r.ab / r.W.profil), bar = p => komma(p / 1e5, 2) + ' bar';

export class Reifenbox {
  constructor() { this.T = [70, 70, 70, 70]; this.heiss = [0, 0]; this.ruhe = 0; this.alt = false; const t = $('#reifen'); t.innerHTML = '<p><i></i><span></span></p>' + ORTE.map(o => `<div aria-label="${o}"><i></i><b></b><small></small></div>`).join(''); this.kopf = t.querySelector('p'); this.felder = [...t.querySelectorAll('div')].map(d => [...d.children]); }
  frisch(auto) { this.T = auto.raeder.map(r => r.reifen.To); this.heiss = [0, 0]; this.alt = false; }
  /* Rund achtmal je Sekunde: geglättete Temperatur der Oberfläche und Rest des Profils. Liefert, wenn nötig, einen Rat */
  zeige(auto, dt) {
    const an = !!auto.raeder[0].reifen.m; $('#reifen').hidden = !an; if (!an) return null; const m = auto.raeder[0].reifen.m; if (this.kopf.lastChild.textContent !== m.name) { this.kopf.lastChild.textContent = m.name; this.kopf.firstChild.style.background = m.farbe; }
    auto.raeder.forEach((r, i) => { const y = r.reifen, [f, t, p] = this.felder[i]; this.T[i] += (y.To - this.T[i]) * min(1, dt / 1.2); const T = this.T[i], [a, b] = m.fenster, l = T < a ? -min(1, (a - T) / 40) : T > b ? min(1, (T - b) / 45) : 0, q = profil(y); f.style.background = ton(l); f.style.setProperty('--rest', q); const u = round(T) + '°', v = round(q * 100) + ' %'; if (t.textContent !== u) t.textContent = u; if (p.textContent !== v) p.textContent = v; p.classList.toggle('schlecht', q < .25); });
    this.ruhe -= dt; for (const a of [0, 1]) { const h = max(this.T[a * 2], this.T[a * 2 + 1]) > m.fenster[1] + 28; this.heiss[a] = h ? this.heiss[a] + dt : 0; } if (!this.alt && auto.raeder.some(r => profil(r.reifen) < .15)) { this.alt = true; return 'Die Reifen sind abgefahren. Frische gibt es in der Pause unter „Reifen“'; }
    if (this.ruhe > 0) return null; const a = this.heiss.findIndex(h => h > 2.5); if (a < 0) return null; this.ruhe = 45; this.heiss = [0, 0]; return a ? 'Hinterreifen zu heiß: sanfter Gas geben' : 'Vorderreifen zu heiß: früher bremsen, weniger einschlagen';
  }
  /* Vier Kacheln mit dem Zustand der Reifen am Auto */
  zustand(auto) { const d = document.createElement('div'); d.className = 'vier'; auto.raeder.forEach((r, i) => { const y = r.reifen, k = document.createElement('div'); k.innerHTML = `<i style="background:${ton(y.lage)}"></i><span><b>${ORTE[i]}</b><small>${y.m ? [`außen ${round(y.To)}°`, `innen ${round(y.Tk)}°`, bar(y.p), `Profil ${round(profil(y) * 100)} %`].map(t => `<em>${t}</em>`).join(' ') : 'immer gleich gut'}</small></span>`; d.append(k); }); return d; }
  /* Auswahl der Mischung */
  mischungen(jetzt, nimm) { const d = document.createElement('div'); d.className = 'mischung'; const w = document.createElement('div'), p = document.createElement('p'), text = i => { const m = MISCHUNGEN[i]; p.textContent = `${TEXTE[i]} Am besten bei ${m.fenster[0]} bis ${m.fenster[1]}\u00a0°C.`; }; MISCHUNGEN.forEach((m, i) => { const b = document.createElement('button'); b.innerHTML = `<i style="border-color:${m.farbe}"></i>${m.name}`; b.setAttribute('aria-pressed', i === jetzt); b.onclick = () => { w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); text(i); nimm(i); }; w.append(b); }); text(jetzt); d.append(w, p); return d; }
}
/* Liste der Runden seit dem Losfahren */
export function rundenliste(l, zeit) {
  const t = document.createElement('table'), gut = l.filter(r => r.gilt).reduce((a, r) => min(a, r.zeit), Infinity); t.innerHTML = '<thead><tr><th>Runde</th><th>Zeit</th><th>Reifen</th><th>Profil</th><th>innen</th></tr></thead><tbody>' + l.map(r => `<tr class="${r.gilt ? r.zeit === gut ? 'gut' : '' : 'weg'}"><td>${r.nr}</td><td>${zeit(r.zeit)}${r.gilt ? '' : '<small>zählt nicht</small>'}</td><td>${r.mischung === null ? 'immer gleich' : `<i style="border-color:${MISCHUNGEN[r.mischung].farbe}"></i>${MISCHUNGEN[r.mischung].name}`}</td><td>${r.mischung === null ? '–' : round(r.profil * 100) + ' %'}</td><td>${r.mischung === null ? '–' : round(r.Tk) + '°'}</td></tr>`).reverse().join('') + '</tbody>'; return t;
}
