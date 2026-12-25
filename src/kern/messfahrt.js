/* Messfahrt: Das Auto fährt auf einer leeren Fläche genau festgelegte Versuche, wie auf einem Prüfgelände. Dieselbe Physik wie im Spiel, nur ohne Bild.
   Kreisfahrt: Lenkung langsam steigern, bis es nicht mehr weitergeht. Daraus: größte Querbeschleunigung und Balance.
   Aus den Messwerten schätzt rundenzeit() die Zeit einer Runde, so wie es Rennteams mit g-g-v-Tabellen machen: in jeder Kurve so schnell, wie die gemessene Haftung erlaubt. */
import { klemm, sin, cos, PI, hyp } from './mathe.js'; import { Auto, eingabe, DT, G } from './auto.js'; import { Ebene } from './strecke.js';
export const TEMPI = [80, 140, 210, 280];      // km/h der Kreisfahrten
/* Bodenwellen: zwei Sinuswellen quer über die Fahrbahn, wenige Millimeter hoch */
class Wellen extends Ebene { boden(x, z, o) { super.boden(x, z, o); const a = 2 * PI / 4.2, b = 2 * PI / 11, s = .0035 * a * cos(a * x) + .005 * b * cos(b * x), l = 1 / hyp(1, s); o.h = .0035 * sin(a * x) + .005 * sin(b * x); o.nx = -s * l; o.ny = l; return o; } }
/* Schräglauf eines Rades im Verhältnis zu dem, bei dem es am besten haftet: 1 heißt Grenze erreicht */
export const schraeg = r => Math.abs(r.reifen.w) / r.reifen.d.ly / r.reifen.d.alpha;
/* wahl: { mischung, druck: [vorne, hinten] in Pa, grad }. Die Reifen sind schon warm */
export function neuesAuto(d, wahl = {}, flaeche = new Ebene()) { const a = new Auto(d, flaeche, { tc: 1, abs: 1, schaden: false }); a.eile = 0; if (wahl.grad) a.grad = wahl.grad; if (d.waermeV && !wahl.fest) a.reifenNeu(wahl.mischung ?? 2, wahl.druck, wahl.warm ?? 95); return a; }
/* Größte Querbeschleunigung und Balance bei gleichem Tempo. balance über 0: die Vorderräder sind zuerst am Ende (Untersteuern), unter 0: die hinteren */
export function kreis(d, kmh, wahl) {
  const a = neuesAuto(d, wahl).stelle(0, 0, kmh / 3.6, 0), e = eingabe(), m = a.antrieb; m.gang = 1; while (m.gang < 8 && a.raeder[2].w * d.antrieb.gaenge[m.gang - 1] * 9.5493 > 11500) m.gang++; m.we = a.raeder[2].w * d.antrieb.gaenge[m.gang - 1]; const v = kmh / 3.6, L = d.lf + d.lr, ende = klemm(4.5 * G * L / (v * v) + .12, .12, d.lenkung.max) / d.lenkung.max, P = []; let g = 0, b = 0, max = 0;
  for (let i = 0; i < 2400; i++) { const t = i * DT; e.lenk = Math.min(1, ende * t / 4); e.gas = klemm((kmh - a.kmh) * .25 + .3, 0, 1); a.schritt(e); const R = a.raeder, w = (r, q) => (schraeg(r) * r.Fz + schraeg(q) * q.Fz) / Math.max(1, r.Fz + q.Fz); g += (a.g[1] - g) * .02; b += (w(R[0], R[1]) - w(R[2], R[3]) - b) * .02; if (i > 300) { P.push([Math.abs(g), b]); max = Math.max(max, Math.abs(g)); if (Math.abs(g) < max * .8 || Math.abs(b) > 3) break; } }
  const spitze = P.findIndex(p => p[0] >= max), nah = P.slice(0, spitze + 1).filter(p => p[0] > max * .9); return { g: max, balance: nah.reduce((s, p) => s + p[1], 0) / nah.length };
}
/* Vollbremsung aus 300 km/h: Weg bis 100 km/h, Verzögerung je Tempo, welche Achse zuerst an die Grenze kommt */
export function bremsen(d, wahl) {
  const a = neuesAuto(d, wahl).stelle(0, 0, 305 / 3.6, 8), e = eingabe(), K = []; for (let i = 0; i < 60; i++) a.schritt(e); while (a.kmh > 300) a.schritt(e); e.bremse = 1; const x = a.k.p[0]; let v = 0, h = 0, n = 0, alt = 320; while (a.kmh > 100 && n < 3000) { a.schritt(e); n++; const R = a.raeder; if (n > 100) { v += Math.min(a.regel[0], a.regel[1]); h += Math.min(a.regel[2], a.regel[3]); } if (a.kmh < alt - 20) { alt = a.kmh; K.push([a.vor, -a.g[0]]); } } return { weg: a.k.p[0] - x, kurve: K, vorn: v / Math.max(1, n - 100), hinten: h / Math.max(1, n - 100) };
}
/* Vollgas geradeaus, Flügel flach oder in Kurvenstellung */
export function beschleunigen(d, wahl, flach = 1, sekunden = 11) { const a = neuesAuto(d, wahl).stelle(0, 0, 80 / 3.6, 2), e = { ...eingabe(), gas: 1, flach }, K = []; let n = 0, t100 = 0, t250 = 0, tief = 1, gv = 0; while (n++ < sekunden / DT) { a.schritt(e); gv += (a.g[0] - gv) * .02; if (!t100 && a.kmh > 100) t100 = a.zeit; if (!t250 && a.kmh > 250) t250 = a.zeit; if (n % 100 === 0) K.push([a.vor, gv]); tief = Math.min(tief, a.hoehe[0], a.hoehe[1]); } return { spitze: a.kmh, zeit: (t250 || a.zeit) - t100, kurve: K, tief }; }
/* Über Bodenwellen mit 200 km/h: wie stark die Radlast schwankt (0 = gar nicht). Wenig heißt viel Haftung */
export function wellen(d, wahl) { const a = neuesAuto(d, wahl, new Wellen()).stelle(0, 0, 200 / 3.6, 7), e = eingabe(); let n = 0; const s = [0, 0], q = [0, 0]; for (let i = 0; i < 1000; i++) { e.gas = klemm((200 - a.kmh) * .2 + .4, 0, 1); a.schritt(e); if (i > 300) { n++; for (const k of [0, 1]) { const F = a.raeder[k * 2].Fz + a.raeder[k * 2 + 1].Fz; s[k] += F; q[k] += F * F; } } } return s.map((v, k) => Math.sqrt(Math.max(0, q[k] / n - v * v / n / n)) / (v / n)); }
/* Alle Versuche zusammen, rund 30 gefahrene Sekunden */
export function messfahrt(d, wahl) { const K = TEMPI.map(v => kreis(d, v, wahl)), B = bremsen(d, wahl), F = beschleunigen(d, wahl, 1), V = beschleunigen(d, wahl, 0, 7); return { quer: K.map(k => k.g), balance: K.map(k => k.balance), bremsweg: B.weg, bremst: B.kurve, abs: [B.vorn, B.hinten], spitze: F.spitze, zieht: F.zeit, flach: F.kurve, voll: V.kurve, tief: V.tief, wellen: wellen(d, wahl) }; }

const lies = (K, x) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; return p + (q - p) * (x - a) / (b - a); } const n = K.length, [a, p] = K[n - 2], [b, q] = K[n - 1]; return q + (q - p) * (x - b) / (b - a); };
/* Geschätzte Rundenzeit auf der Linie L aus fahrer.js: M aus messfahrt(). Erst Kurventempo, dann rückwärts bremsen, dann vorwärts beschleunigen; längs und quer teilen sich die Haftung */
export function rundenzeit(M, L, S) {
  const Q = TEMPI.map((v, i) => [v / 3.6, M.quer[i] * G * .97]), B = M.bremst.map(([v, g]) => [v, g * G]).sort((a, b) => a[0] - b[0]), A = K => K.map(([v, g]) => [v, g * G]), F = A(M.flach), V = A(M.voll), n = L.M, v = new Float64Array(n), quer = x => Math.max(8, lies(Q, x));
  for (let j = 0; j < n; j++) { let lo = 5, hi = 100; const k = Math.abs(L.k[j]); for (let r = 0; r < 30; r++) { const u = (lo + hi) / 2; if (u * u * k > quer(u)) hi = u; else lo = u; } v[j] = lo; } const rest = (u, k) => Math.sqrt(Math.max(.02, 1 - klemm(u * u * k / quer(u), 0, 1) * klemm(u * u * k / quer(u), 0, 1)));
  for (let r = 0; r < 2; r++) for (let j = n - 1; j >= 0; j--) { const u = v[(j + 1) % n], a = lies(B, u) * rest(u, Math.abs(L.k[j])); v[j] = Math.min(v[j], Math.sqrt(u * u + 2 * a * L.l[j])); }
  for (let r = 0; r < 2; r++) for (let j = 0; j < n; j++) { const u = v[j], a = Math.max(0, lies(S.frei(j * L.ds) && Math.abs(L.k[j]) < 1 / 500 ? F : V, u) * rest(u, Math.abs(L.k[j]))), z = (j + 1) % n; v[z] = Math.min(v[z], Math.sqrt(u * u + 2 * a * L.l[j])); } let t = 0; for (let j = 0; j < n; j++) t += 2 * L.l[j] / (v[j] + v[(j + 1) % n]); return t;
}
