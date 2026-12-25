/* Klang, komplett berechnet: V6 mit drei Zündungen je Umdrehung, Turbo, Elektromotor, Wind, Reifen, Randstein, Stöße */
/* Bauart des Motors. Daraus entsteht der Klang: Zündabstände, Rohrlängen und Lader, keine Tonaufnahmen.
   zuend: Kurbelwinkel der Zündungen in 720 Grad · kruemmer, endrohr: Länge in m · lader: 0 Sauger, 1 großer Turbo · rau: Streuung von Takt zu Takt */
const V6 = v => [0, v, 240, 240 + v, 480, 480 + v], gleich = n => Array.from({ length: n }, (_, i) => i * 720 / n);
export const MOTOREN = {
  v6_2026: { zuend: V6(90), kruemmer: .45, endrohr: .75, lader: .7, rau: 1 },      // 90 Grad und drei Kurbelzapfen nach Reglement, Rohrlängen sind Annahmen
  v6_80: { zuend: V6(80), kruemmer: .5, endrohr: .6, lader: .6, rau: 1 },      // Vergleich mit der Aufnahme eines Turbo-V6 von 1988
  v8: { zuend: gleich(8), kruemmer: .5, endrohr: .5, lader: 0, rau: .7 }, v10: { zuend: gleich(10), kruemmer: .42, endrohr: .45, lader: 0, rau: .7 }, r4: { zuend: gleich(4), kruemmer: .6, endrohr: 1.6, lader: .4, rau: 1.2 },
};
/* Läuft im Ton-Faden: Jeder Zylinder stößt beim Öffnen des Auslasses einen Druckstoß aus, der durch Krümmer, Lader und Endrohr läuft */
const RECHNER = `registerProcessor('motor', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [['n', 4500], ['gas', 0], ['druck', 0]].map(([name, defaultValue]) => ({ name, defaultValue, automationRate: 'k-rate' })); }
  constructor(o) { super(); this.port.onmessage = e => this.bau(e.data); this.bau(o.processorOptions); }
  bau(m) { const c = 640, z = m.zuend.length; this.m = m; this.z = m.zuend.map((w, i) => ({ w: w / 720, a: 1, d: 0, alt: 1, fest: 1 + .05 * Math.sin(i * 2.4 + 1), r: new Float32Array(512), l: Math.min(500, Math.max(2, Math.round(2 * m.kruemmer * (1 + .06 * Math.sin(i * 1.9)) / c * sampleRate))), t: 0 })); this.p = 0; this.i = 0; this.e = new Float32Array(2048); this.el = Math.min(2000, Math.max(2, Math.round(2 * m.endrohr / c * sampleRate))); this.et = 0; this.tl = 0; this.hp = 0; this.x = 0; this.rs = 0; this.nn = 0; this.r1 = 0; this.la = 0; this.st = Math.sqrt(6 / z); }
  process(_, aus, P) {
    const y = aus[0][0], m = this.m, n = P.n[0], g = P.gas[0], dr = P.druck[0]; if (!this.nn) this.nn = n;
    const kl = 1 - Math.exp(-2 * Math.PI * (3900 - 1900 * m.lader + 2900 * g) / sampleRate), kraft = .16 + .84 * g * (1 + .25 * dr * m.lader), streu = m.rau * (.05 + .10 * (1 - g) + .06 * Math.max(0, 1 - n / 8000));
    for (let q = 0; q < y.length; q++) {
      this.nn += (n - this.nn) * .0015; this.p += this.nn / 120 / sampleRate; if (this.p >= 1) this.p -= 1; let sum = 0; const wei = Math.random() * 2 - 1; this.r1 += (wei - this.r1) * .16; this.rs += (this.r1 - this.rs) * .5; this.la += (wei - this.la) * .0022; const i = this.i;
      for (const z of this.z) {
        let u = this.p - z.w - z.d; u -= Math.floor(u); if (u < z.alt - .5) { z.a = z.fest * (1 + streu * (Math.random() + Math.random() + Math.random() - 1.5) * 1.6); z.d = m.rau * .0022 * (Math.random() - .5) * (1.6 - g); } z.alt = u; const k = u * 720; let s = 0;
        if (k < 230) { const h = k / (5 + 3 * (1 - g)); s = z.a * kraft * (1 + this.la * 11 * m.rau) * (h * Math.exp(1 - h) + (k < 200 ? .16 * Math.sin(k / 200 * Math.PI) : 0)); s *= 1 + this.rs * (.6 + .9 * g) * 2.6 * m.rau; }
        const zur = z.r[(i - z.l) & 511]; z.t += (zur - z.t) * .45; const v = s - .42 * z.t; z.r[i & 511] = v; sum += v;
      }
      this.tl += (sum - this.tl) * kl; const w = this.tl, zur = this.e[(i - this.el) & 2047]; this.et += (zur - this.et) * .5; const v = w - .38 * this.et; this.e[i & 2047] = v; this.i = i + 1;
      const h = v - this.x; this.x = v; this.hp = this.hp * .93 + h; y[q] = Math.tanh((this.hp * 1.5 + h * 1.2) * this.st * .85) * .8;
    }
    return true;
  }
});`;
export class Klang {
  constructor(bauart = MOTOREN.v6_2026) { this.c = null; this.laut = .7; this.bauart = bauart; this.rechner = null; }
  /* Neuer Motor, zum Beispiel aus dem Teile-Editor: klingt sofort anders */
  bau(m) { this.bauart = m; this.rechner?.port.postMessage(m); }
  start() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A({ latencyHint: 'interactive' }), G = (v, z) => { const g = c.createGain(); g.gain.value = v; if (z) g.connect(z); return g; }, F = (t, f, q, z) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(z); return b; };
    const presse = c.createDynamicsCompressor(); presse.threshold.value = -14; presse.ratio.value = 5; presse.connect(c.destination); this.alles = G(this.laut, presse); this.motor = G(0, this.alles); this.hell = F('lowpass', 3000, .5, this.motor); const form = c.createWaveShaper(); form.curve = Float32Array.from({ length: 1024 }, (_, i) => { const x = i / 511.5 - 1; return Math.tanh(x * 2.6 + .25 * x * x) * .9; }); form.oversample = '4x'; const koerper = F('peaking', 420, 1.1, this.hell); koerper.gain.value = 7; const biss = F('peaking', 1900, 1.4, koerper); biss.gain.value = 6; form.connect(biss); this.vor = G(.5, form);
    /* Obertöne als Vielfache der halben Kurbelumdrehung: 3 Zündungen je Umdrehung ergeben die 6., dazwischen das Raue ungleicher Zylinder. Zwei Klangbilder: „oben“ für hohe Drehzahl, „unten“ nach der Messung an einem Formel-1-V6 mit Turbo bei 4000 bis 6500/min */
    const n = 64, re = new Float32Array(n), im = new Float32Array(n), oben = { 1: .05, 2: .10, 3: .20, 4: .12, 5: .10, 6: 1, 7: .12, 8: .10, 9: .34, 10: .08, 12: .72, 15: .22, 18: .48, 21: .12, 24: .30, 30: .20, 36: .13, 42: .08, 48: .05 }; const unten = { 2: .03, 4: .10, 5: .05, 6: 1, 7: .06, 8: .26, 10: .13, 12: .50, 14: .24, 16: .20, 18: .95, 20: .16, 22: .16, 24: .50, 26: .14, 30: .40, 36: .30, 42: .22, 48: .17, 54: .12, 60: .09 };
    const welle = st => { re.fill(0); im.fill(0); for (const k in st) { const p = k * 1.7; re[k] = st[k] * Math.cos(p); im[k] = st[k] * Math.sin(p); } return c.createPeriodicWave(re, im); };
    this.zittern = G(0); this.beben = G(0, this.vor.gain);      // Zufall in Tonhöhe und Stärke: Kein Zündtakt gleicht dem anderen
    const satz = (w, ziel) => [0, 5, -6].map((cent, i) => { const o = c.createOscillator(); o.setPeriodicWave(w); o.detune.value = cent; this.zittern.connect(o.detune); o.connect(G([.6, .3, .3][i], ziel)); o.start(); return o; }); this.obenG = G(0, this.vor); this.untenG = G(1, this.vor); this.osz = [...satz(welle(oben), this.obenG), ...satz(welle(unten), this.untenG)];
    const pfeif = (typ, ziel) => { const o = c.createOscillator(); o.type = typ; const g = G(0, ziel); o.connect(g); o.start(); return [o, g]; }; [this.turboO, this.turboG] = pfeif('sine', this.alles); [this.elO, this.elG] = pfeif('triangle', this.alles); const R = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = R.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1; b = b * .55 + x * .45; d[i] = b; } this.rausch = R; const lauf = (z, tempo = 1) => { const s = c.createBufferSource(); s.buffer = R; s.loop = true; s.playbackRate.value = tempo; s.connect(z); s.start(c.currentTime, Math.random()); return s; };
    /* Fauchen: Rauschen, das im Takt der Zündungen auf- und zugeht */
    this.fauchG = G(0, this.motor); const takt = G(.55, this.fauchG); this.taktO = c.createOscillator(); this.taktO.type = 'sawtooth'; this.taktO.connect(G(.45, takt.gain)); this.taktO.start(); const fh = F('highshelf', 3000, .7, takt); fh.gain.value = -3; lauf(F('highpass', 450, .5, fh), 1.1);
    const zufall = F('lowpass', 28, .5, this.zittern); zufall.connect(this.beben); lauf(zufall, .7);
    this.auspuff = G(0, this.vor); lauf(F('bandpass', 900, .7, this.auspuff), 1); this.windG = G(0, this.alles); this.windF = F('bandpass', 500, .45, this.windG); lauf(this.windF, .8); this.reifG = G(0, this.alles); this.reifF = F('bandpass', 950, 3.5, this.reifG); this.reifF2 = F('bandpass', 1450, 6, this.reifG); lauf(this.reifF, 1); lauf(this.reifF2, 1.3); this.rumpG = G(0, this.alles); lauf(F('lowpass', 190, 1.2, this.rumpG), .6); this.rechG = G(0, this.alles); this.bereit = this.lade(c); this.kiesG = G(0, this.alles); lauf(F('highpass', 1300, .4, this.kiesG), .9);
  }
  /* Der Rechner braucht einen sicheren Aufruf (https oder dieser PC). Ohne ihn bleiben die einfachen Schwinger von oben */
  async lade(c) { if (!c.audioWorklet) return; const u = URL.createObjectURL(new Blob([RECHNER], { type: 'text/javascript' })); try { await c.audioWorklet.addModule(u); const w = new AudioWorkletNode(c, 'motor', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: this.bauart }); w.connect(this.rechG); this.motor.disconnect(); this.rechner = w; if (w.context.state !== 'closed') w.port.postMessage(this.bauart); } catch (e) { console.warn('Motorklang: einfacher Ersatz', e); } finally { URL.revokeObjectURL(u); } }
  /* Einmal je Bild */
  stelle(a, still) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, s = (p, v, z = .03) => p.setTargetAtTime(v, t, z), m = a.antrieb, n = m.n, gas = m.schalt > 0 && m.neu > 0 ? 0 : m.gas, v = Math.abs(a.kmh), ziel = still ? 0 : 1, tief = Math.max(0, Math.min(1, (10000 - n) / 3000)), rau = Math.max(tief, .6 * Math.max(0, Math.min(1, (220 - v) / 120))); for (const o of this.osz) s(o.frequency, Math.max(20, n / 120), .012);      // tief: 1 bis 7000/min, 0 ab 10000/min; rau: auch bei hoher Drehzahl, solange das Auto langsam ist und kein Wind den Motor verdeckt
    s(this.untenG.gain, Math.sin(tief * Math.PI / 2), .03); s(this.obenG.gain, Math.cos(tief * Math.PI / 2), .03); s(this.taktO.frequency, Math.max(60, n / 20), .012); s(this.fauchG.gain, (.18 + .72 * gas) * (.06 + .88 * rau), .03); s(this.zittern.gain, 60 + 340 * rau, .05); s(this.beben.gain, (.4 + 5.6 * rau) * (.5 + .5 * gas), .05);
    s(this.alles.gain, this.laut * ziel, .08); s(this.motor.gain, .20 + .30 * gas * Math.min(1, n / 9000) + .05 * n / 13000, .025); s(this.hell.frequency, 700 + 5200 * gas + n * .28 + tief * (1400 + 200 * gas), .03); s(this.vor.gain, .30 + .45 * gas, .02); s(this.auspuff.gain, gas > .1 ? .05 : n > 7000 ? .16 : .03, .02); if (this.rechner) { const q = this.rechner.parameters; s(q.get('n'), n, .012); s(q.get('gas'), gas, .02); s(q.get('druck'), m.druck, .05); s(this.rechG.gain, .34 + .30 * gas, .025); } const la = this.rechner ? this.bauart.lader : .4;
    s(this.turboO.frequency, 2200 + 6800 * m.druck, .08); s(this.turboG.gain, .028 * la * m.druck, .05); if (la && this.gasAlt > .6 && m.gas < .2 && m.druck > .5) this.zisch(la * m.druck); this.gasAlt = m.gas < .2 ? 0 : Math.max(m.gas, this.gasAlt || 0);
    s(this.elO.frequency, 300 + a.kmh * 11, .03); s(this.elG.gain, Math.min(.04, Math.abs(m.PE) / 350000 * .04), .06); s(this.windG.gain, Math.min(.34, (v / 330) ** 2 * .34), .1); s(this.windF.frequency, 300 + v * 2.6, .1);
    let q = 0, stein = 0, wild = 0; for (const r of a.raeder) { if (!r.auf) continue; const g = Math.hypot((r.w * r.R - (r.Vx || 0)) || 0, r.Vy || 0), id = r.boden.belag?.id || 0; if (id < 2) q += Math.max(0, r.reifen.rho - .78) * Math.min(1, g / 3); if (id === 1) stein++; if (id > 1) wild++; } s(this.reifG.gain, Math.min(.30, q * .10), .05); s(this.reifF.frequency, 760 + v * 1.6 + q * 40, .08); s(this.rumpG.gain, Math.min(1.1, stein * .45 * Math.min(1, v / 90) + wild * .25 * Math.min(1, v / 60) + (a.schleift > 3000 ? .3 : 0)), .02); s(this.kiesG.gain, Math.min(.22, wild * .06 * Math.min(1, v / 80)), .04);
    if (a.aufprall > 1.5 && t > (this.ruhe || 0)) { this.ruhe = t + .25; this.stoss(Math.min(1, a.aufprall / 14)); }
  }
  /* Gas weg bei vollem Ladedruck: Der Überdruck entweicht */
  zisch(k) { const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; s.playbackRate.value = 1.6; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(2300, t + .22); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * k, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .26); s.connect(f).connect(g).connect(this.alles); s.start(t, Math.random()); s.stop(t + .3); }
  stoss(k) { const c = this.c, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.rausch; f.type = 'lowpass'; f.frequency.setValueAtTime(2600 * k + 300, t); f.frequency.exponentialRampToValueAtTime(90, t + .5); g.gain.setValueAtTime(1.4 * k, t); g.gain.exponentialRampToValueAtTime(.001, t + .6); s.connect(f).connect(g).connect(this.alles); s.start(t, Math.random()); s.stop(t + .65); }
  setze(v) { this.laut = v; if (this.c) this.alles.gain.setTargetAtTime(v, this.c.currentTime, .05); }
}
