/* Starrer Körper in 3D mit sechs Freiheitsgraden.
   Achsen am Auto: x vorwärts, y nach oben, z nach rechts. In der Welt ist y oben.
   Gespeichert wird der Drall L in Weltachsen, nicht die Drehgeschwindigkeit: Ohne äußeres Moment bleibt er
   von selbst exakt gleich, und Kreiselkräfte (auch die der Räder über h) entstehen ohne Zusatzformel. */
import { sin, cos } from './mathe.js';

export class Koerper {
  constructor({ m, Ixx, Iyy, Izz, Ixy = 0 }) {
    this.m = m; this.I = [Ixx, Iyy, Izz, Ixy];
    const d = Ixx * Iyy - Ixy * Ixy; this.J = [Iyy / d, Ixx / d, 1 / Izz, Ixy / d];      // Kehrwert der Trägheit; Ixy: Hauptachsen vorne und hinten verschieden hoch
    this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [1, 0, 0, 0]; this.L = [0, 0, 0];
    this.h = [0, 0, 0];                                   // Drall eingebauter Kreisel (Räder) in Autoachsen
    this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.w = [0, 0, 0]; this.F = [0, 0, 0]; this.M = [0, 0, 0]; this.a = [0, 0, 0]; this.dreh();
  }
  /* Drehmatrix aus dem Quaternion: Spalten sind vorne, oben, rechts */
  matrix(q = this.q) {
    const [w, x, y, z] = q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y);
    R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x);
    R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y); return R;
  }
  /* Drehgeschwindigkeit in Autoachsen aus dem Drall */
  dreh() {
    const R = this.matrix(), L = this.L, h = this.h, J = this.J, a = R[0] * L[0] + R[3] * L[1] + R[6] * L[2] - h[0], b = R[1] * L[0] + R[4] * L[1] + R[7] * L[2] - h[1], c = R[2] * L[0] + R[5] * L[1] + R[8] * L[2] - h[2], w = this.w;
    w[0] = J[0] * a + J[3] * b; w[1] = J[3] * a + J[1] * b; w[2] = J[2] * c; return w;
  }
  /* Setzt die Drehgeschwindigkeit (Autoachsen) */
  setzeDreh(x, y, z) {
    const R = this.matrix(), I = this.I, h = this.h, a = I[0] * x - I[3] * y + h[0], b = I[1] * y - I[3] * x + h[1], c = I[2] * z + h[2];
    this.L[0] = R[0] * a + R[1] * b + R[2] * c; this.L[1] = R[3] * a + R[4] * b + R[5] * c; this.L[2] = R[6] * a + R[7] * b + R[8] * c; this.dreh();
  }
  zurWelt(x, y, z, o) { const R = this.R; o[0] = R[0] * x + R[1] * y + R[2] * z; o[1] = R[3] * x + R[4] * y + R[5] * z; o[2] = R[6] * x + R[7] * y + R[8] * z; return o; }
  zumAuto(x, y, z, o) { const R = this.R; o[0] = R[0] * x + R[3] * y + R[6] * z; o[1] = R[1] * x + R[4] * y + R[7] * z; o[2] = R[2] * x + R[5] * y + R[8] * z; return o; }
  /* Geschwindigkeit eines Punktes; r ist der Abstand vom Schwerpunkt in Weltachsen */
  tempo(r, o) { const R = this.R, w = this.w, X = R[0] * w[0] + R[1] * w[1] + R[2] * w[2], Y = R[3] * w[0] + R[4] * w[1] + R[5] * w[2], Z = R[6] * w[0] + R[7] * w[1] + R[8] * w[2], v = this.v; o[0] = v[0] + Y * r[2] - Z * r[1]; o[1] = v[1] + Z * r[0] - X * r[2]; o[2] = v[2] + X * r[1] - Y * r[0]; return o; }
  /* Kraft (Weltachsen) mit Hebel r */
  kraft(x, y, z, r) { const F = this.F, M = this.M; F[0] += x; F[1] += y; F[2] += z; if (r) { M[0] += r[1] * z - r[2] * y; M[1] += r[2] * x - r[0] * z; M[2] += r[0] * y - r[1] * x; } }
  leer() { this.F[0] = this.F[1] = this.F[2] = this.M[0] = this.M[1] = this.M[2] = 0; }
  schritt(dt) {
    const { F, M, v, p, L, a, q } = this, k = dt / this.m; for (let i = 0; i < 3; i++) { a[i] = F[i] / this.m; v[i] += F[i] * k; p[i] += v[i] * dt; L[i] += M[i] * dt; }
    const alt = [q[0], q[1], q[2], q[3]]; this.dreh(); this.weiter(alt, dt * 0.5); this.dreh(); this.weiter(alt, dt); this.dreh();      // Drehung mit der Drehgeschwindigkeit in der Mitte des Schrittes
  }
  weiter(alt, dt) {                                       // q = alt gedreht um w · dt (Autoachsen)
    const [x, y, z] = this.w, n = Math.sqrt(x * x + y * y + z * z), f = n * dt * 0.5, s = n > 1e-9 ? sin(f) / n : dt * 0.5, c = cos(f), a = x * s, b = y * s, d = z * s, [W, X, Y, Z] = alt, q = this.q;
    q[0] = W * c - X * a - Y * b - Z * d; q[1] = W * a + X * c + Y * d - Z * b; q[2] = W * b - X * d + Y * c + Z * a; q[3] = W * d + X * b - Y * a + Z * c;
    const l = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l;
  }
  /* Bewegungsenergie */
  energie() { const [x, y, z] = this.w, I = this.I, v = this.v; return 0.5 * this.m * (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) + 0.5 * (I[0] * x * x + I[1] * y * y + I[2] * z * z - 2 * I[3] * x * y); }
}
