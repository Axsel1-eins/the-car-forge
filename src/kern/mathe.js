/* Rechenfunktionen, die auf jedem Gerät bis aufs letzte Bit gleich sind.
   Browser dürfen Math.sin, Math.exp und so weiter verschieden runden. Plus, Minus, Mal, Geteilt und Wurzel
   sind dagegen genau festgelegt. Darum rechnet der Physik-Kern nur damit.
   Näherungen und Zahlen nach fdlibm (Sun Microsystems, frei verwendbar). */

const P2_1 = 1.57079632673412561417, P2_2 = 6.07710050650619224932e-11;      // π/2 in zwei Teilen, damit beim Abziehen nichts verloren geht
export const PI = 3.141592653589793;

const sinKern = x => { const z = x * x; return x + x * z * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
const cosKern = x => { const z = x * x; return 1 - z * 0.5 + z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11))))); };

export function sin(x) {
  const n = Math.floor(x / 1.5707963267948966 + 0.5), r = x - n * P2_1 - n * P2_2, k = ((n % 4) + 4) % 4;
  return k === 0 ? sinKern(r) : k === 1 ? cosKern(r) : k === 2 ? -sinKern(r) : -cosKern(r);
}
export function cos(x) {
  const n = Math.floor(x / 1.5707963267948966 + 0.5), r = x - n * P2_1 - n * P2_2, k = ((n % 4) + 4) % 4;
  return k === 0 ? cosKern(r) : k === 1 ? -sinKern(r) : k === 2 ? -cosKern(r) : sinKern(r);
}
export const tan = x => sin(x) / cos(x);

const AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
export function atan(x) {
  const minus = x < 0; let a = minus ? -x : x, hi = 0, lo = 0;
  if (a > 1e16) return minus ? -PI / 2 : PI / 2;
  if (a >= 2.4375) { a = -1 / a; hi = 1.57079632679489655800; lo = 6.12323399573676603587e-17; }
  else if (a >= 1.1875) { a = (a - 1.5) / (1 + 1.5 * a); hi = 0.982793723247329054082; lo = 1.39033110312309984516e-17; }
  else if (a >= 0.6875) { a = (a - 1) / (a + 1); hi = 0.785398163397448278999; lo = 3.06161699786838301793e-17; }
  else if (a >= 0.4375) { a = (2 * a - 1) / (2 + a); hi = 0.463647609000806093515; lo = 2.26987774529616870924e-17; }
  const z = a * a; let s = 0; for (let i = 10; i >= 0; i--) s = AT[i] + z * s;
  const w = hi - ((a * (z * s) - lo) - a); return minus ? -w : w;
}
export function atan2(y, x) {
  if (x > 0) return atan(y / x);
  if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
  return y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0;
}
export const asin = x => x >= 1 ? PI / 2 : x <= -1 ? -PI / 2 : atan(x / Math.sqrt(1 - x * x));

const hoch2 = k => { let f = 1, b = k < 0 ? 0.5 : 2, n = k < 0 ? -k : k; while (n) { if (n & 1) f *= b; b *= b; n >>= 1; } return f; };
export function exp(x) {
  if (x > 709) return Infinity; if (x < -745) return 0;
  const k = Math.floor(x * 1.44269504088896338700 + 0.5), hi = x - k * 6.93147180369123816490e-01, lo = k * 1.90821492927058770002e-10, r = hi - lo, t = r * r;
  const c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
  return (1 - ((lo - (r * c) / (2 - c)) - hi)) * hoch2(k);
}
const teile = new DataView(new ArrayBuffer(8));
export function log(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x;
  teile.setFloat64(0, x); let k = ((teile.getUint32(0) >>> 20) & 0x7ff) - 1023; if (k === -1023) return log(x * 18014398509481984) - 54 * 0.6931471805599453;      // sehr kleine Zahlen
  let m = x / hoch2(k); if (m > 1.4142135623730951) { m /= 2; k++; }
  const f = m - 1, s = f / (2 + f), z = s * s, w = z * z, R = w * (3.999999999940941908e-01 + w * (2.222219843214978396e-01 + w * 1.531383769920937332e-01)) + z * (6.666666666666735130e-01 + w * (2.857142874366239149e-01 + w * (1.818357216161805012e-01 + w * 1.479819860511658591e-01))), h = 0.5 * f * f;
  return k * 6.93147180369123816490e-01 - ((h - (s * (h + R) + k * 1.90821492927058770002e-10)) - f);
}
export const pow = (x, y) => x === 0 ? (y === 0 ? 1 : 0) : exp(y * log(x));      // nur für x ≥ 0
export const tanh = x => { if (x > 20) return 1; if (x < -20) return -1; const e = exp(2 * x); return (e - 1) / (e + 1); };
export const hyp = (x, y) => Math.sqrt(x * x + y * y);
export const hyp3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const klemm = (x, a, b) => x < a ? a : x > b ? b : x;
export const misch = (a, b, t) => a + (b - a) * t;
export const weich = t => { const u = klemm(t, 0, 1); return u * u * (3 - 2 * u); };

/* Zufall mit Startzahl, überall gleich */
/* Zufall mit Saat: gleiche Saat, gleiche Zahlen. r.stand() liest den Zustand, r.stand(x) setzt ihn (fürs Zurückspulen) */
export function zufall(saat) { let a = saat >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.stand = x => x === undefined ? a : a = x >>> 0; return r; }
/* Fester Zufallswert −1 bis 1 zu einer ganzen Zahl */
export function streu(n) { let a = Math.imul(n | 0, 0x9E3779B1) >>> 0; a = Math.imul(a ^ (a >>> 16), 0x85EBCA6B) >>> 0; a = Math.imul(a ^ (a >>> 13), 0xC2B2AE35) >>> 0; return ((a ^ (a >>> 16)) >>> 0) / 2147483648 - 1; }
