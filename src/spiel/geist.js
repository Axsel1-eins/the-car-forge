/* Ghost: nimmt die Runde zwanzigmal je Sekunde auf und fährt die beste durchsichtig noch einmal mit.
   Je Punkt 9 Zahlen: Ort (3), Lage (4), Lenkwinkel vorne, gefahrener Weg für die Räder. Er liegt getrennt vom übrigen Spielstand, weil er groß ist */
const TAKT = .05, Z = 9, ORT = 'car-forge-geist-', packe = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); }, oeffne = t => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Float32Array(b.buffer); };
export class Geist {
  constructor() { this.spur = null; this.kasse = ''; this.zeit = 0; this.neu(); }
  neu() { this.roh = this.roh || new Float32Array(Z * 4000); this.n = 0; }
  /* t: Sekunden seit der Startlinie */
  punkt(t, a) { if (t < this.n * TAKT || (this.n + 1) * Z > this.roh.length) return; if (t > (this.n + 4) * TAKT) { this.n = 1e9; return; } const k = a.k, r = this.roh; let i = this.n++ * Z; for (const x of [...k.p, ...k.q, a.raeder[0].winkel, a.weg]) r[i++] = x; }
  /* Diese Runde ist die neue beste */
  merke(kasse, zeit, physik) { if (this.n > 1e8 || this.n < 20) return; this.spur = this.roh.slice(0, this.n * Z); this.kasse = kasse; this.zeit = zeit; try { localStorage.setItem(ORT + kasse, JSON.stringify({ zeit, physik, d: packe(this.spur) })); } catch { /* Speicher voll: Der Ghost gilt dann nur bis zum Schließen */ } }
  /* Passt nur zur gespeicherten Bestzeit */
  lade(kasse, zeit, physik) { if (this.kasse === kasse && this.spur && this.zeit === zeit) return; this.spur = null; this.kasse = kasse; try { const o = JSON.parse(localStorage.getItem(ORT + kasse) || 'null'); if (o && o.physik === physik && abs(o.zeit - zeit) < 1e-6) { this.spur = oeffne(o.d); this.zeit = zeit; } } catch { this.spur = null; } }
  /* Wo war er nach t Sekunden? null, wenn es keinen gibt oder er schon im Ziel ist */
  lage(t) {
    const s = this.spur; if (!s || t < 0 || t > this.zeit) return null; const n = s.length / Z, q = t / TAKT, i = floor(q); if (i + 1 >= n) return null; const f = q - i, a = i * Z, b = a + Z, m = k => s[a + k] + (s[b + k] - s[a + k]) * f; let sk = 0; for (let k = 3; k < 7; k++) sk += s[a + k] * s[b + k]; const vz = sk < 0 ? -1 : 1, Q = [3, 4, 5, 6].map(k => s[a + k] + (vz * s[b + k] - s[a + k]) * f), l = hypot(...Q), [w, x, y, z] = Q.map(v => v / l);
    return { p: [m(0), m(1), m(2)], R: [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], winkel: m(7), weg: m(8) };
  }
}
const { floor, abs, hypot } = Math;
/* Team-Nummer, an der die Zeichner den Ghost erkennen */
export const GEIST = 99;
