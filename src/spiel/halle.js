/* Die Halle: gemeinsame Bühne für Windkanal und Werkstatt. Hier stehen Raum, Kamera und die Bedienung mit Maus und Finger */
import { Netz, STOFF, farbe } from './modelle.js'; import { lage } from './bild.js'; import { ROHLING } from '../kern/daten.js'; import { standhoehe } from '../kern/form.js';
const { sin, cos, tan, PI, hypot, min, max, abs, sign, exp } = Math, klemm = (v, a, b) => v < a ? a : v > b ? b : v, GRAD = PI / 180; export const ORT = [0, 500, 0], EINS = [1, 0, 0, 0, 1, 0, 0, 0, 1], an = (x, y, z) => [ORT[0] + x, ORT[1] + y, ORT[2] + z];

/* ---- Halle ---- Alles zeigt nach innen, von außen sieht man durch die Wände hindurch */
function halle() {
  const N = new Netz(), M = STOFF.matt, wand = farbe('#c3c9d0'), hell = farbe('#e6e9ec'), dunkel = farbe('#3b4149'), boden = farbe('#4b525b'), fuge = farbe('#7f8892'), glut = farbe('#ff7a2f'), X0 = -10, X1 = 8.6, Z = 6.4, H = 5.6;
  N.viereck([-40, 0, 40], [40, 0, 40], [40, 0, -40], [-40, 0, -40], boden, STOFF.glatt); N.viereck([X0, H, -Z], [X1, H, -Z], [X1, H, Z], [X0, H, Z], dunkel, M);
  for (const v of [-1, 1]) { const w = (x0, x1, y0, y1, f, t = 0, s = M) => { const z = v * (Z - t), P = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; v < 0 ? N.viereck(...P, f, s) : N.viereck(P[1], P[0], P[3], P[2], f, s); }; w(X0, X1, 0, 1.1, wand); w(X0, X1, 1.1, 1.32, glut); w(X0, X1, 1.32, H, hell); for (let x = X0 + 1.55; x < X1; x += 1.55) w(x, x + .025, 1.32, H, fuge, .01); if (v < 0) { w(-3.4, 2.6, 1.75, 3.35, dunkel, .02); for (let i = 0; i < 4; i++) w(-3.3 + i * 1.475, -3.3 + i * 1.475 + 1.375, 1.85, 3.25, farbe('#1a2a38'), .03, STOFF.lack); } }
  /* Leuchtbänder an der Decke */
  for (const z of [-3.6, -1.2, 1.2, 3.6]) for (let x = X0 + 1; x < X1 - 2; x += 3) { N.kasten([x, H - .10, z - .24], [x + 2.5, H - .02, z + .24], dunkel, M); N.viereck([x + .06, H - .105, z - .18], [x + 2.44, H - .105, z - .18], [x + 2.44, H - .105, z + .18], [x + .06, H - .105, z + .18], farbe('#fdfcf8'), STOFF.licht); }
  /* Düse vorne und Auffang hinten: Wand mit runder Öffnung, dahinter der Kanal */
  const ring = (x, b, y0, y1, n, e) => Array.from({ length: n }, (_, j) => { const w = j / n * 2 * PI, c = cos(w), s = sin(w); return [x, (y0 + y1) / 2 + sign(s) * abs(s) ** (2 / e) * (y1 - y0) / 2, sign(c) * abs(c) ** (2 / e) * b]; }), n = 72;
  for (const [x, v, b, h, tief, b2, h2] of [[X1, 1, 2.5, 3.0, 4.6, 4.6, 5.0], [X0, -1, 3.0, 3.6, 5, 2.4, 3.1]]) {
    const y0 = .02, R = [ring(x, Z, 0, H, n, 40), ring(x, b + .16, y0, h + .16, n, 7), ring(x, b + .16, y0, h + .16, n, 7), ring(x + .16 * v, b, y0, h, n, 7)], K = Array.from({ length: 9 }, (_, i) => { const t = i / 8, u = t * t * (3 - 2 * t); return ring(x + v * (.16 + tief * t), b + (b2 - b) * u, y0 - (v > 0 ? .4 * u : 0), h + (h2 - h) * u, n, 7); }), um = r => v > 0 ? r : r.map(q => [...q].reverse()); N.haut(um(R.slice(0, 2)), wand, M); N.haut(um(R.slice(2)), glut, M); N.haut(um(K), farbe('#8d96a0'), M);
    const e = K[v > 0 ? 6 : 8], m = [e[0][0], e.reduce((a, p) => a + p[1], 0) / n, 0], k = N.zahl; N.punkt(m, [-v, 0, 0], farbe('#0c0f13'), M); for (const p of e) N.punkt(p, [-v, 0, 0], farbe('#0c0f13'), M); for (let j = 0; j < n; j++) { const a = k + 1 + j, c = k + 1 + (j + 1) % n; v > 0 ? N.i.push(k, a, c) : N.i.push(k, c, a); } if (v > 0) { const q = N.zahl, xx = m[0] - .05; for (const p of e) N.punkt([xx, p[1], p[2]], [-1, 0, 0], [p[2] * 1.5, p[1] * 1.5, 0], STOFF.zaun); for (let j = 1; j < n - 1; j++) N.i.push(q, q + j + 1, q + j); }
  }
  /* Laufband mit Rahmen */
  N.kasten([-4.3, -.02, -1.42], [4.2, .003, 1.42], farbe('#2a2e34'), M); for (const v of [-1, 1]) { const a = v * 1.36, b = v * 1.42; N.viereck([-4.3, .005, max(a, b)], [4.2, .005, max(a, b)], [4.2, .005, min(a, b)], [-4.3, .005, min(a, b)], farbe('#ffc33d'), M); } return N.fertig();
}
const band = () => { const N = new Netz(), l = 8.3; for (let i = 0; i < 9; i++) { const x = -4.2 + i * .92; N.viereck([x, .006, 1.3], [x + .92, .006, 1.3], [x + .92, .006, -1.3], [x, .006, -1.3], farbe('#17191d'), STOFF.gummi); N.viereck([x, .007, 1.3], [x + .05, .007, 1.3], [x + .05, .007, -1.3], [x, .007, -1.3], farbe('#2b2f36'), STOFF.gummi); } return N.fertig(); };
function rotor() { const N = new Netz(), f = farbe('#59626d'); N.haut([[.55, .05], [.5, .28], [.3, .45], [.1, .55]].map(([x, r]) => Array.from({ length: 24 }, (_, j) => { const w = -j / 24 * 2 * PI; return [x, cos(w) * r, sin(w) * r]; })), farbe('#c0c6cc'), STOFF.matt); for (let k = 0; k < 9; k++) { const w = k / 9 * 2 * PI, B = [0, .3, .6, .85, 1].map(t => { const r = .4 + t * 1.02, a = 1.0 - t * .45, s = .26 - .05 * t; return [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([u, d]) => { const x = u * s * cos(a) + d * .018, q = u * s * sin(a); return [x + .1, cos(w) * r - sin(w) * q, sin(w) * r + cos(w) * q]; }); }); N.haut(B, f, STOFF.matt, true, true); } return N.fertig(); }

let raum = null;      // die Halle gibt es nur einmal je Zeichner
export class Buehne {
  /* o: Zugriff auf das Spiel, siehe spiel.js. feld: die Seite mit den Reglern, daneben oder darüber bleibt Platz für das Auto */
  constructor(o, feld) { this.o = o; this.feld = feld; this.offen = false; this.dreh = 0; this.kam = { a: .62, h: .20, r: 1, ruhe: 0, tief: .03 }; this.zeiger = new Map(); this.netze = {}; }
  get g() { return this.o.B; }
  betreten() { this.offen = true; const B = this.g; if (raum?.B !== B) raum = { B, halle: B.netz(halle()), band: B.netz(band()), rotor: B.netz(rotor()) }; if (this.zeichner !== B) { this.zeichner = B; this.netze = {}; } B.halle?.(true); if (!this.hoert) { this.hoert = true; this.maus(); } }
  verlassen() { this.offen = false; this.g.halle?.(false); }
  /* Netz austauschen, das alte wegräumen */
  tausch(k, n) { const B = this.g, alt = this.netze[k]; this.netze[k] = n ? B.netz(n) : null; if (alt) B.frei?.(alt); }
  maus() {
    const Z = this.zeiger, k = this.kam; addEventListener('pointerdown', e => { if (!this.offen || e.target.id !== 'welt') return; Z.set(e.pointerId, [e.clientX, e.clientY]); k.ruhe = 1; }); addEventListener('pointermove', e => { const a = Z.get(e.pointerId); if (!a || !this.offen) return; const n = [e.clientX, e.clientY]; if (Z.size === 1) { k.a += (n[0] - a[0]) * .006; k.h = klemm(k.h + (n[1] - a[1]) * .004, k.tief, 1.35); } else { const b = [...Z].find(([i]) => i !== e.pointerId)[1]; k.r = klemm(k.r * hypot(a[0] - b[0], a[1] - b[1]) / max(10, hypot(n[0] - b[0], n[1] - b[1])), .4, 1.5); } Z.set(e.pointerId, n); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => Z.delete(e.pointerId)); addEventListener('wheel', e => { if (this.offen && e.target.id === 'welt') { k.ruhe = 1; k.r = klemm(k.r * exp(e.deltaY * .001), .4, 1.5); } }, { passive: true });
  }
  /* Raum mit Laufband und Lüfter in Zeitlupe, sonst sieht man nur Flimmern. v: Tempo in m/s */
  raum(dinge, dt, t, v) { this.dreh = (this.dreh + dt * v * .04) % (.92 * 1000); const a = t * v * .035, q = cos(a), u = sin(a); dinge.push({ netz: raum.halle, lage: lage(EINS, ORT) }, { netz: raum.band, lage: lage(EINS, an(-(this.dreh % .92) + .2, 0, 0)) }, { netz: raum.rotor, lage: lage([1, 0, 0, 0, q, -u, 0, u, q], an(-14.2, 1.65, 0)) }); }
  /* Lage des Autos bei Bodenabstand hv und hh (m): [Ort des Schwerpunkts, Drehmatrix, Räder zum Zeichnen] */
  stellung(hv, hh, hoeher = 0) {
    const d = this.o.auto.d, h = d.hs0 ?? d.hs, st = standhoehe(ROHLING), L = d.lf + d.lr, nick = (hv - st.hv - hh + st.hh) / L, hoch = hh - st.hh + nick * d.lr + hoeher, c = cos(nick), s = sin(nick); return { p: an(-s * h, hoch + c * h, 0), M: [c, -s, 0, s, c, 0, 0, 0, 1], raeder: this.o.auto.raeder.map(r => ({ winkel: 0, sturz: r.T ? r.T.lies(0)[0] : 0, auf: true, q: 0, y0: (r.R - .012 + hoeher - (hoch + s * r.x)) / c - h, x: r.x, z: r.z, seite: r.seite, vorn: r.vorn, R: r.R })) };
  }
  /* Kamera umkreist den Punkt ziel (Maße am Auto), weit: nötige halbe Breite und Höhe des Bildes [m]. Das Bild rückt in den freien Teil neben oder über den Reglern */
  kamera([zx, zy, zz], [br, ho], vor = 0) {
    const k = this.kam, cv = document.querySelector('#welt'), BR = cv.clientWidth || 1, HO = cv.clientHeight || 1, f = document.querySelector(this.feld).getBoundingClientRect(), quer = f.width < BR * .8, qx = quer ? klemm(f.right / BR, 0, .7) : 0, qy = quer ? 0 : klemm(1 - f.top / HO, 0, .7), win = 34 * GRAD, ty = tan(win / 2), tx = ty * BR / HO, r = max(br / (tx * (1 - qx)), ho / (ty * (1 - qy))) * k.r + vor, ch = cos(k.h), vorw = [-cos(k.a) * ch, -sin(k.h), -sin(k.a) * ch], re = [sin(k.a), 0, -cos(k.a)], ob = [-re[2] * vorw[1], re[2] * vorw[0] - re[0] * vorw[2], re[0] * vorw[1]], sx = -qx * tx * r, sy = -qy * ty * r, ziel = an(zx, zy, zz).map((q, i) => q + re[i] * sx + ob[i] * sy), auge = ziel.map((q, i) => q - vorw[i] * r); auge[1] = max(auge[1], ORT[1] + .06); return { auge, ziel, oben: [0, 1, 0], winkel: win, nah: .05 };
  }
}
/* Punkt der Welt auf dem Bildschirm: [x, y in CSS-Bildpunkten, Tiefe], dazu die Bildachsen der Kamera */
export function sicht(K) { const cv = document.querySelector('#welt'), BR = cv.clientWidth, HO = cv.clientHeight, minus = (a, b) => a.map((v, i) => v - b[i]), eins = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], v = eins(minus(K.ziel, K.auge)), re = eins(kreuz(v, K.oben)), ob = kreuz(re, v), g = HO / 2 / tan(K.winkel / 2), mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { re, ob, g, auf: p => { const d = minus(p, K.auge), t = mal(d, v); return [BR / 2 + mal(d, re) / t * g, HO / 2 - mal(d, ob) / t * g, t]; } }; }
