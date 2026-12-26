/* Fahrhilfen, die man sieht oder spürt: Ideallinie auf der Straße, nächste Kurve, empfohlener Gang und Bremshilfe.
   Sie zeigen etwas an oder ändern die Eingaben. An der Physik ändern sie nichts */
const { floor, min, max, abs, PI, sqrt, round } = Math, klemm = (v, a, b) => v < a ? a : v > b ? b : v, weich = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* Farben von bremsen über rollen bis Gas geben, als lineares Licht. Die zweite Reihe unterscheiden auch Menschen mit Farbschwäche: Orange, Weiß, Blau */
const FARBEN = [[[1, .025, .015], [1, .50, .01], [.03, .62, .12]], [[1, .20, 0], [.80, .80, .74], [.02, .30, 1]]];
export const PUNKTE = 141 * 6, MASSE = 9;      // je Eckpunkt: Ort (3), Farbe mit Deckkraft (4), quer −1 bis 1, Meter längs
const SCHRITT = 3, HALB = .34;
/* Ganze Einstellungen auf einen Klick */
export const HILFSSTUFEN = {
  Einsteiger: { schaltung: 'auto', tc: 2, abs: 1, lenkhilfe: true, fluegel: 'auto', linie: 'ganz', bremshilfe: 1, kurven: true, gangrat: false, kupplung: 'auto', radar: true },
  Fortgeschritten: { schaltung: 'auto', tc: 1, abs: 1, lenkhilfe: true, fluegel: 'auto', linie: 'brems', bremshilfe: 0, kurven: true, gangrat: true, kupplung: 'auto', radar: true },
  Profi: { schaltung: 'hand', tc: 0, abs: 0, lenkhilfe: false, fluegel: 'hand', linie: 'aus', bremshilfe: 0, kurven: false, gangrat: false, kupplung: 'hand', radar: true }
};
export const stufeVon = set => Object.keys(HILFSSTUFEN).find(k => Object.entries(HILFSSTUFEN[k]).every(([n, v]) => set[n] === v)) || null;

export class Fahrhilfen {
  /* S Strecke, L Ideallinie, F Fahrer mit dem Tempo-Plan F.v des eigenen Autos */
  constructor(S, L, F) {
    this.S = S; this.L = L; this.F = F; this.ecken = S.ecken.map(e => ({ ...e, s0: e.s0 * S.ds, s1: e.s1 * S.ds })); this.P = new Float32Array(PUNKTE * MASSE); this.brems = 0; const M = L.M, o = {}; this.y = new Float32Array(M); this.sx = new Float32Array(M); this.sz = new Float32Array(M); this.takt = S.laenge / round(S.laenge / SCHRITT);
    for (let j = 0; j < M; j++) { this.y[j] = S.boden(L.X[j], L.Z[j], o).h + .022; const a = (j + 1) % M, b = (j + M - 1) % M, x = L.X[a] - L.X[b], z = L.Z[a] - L.Z[b], l = Math.hypot(x, z); this.sx[j] = -z / l; this.sz[j] = x / l; }
    this.wert = new Float32Array(PUNKTE / 6 + 1); this.roh = new Float32Array(PUNKTE / 6 + 1);
  }
  fuer(F) { this.F = F; }
  /* Zwischen vier Stützstellen weich gekurvt */
  zwischen(A, q) { const M = this.L.M, i = floor(q), f = q - i, k = n => A[((i + n) % M + M) % M], a = k(-1), b = k(0), c = k(1), d = k(2); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  tempo(s) { const M = this.L.M, q = ((s / this.L.ds % M) + M) % M, i = floor(q), f = q - i, v = this.F.v; return v[i] + (v[(i + 1) % M] - v[i]) * f; }
  /* Band vor dem Auto. Es denkt voraus: So schnell wärst du dort, wenn du jetzt weiter Gas gibst, und dort musst du bremsen. art: 'ganz' oder 'brems' */
  linie(B, s, v, art, blind) {
    const L = this.L, S = this.S, t = this.takt, erst = floor((s + 5) / t), weit = klemm(80 + v * 3.6, 110, 420), n = min(PUNKTE / 6, floor(weit / t)), roh = this.roh, w = this.wert, P = this.P, F = FARBEN[blind ? 1 : 0]; let u = v * v;
    for (let i = 0; i <= n; i++) { const x = (erst + i) * t; let r = 1; if (x > s) { const a = this.tempo(x + t), g = sqrt(u), kann = 11 + .0052 * u, plus = u + 2 * t * max(0, min(11, 880 / max(8, g)) - .0011 * u); if (a * a < plus) { const neu = max(a * a, u - 2 * t * kann * 1.25), brauch = (u - neu) / 2 / t; r = klemm(1 - (brauch + 1.5) / (kann * .62), 0, 1); if (neu > a * a * 1.03) r = 0; u = neu; } else u = plus; } roh[i] = r; }
    for (let i = 0; i <= n; i++) { let a = 0, g = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j < 0 || j > n) continue; const q = 3 - abs(k); a += roh[j] * q; g += q; } w[i] = a / g; }
    let z = 0; const ort = i => { const x = (erst + i) * t, q = x / L.ds, d = x - s, r = w[i], a = r < .5 ? 0 : 1, f = r * 2 - a, c = F[a], e = F[a + 1], deck = weich(4, 13, d) * (1 - weich(weit * .62, weit * .98, d)) * (art === 'brems' ? weich(.86, .5, r) : 1); return [this.zwischen(L.X, q), this.zwischen(this.y, q), this.zwischen(L.Z, q), this.zwischen(this.sx, q) * HALB, this.zwischen(this.sz, q) * HALB, c[0] + (e[0] - c[0]) * f, c[1] + (e[1] - c[1]) * f, c[2] + (e[2] - c[2]) * f, deck, ((x % S.laenge) + S.laenge) % S.laenge]; };
    const setze = (p, k, m) => { P[z++] = p[0] + p[3] * k; P[z++] = p[1]; P[z++] = p[2] + p[4] * k; P[z++] = p[5]; P[z++] = p[6]; P[z++] = p[7]; P[z++] = p[8]; P[z++] = k; P[z++] = m * 3 / t; };
    let a = ort(0), da = false; for (let i = 0; i < n; i++) { const b = ort(i + 1), m = a[9] + t; if (a[8] > .004 || b[8] > .004) { da = true; setze(a, -1, a[9]); setze(a, 1, a[9]); setze(b, 1, m); setze(a, -1, a[9]); setze(b, 1, m); setze(b, -1, m); } a = b; } if (da) B.setzeLinie(P, z / MASSE); else B.linieN = 0;
  }
  /* Nächste Kurve: Name, Richtung, Abstand bis zum Einlenken, Tempo am langsamsten Punkt, Gang dazu */
  kurve(s, v, auto) {
    const l = this.S.laenge; let best = null, nah = 1e9; for (const k of this.ecken) { let d = k.s0 - s; if (d < -l / 2) d += l; const lang = k.s1 - k.s0; if (d > -lang * .55 && d < nah) { nah = d; best = k; } } if (!best) return null; if (nah > max(120, v * 5)) return null;
    let u = 99, wo = best.s0; for (let x = best.s0 - 15; x < best.s1 + 15; x += 5) { const q = this.tempo(x); if (q < u) { u = q; wo = x; } } if (u > 88) return null; return { name: best.name, links: best.grad < 0, grad: abs(best.grad), weg: max(0, nah), kmh: u * 3.6, gang: this.gang(auto, u), eng: best.r < 45 };
  }
  /* Gang, in dem der Motor bei diesem Tempo gut zieht */
  gang(auto, v) { const d = auto.antrieb.d, w = v / auto.raeder[2].R * 30 / PI; for (let g = 0; g < d.gaenge.length; g++) if (w * d.gaenge[g] < d.hoch - 350) return g + 1; return d.gaenge.length; }
  /* Bremshilfe: 1 greift spät und sanft ein, 2 bremst ganz allein. Gibt true zurück, wenn sie gerade bremst */
  bremse(e, s, v, art, dt) {
    if (!art || v < 8) { this.brems = 0; return false; } const p = min(this.tempo(s), this.tempo(s + v * .12)) * (art > 1 ? .985 : 1.05), zu = v - p, soll = zu > 0 ? klemm(zu * (art > 1 ? .32 : .2), 0, art > 1 ? 1 : .6) : 0; this.brems += klemm(soll - this.brems, -dt * 5, dt * 6); if (zu > -1) e.gas = min(e.gas, klemm((art > 1 ? .15 : .4) - zu * .5, 0, 1)); if (this.brems > .02) { e.gas = 0; e.bremse = max(e.bremse, this.brems); return true; } return false;
  }
}
/* Schild für die nächste Kurve */
export function kurvenschild(x, k) {
  x.hidden = !k; if (!k) return; const t = `${k.links}${k.grad > 95 ? 2 : k.grad > 45 ? 1 : 0}|${k.name}|${round(k.weg / 10) * 10}|${round(k.kmh / 5) * 5}|${k.gang}`; if (x.dataset.t === t) return; x.dataset.t = t;
  const [pfad, spitze] = k.grad > 95 ? ['M22 34 V16 A8 8 0 0 0 6 16 V22', 'M1 19 L6 27 L11 19'] : k.grad > 45 ? ['M20 34 V20 Q20 11 11 11 H8', 'M12 5 L5 11 L12 17'] : ['M18 34 V24 L10 12', 'M8 19 L8.5 9 L17 13'];
  x.innerHTML = `<svg viewBox="0 0 28 36" aria-hidden="true"${k.links ? '' : ' style="transform:scaleX(-1)"'}><path d="${pfad}"/><path d="${spitze}"/></svg><span><b></b><small></small></span><i></i>`; x.querySelector('b').textContent = k.name; x.querySelector('small').textContent = k.weg > 5 ? `in ${round(k.weg / 10) * 10} m, ${k.gang}. Gang` : `${k.gang}. Gang`; x.querySelector('i').innerHTML = `${round(k.kmh / 5) * 5}<small>km/h</small>`;
}
