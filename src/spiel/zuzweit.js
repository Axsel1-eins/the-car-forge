/* Rennen zu zweit an einem Bildschirm: oben Spieler 1, unten Spieler 2.
   Jede Hälfte hat eigene Eingaben, Kamera und Anzeigen. Gezeichnet wird zweimal je Bild auf dieselbe Leinwand, bei der großen Grafik wandert jede Hälfte danach auf ein großes Blatt, der einfache Zeichner malt gleich in zwei Felder. H ist die Verbindung zu spiel.js */
import { eingabe, DT } from '../kern/auto.js'; import { MISCHUNGEN } from '../kern/daten.js'; import { Eingabe } from './eingabe.js'; import { Fahrhilfen } from './fahrhilfen.js'; import { profil } from './reifenbox.js';
const $ = s => document.querySelector(s), { floor, abs, min, max, round } = Math, komma = (v, n = 1) => v.toFixed(n).replace('.', ','), LEER = Object.fromEntries(['links', 'rechts', 'gas', 'bremse', 'hoch', 'runter', 'ueberholen', 'flach', 'kamera', 'zurueck', 'telemetrie', 'pause', 'box', 'spulen', 'kupplung', 'mAuf', 'mAb', 'mLinks', 'mRechts'].map(k => [k, []]));
/* Fahrer Nummer 2 sitzt im Kobaltwerk, so haben beide Spieler verschiedene Farben */
export const ZWEITER = 2;
export const GERAETE = { links: ['Tastatur links', { links: ['KeyA'], rechts: ['KeyD'], gas: ['KeyW'], bremse: ['KeyS'], hoch: ['KeyE'], runter: ['KeyQ'], ueberholen: ['ShiftLeft'], flach: ['KeyF'], kamera: ['KeyC'], zurueck: ['KeyR'], box: ['KeyB'] }, 'W A S D, E und Q schalten, Umschalt links überholen, B Box, R zurücksetzen, C Kamera'],
  rechts: ['Pfeiltasten', { links: ['ArrowLeft'], rechts: ['ArrowRight'], gas: ['ArrowUp'], bremse: ['ArrowDown'], hoch: ['PageUp', 'KeyO'], runter: ['PageDown', 'KeyL'], ueberholen: ['ShiftRight'], flach: ['Enter'], kamera: ['Comma'], zurueck: ['Period'], box: ['Slash', 'KeyM'] }, 'Pfeile, O und L schalten, Umschalt rechts überholen, M Box, Punkt zurücksetzen, Komma Kamera'],
  pad0: ['Controller 1', {}, 'Stick, Schultertasten hinten für Gas und Bremse, Steuerkreuz rechts für die Box'], pad1: ['Controller 2', {}, 'Stick, Schultertasten hinten für Gas und Bremse, Steuerkreuz rechts für die Box'] };
/* Was gerade am besten passt: zwei Controller, einer und die Tastatur oder beide an der Tastatur */
export const vorschlag = () => { let n = 0; try { n = [...navigator.getGamepads()].filter(p => p && p.connected).length; } catch { /* egal */ } return n > 1 ? ['pad0', 'pad1'] : n ? ['links', 'pad0'] : ['links', 'rechts']; };

class Halbe extends Eingabe {
  constructor(set) { super(Object.assign(Object.create(set), { tasten: LEER, rad: null, neigen: false }), () => false); this.pad = -1; }
  geraet(k) { this.pad = k.startsWith('pad') ? +k[3] : -1; this.art = this.pad < 0 ? 'tastatur' : 'controller'; this.set.tasten = { ...LEER, ...GERAETE[k][1] }; this.set.knoepfe = { ...Object.getPrototypeOf(this.set).knoepfe, ...(this.pad < 0 ? {} : { box: 15 }) }; this.an.clear(); this.drueck.clear(); this.lenk = this.gas = this.bremse = 0; }
  pads() { const p = this.pad < 0 ? [] : super.pads(); return p[this.pad] ? [p[this.pad]] : []; }
}

export class ZuZweit {
  constructor(H) { this.H = H; this.an = false; this.P = []; this.jetzt = null; this.rest = 0; }
  /* Rennen läuft schon, rb.w und rb.w2 sind die beiden Autos */
  start(geraete) {
    const H = this.H, rb = H.rb; this.ein ||= [new Halbe(H.set), new Halbe(H.set)]; this.an = true; this.rest = 0; this.P = [rb.w, rb.w2].map((w, i) => { this.ein[i].geraet(geraete[i]); return { i, w, team: i ? w.team : 0, ein: this.ein[i], e: eingabe(), kam: { r: [1, 0, 0], neu: true, v: 0, art: 0, wackel: 0 }, art: H.set.kamera > 2 ? 0 : H.set.kamera, hilfe: new Fahrhilfen(H.S, H.L, w.F), rueck: 0, wunsch: 0, bis: 0, text: '', textBis: 0, autoAlt: w.auto, pad: geraete[i].startsWith('pad') }; });
    document.body.classList.add('geteilt'); document.body.classList.toggle('blatt', !!H.B().gross); $('#geteilt').hidden = false; for (const p of this.P) this.bauen(p);
  }
  ende() { if (!this.an) return; this.an = false; this.jetzt = null; this.P = []; document.body.classList.remove('geteilt', 'blatt'); $('#geteilt').hidden = true; this.H.B().linieN = 0; }
  bauen(p) { const x = $('#halb' + (p.i + 1)); x.innerHTML = '<div class="hrang"><b></b><span></span><small></small></div><p class="hsagt" role="status" hidden></p><p class="hbox" hidden></p><div class="htacho"><b></b><span></span><small>km/h</small><i><u></u></i><em></em></div>'; const q = s => x.querySelector(s); p.x = { rang: q('.hrang b'), wer: q('.hrang span'), weg: q('.hrang small'), sagt: q('.hsagt'), box: q('.hbox'), gang: q('.htacho b'), v: q('.htacho span'), akku: q('.htacho u'), reifen: q('.htacho em') }; x.style.setProperty('--team', p.w.extra.farbe); p.x.wer.textContent = p.w.name; }
  /* Meldung für einen der beiden oder für beide (wer = null) */
  sage(wer, t, dauer = 2.4) { for (const p of this.P) if (wer === null || p.w.i === wer) { p.text = t; p.textBis = performance.now() + dauer * 1000; } }
  mein(i) { return this.P.some(p => p.w.i === i); }

  /* ---- Fahren ---- */
  physik(dt) {
    const H = this.H, rb = H.rb, R = rb.R, set = H.set; for (const p of this.P) this.steuern(p, dt, R, set); this.rest += dt; const n = floor(this.rest / DT + 1e-9); this.rest -= n * DT; if (!n) return;
    rb.schritte(n, this.P.map(p => p.e), () => { for (const p of this.P) { p.e.hoch = p.wunsch > 0; p.e.runter = p.wunsch < 0; p.gang = p.w.a.antrieb.gang; } }, () => { for (const p of this.P) { p.e.hoch = p.e.runter = false; if (p.w.a.antrieb.gang !== p.gang || R.t > p.bis) p.wunsch = 0; } });
    for (const p of this.P) { const a = p.w.a, stoss = max(a.aufprall || 0, a.schlag || 0); a.schlag = 0; a.raeder.forEach((r, i) => { p.w.dreh[i] = (p.w.dreh[i] - r.w * dt) % (2 * Math.PI); }); let stein = 0; for (const r of a.raeder) if (r.auf && r.boden.belag?.id > 0) stein++; if (stoss > 2) p.ein.ruettle(min(1, stoss / 8), 1, 160); else if (stein && a.vor > 8) p.ein.ruettle(stein * .2, .2, 70); }
  }
  steuern(p, dt, R, set) {
    const { w, ein, e } = p, a = w.a, m = a.antrieb, x = ein.lesen(dt, a), P = R.phase, steht = P === 'platz' || P === 'ampel' || P === 'rennen' && R.t - R.gruen < 3, rb = this.H.rb, selbst = !w.auto && !w.box; if (ein.neu('kamera')) { p.art = (p.art + 1) % 5; p.kam.neu = true; } if (ein.neu('zurueck') && rb.versetzen(w)) p.kam.neu = true; if (ein.neu('box')) rb.box(undefined, w); for (const [t, v] of [['hoch', 1], ['runter', -1]]) if (ein.neu(t)) { p.wunsch = v; p.bis = R.t + .2; } if (ein.neu('pause')) p.pause = true; ein.drueck.clear();
    Object.assign(e, { lenk: x.lenk, gas: x.gas, bremse: x.bremse, ueberholen: x.ueberholen && !!w.F.darf, flach: +(x.flach || set.fluegel === 'auto' && this.H.gerade(x.gas, a, w.F)), hoch: false, runter: false, ers: 1, kupplung: 0, handkupplung: false });
    if (steht) { p.rueck = 0; if (P === 'platz' || P === 'ampel' && (!set.rennen.strafen || x.gas < .1)) { e.gas = 0; e.bremse = 1; } }
    if (set.schaltung === 'auto' && selbst && !steht) { if (m.gang >= 0) { p.rueck = abs(a.vor) < .8 && x.bremse > .5 && x.gas < .1 ? p.rueck + dt : 0; if (p.rueck > .45) { m.gang = -1; p.rueck = 0; } } else if (x.gas > .1 && a.vor > -1) m.gang = 1; if (m.gang < 0) { e.gas = x.bremse * .5; e.bremse = x.gas; } }
    const o = a.raeder[0].boden; if (selbst && !steht && m.gang > 0 && !o.gasse && (o.belag?.id || 0) < 2) p.hilfe.bremse(e, o.s || 0, a.vor, set.bremshilfe, dt);
  }
  /* Ein Controller hat Pause gedrückt */
  pausiert() { const j = this.P.some(p => p.pause); for (const p of this.P) p.pause = false; return j; }

  /* ---- Bild ---- */
  malen(roh, t, a, faehrt) {
    const H = this.H, B = H.B(), cv = $('#blatt'), welt = B.cv, k = cv.getContext('2d', { alpha: false }); for (const p of this.P) {
      this.jetzt = p.w; if (p.i) B.weiter?.(); const b = p.w.a.raeder[0].boden, R = H.rb.R; if (H.set.linie === 'aus' || !faehrt || b.gasse || p.w.box || R.phase === 'platz' || R.phase === 'ampel') B.linieN = 0; else p.hilfe.linie(B, b.s || 0, max(0, p.w.a.vor), H.set.linie, H.set.blind);
      H.malHalb(p, roh, t, a, faehrt); if (!B.gross) continue; const w = welt.width, h = welt.height; if (!p.i && (cv.width !== w || cv.height !== h * 2)) { cv.width = w; cv.height = h * 2; } k.drawImage(welt, 0, p.i * h);
    } this.jetzt = null;
  }
  anzeigen(nr) {
    const H = this.H, rb = H.rb, R = rb.R, jetzt = performance.now(), setze = (x, t) => { if (x.textContent !== t) x.textContent = t; }; for (const p of this.P) {
      const { w, x } = p, a = w.a; setze(x.gang, a.antrieb.gang < 0 ? 'R' : a.antrieb.gang ? String(a.antrieb.gang) : 'N'); setze(x.v, String(round(abs(a.kmh)))); x.akku.style.transform = `scaleX(${a.antrieb.soc / a.d.antrieb.speicher})`; const ruhig = p.textBis > jetzt; x.sagt.hidden = !ruhig; if (ruhig) setze(x.sagt, p.text); if (nr % 4) continue;
      setze(x.rang, w.aus ? 'Aus' : `Platz ${w.rang}`); const v = R.reihe[w.rang - 2], n = R.reihe[w.rang]; setze(x.weg, w.aus ? w.aus : `Runde ${min(R.runden, max(1, w.runde + 1))}/${R.runden}` + (R.phase === 'rennen' && R.t - R.gruen > 7 && v && w.luft > 0 ? `, ${komma(w.luft)} s hinter ${v.kurz}` : w.rang === 1 && n && n.luft > 0 && R.t - R.gruen > 7 ? `, ${komma(n.luft)} s vor ${n.kurz}` : '')); const M = MISCHUNGEN[w.mischung], r = min(...a.raeder.map(q => profil(q.reifen))), m = `${M.name} ${round(r * 100)} %`; if (x.reifen.dataset.t !== m) { x.reifen.dataset.t = m; x.reifen.innerHTML = `<i style="border-color:${M.farbe}"></i>${m}`; }
      const b = rb.boxText(w); x.box.hidden = !b; if (b) setze(x.box, b); if (p.autoAlt && !w.auto && R.phase === 'rennen' && w.ziel === null) this.sage(w.i, 'Du fährst', 1.4); p.autoAlt = w.auto;
    }
  }
}
