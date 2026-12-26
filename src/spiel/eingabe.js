/* Eingabe: Tastatur, Controller, Lenkrad mit Pedalen, Touch-Tasten und Neigen. Alles endet als dieselben sechs Werte.
   Belegung, Totzone und Empfindlichkeit lassen sich ändern und werden gespeichert. */
const { min, max, abs, sign } = Math, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
export const TATEN = { links: 'Lenken links', rechts: 'Lenken rechts', gas: 'Gas', bremse: 'Bremse', hoch: 'Gang hoch', runter: 'Gang runter', ueberholen: 'Überholhilfe', flach: 'Flügel flach', kamera: 'Kamera wechseln', zurueck: 'Auf die Strecke setzen', telemetrie: 'Messwerte', pause: 'Pause', box: 'Boxenstopp anfordern', spulen: 'Zurückspulen', kupplung: 'Kupplung beim Start', mAuf: 'Schnellmenü: hoch', mAb: 'Schnellmenü: runter', mLinks: 'Schnellmenü: weniger', mRechts: 'Schnellmenü: mehr' };
export const VORGABE = {
  tasten: { links: ['ArrowLeft', 'KeyA'], rechts: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], bremse: ['ArrowDown', 'KeyS'], hoch: ['KeyE'], runter: ['KeyQ'], ueberholen: ['ShiftLeft'], flach: ['Space'], kamera: ['KeyC'], zurueck: ['KeyR'], telemetrie: ['KeyT'], pause: ['Escape', 'KeyP'], box: ['KeyB'], spulen: ['Backspace'], kupplung: ['KeyF'], mAuf: ['KeyI'], mAb: ['KeyK'], mLinks: ['KeyJ'], mRechts: ['KeyL'] },
  knoepfe: { gas: 7, bremse: 6, hoch: 0, runter: 2, ueberholen: 5, flach: 4, kamera: 3, zurueck: 8, telemetrie: 10, pause: 9, kupplung: 1, spulen: 11, mAuf: 12, mAb: 13, mLinks: 14, mRechts: 15 },
  rad: null, tot: 0.06, kurve: 1.6, stark: 1, neigen: false, neigung: 28, vibration: 1, lenkhilfe: true
};
export class Eingabe {
  constructor(set, ziel) {
    this.set = set; this.an = new Set(); this.finger = { gas: 0, bremse: 0, lenk: 0, aktiv: false }; this.lenk = this.gas = this.bremse = 0; this.art = matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur'; this.neig = null; this.null0 = null; this.drueck = new Set(); this.alt = {}; this.lernt = null; this.name = '';
    const T = e => Object.keys(TATEN).find(k => this.set.tasten[k]?.includes(e.code)); addEventListener('keydown', e => { if (this.lernt?.art === 'taste') { e.preventDefault(); const f = this.lernt; this.lernt = null; if (e.code !== 'Escape') { for (const k in this.set.tasten) this.set.tasten[k] = this.set.tasten[k].filter(c => c !== e.code); this.set.tasten[f.tat] = [e.code]; } f.fertig(); return; } if (e.target.matches?.('input,select,textarea')) return; const t = T(e); if (!t || e.ctrlKey || e.metaKey) return; if (ziel()) e.preventDefault(); if (e.repeat) return; this.an.add(t); this.drueck.add(t); if ('links rechts gas bremse'.includes(t)) this.art = 'tastatur'; });
    addEventListener('keyup', e => { const t = T(e); if (t) this.an.delete(t); }); addEventListener('blur', () => { this.an.clear(); Object.assign(this.finger, { gas: 0, bremse: 0, lenk: 0 }); });
    addEventListener('deviceorientation', e => { if (e.gamma === null) return; const w = (screen.orientation?.angle ?? window.orientation ?? 0), q = w === 90 ? e.beta : w === 270 || w === -90 ? -e.beta : w === 180 ? -e.gamma : e.gamma; this.neig = q; if (this.null0 === null) this.null0 = q; });
  }
  /* Neigen braucht auf dem iPhone einen Fingertipp und eine Erlaubnis */
  async neigenAn() { try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; } this.null0 = null; await new Promise(f => setTimeout(f, 400)); return this.neig !== null; }
  pads() { try { return [...navigator.getGamepads()].filter(p => p && p.connected); } catch { return []; } }
  formen(v) { const s = this.set, a = max(0, (abs(v) - s.tot) / (1 - s.tot)); return sign(v) * min(1, a ** s.kurve * s.stark); }
  /* Einmal je Bild. auto: für die Lenkhilfe */
  lesen(dt, auto) {
    const s = this.set, pads = this.pads(), rad = s.rad && pads.find(p => p.id === s.rad.id), pad = !rad && pads.find(p => p.mapping === 'standard') || (!rad && pads[0]); let zl = 0, zg = 0, zb = 0, direkt = false; const taste = k => this.an.has(k);
    if (this.lernt?.art === 'achse') this.lerne(pads);
    if (rad) { const m = s.rad, wert = q => { if (!q) return 0; const v = q.knopf !== undefined ? rad.buttons[q.knopf]?.value || 0 : ((rad.axes[q.achse] ?? 0) - q.null) / (q.voll - q.null); return klemm(v, 0, 1); }; const l = rad.axes[m.lenk?.achse ?? 0] ?? 0, L = m.lenk ? klemm((l - m.lenk.null) / (m.lenk.voll - m.lenk.null), -1, 1) : l; this.name = rad.id; const G = wert(m.gas), B = wert(m.bremse); if (abs(L - (this.radAlt ?? L)) > .004 || G > .05 || B > .05) this.art = 'lenkrad'; this.radAlt = L; if (this.art === 'lenkrad') { zl = L * s.stark; zg = G; zb = B; direkt = true; } this.knoepfe(rad, m.knoepfe || { hoch: 4, runter: 5 }); }
    else if (pad) { const k = s.knoepfe, w = i => pad.buttons[i]?.value || 0, x = pad.axes[0] || 0; this.name = pad.id; if (abs(x) > .25 || w(k.gas) > .1 || w(k.bremse) > .1) this.art = 'controller'; if (this.art === 'controller') { zl = this.formen(x); zg = klemm((w(k.gas) - .02) / .96, 0, 1); zb = klemm((w(k.bremse) - .02) / .96, 0, 1); } this.knoepfe(pad, k); }
    if (this.art === 'tastatur') { zl = (taste('rechts') ? 1 : 0) - (taste('links') ? 1 : 0); zg = taste('gas') ? 1 : 0; zb = taste('bremse') ? 1 : 0; } if (this.art === 'touch') { const f = this.finger; zg = f.gas; zb = f.bremse; zl = s.neigen && this.neig !== null ? this.formen(klemm((this.neig - (this.null0 || 0)) / s.neigung, -1, 1)) : f.lenk; }
    const H = s.lenkhilfe && this.art !== 'lenkrad' ? this.hilfe(zl, auto) : null, grenze = H ? H.breit : 1; if (H) zl = H.lenk;
    if (direkt) { this.lenk = zl; this.gas = zg; this.bremse = zb; } else { const t = this.art === 'tastatur' || this.art === 'touch' && !s.neigen, heim = zl === 0 || sign(zl) !== sign(this.lenk), r = (t ? heim ? 3.6 : 2.1 : 7) * dt * max(.35, grenze + .15); this.lenk += klemm(zl - this.lenk, -r, r); this.gas += klemm(zg - this.gas, -9 * dt, (t ? 4.5 : 20) * dt); this.bremse += klemm(zb - this.bremse, -12 * dt, (t ? 6 : 20) * dt); }
    const q = x => Math.round(x * 4096) / 4096; return { lenk: q(this.lenk), gas: q(this.gas), bremse: q(this.bremse), flach: taste('flach') || this.halten('flach'), ueberholen: taste('ueberholen') || this.halten('ueberholen'), kupplung: taste('kupplung') || this.halten('kupplung') };      // grob gerundet, damit sich jede Fahrt exakt wiederholen lässt
  }
  /* Lenkhilfe: Der Vorderreifen greift am besten bei einem bestimmten Winkel zwischen Rad und Fahrtrichtung. Weiter einschlagen bringt nichts, also
     hält sie das Rad in diesem Bereich rund um die Richtung, in die sich die Vorderachse wirklich bewegt. Rutscht das Heck, lenkt sie sanft gegen */
  hilfe(zl, auto) {
    const d = auto.d, k = auto.k, R = k.R, v = max(6, auto.vor), quer = k.v[0] * R[2] + k.v[1] * R[5] + k.v[2] * R[8], dreh = -k.w[1], voll = d.lenkung.max, an = klemm((auto.vor - 6) / 10, 0, 1), vorn = Math.atan2(quer + d.lf * dreh, v), hinten = Math.atan2(quer - d.lr * dreh, v), am = d.reifenV.alpha * 1.15, ah = d.reifenH.alpha;
    const oben = vorn + am, unten = vorn - am; let w = zl > 0 ? zl * max(am * .5, oben) : zl < 0 ? -zl * min(-am * .5, unten) : 0; w = klemm(w, unten, oben); const rutsch = klemm((abs(hinten) / ah - 1) / .8, 0, 1) * .7; w += (vorn - w) * rutsch;
    return { lenk: klemm((zl * voll + (w - zl * voll) * an) / voll, -1, 1), breit: klemm(1 + (am * 1.6 / voll - 1) * an, .2, 1) };
  }
  knoepfe(p, k) { this.gehalten = {}; for (const t in k) { if (t === 'gas' || t === 'bremse') continue; const an = !!p.buttons[k[t]]?.pressed; this.gehalten[t] = an; if (an && !this.alt[t]) this.drueck.add(t); this.alt[t] = an; } }
  halten(t) { return !!this.gehalten?.[t] || !!this.finger[t]; }
  /* Seit dem letzten Mal gedrückt? */
  neu(t) { const j = this.drueck.has(t); this.drueck.delete(t); return j; }
  /* Lenkrad einrichten: Welche Achse oder welcher Knopf bewegt sich am meisten? */
  lerne(pads) { const f = this.lernt; let best = null; for (const p of pads) { const r = f.ruhe[p.index] ||= { a: [...p.axes], b: p.buttons.map(b => b.value) }; p.axes.forEach((v, i) => { const d = abs(v - r.a[i]); if (d > .45 && (!best || d > best.d)) best = { d, id: p.id, achse: i, null: r.a[i], voll: v }; }); if (f.knopf) p.buttons.forEach((b, i) => { if (b.value - r.b[i] > .6 && !best) best = { d: 1, id: p.id, knopf: i }; }); } if (!best) { f.max = null; return; } if (f.max && f.max.achse === best.achse && best.d < f.max.d + .01) { if ((f.halt = (f.halt || 0) + 1) > 25) { this.lernt = null; f.fertig(best); } } else { f.halt = 0; f.max = best; } }
  /* Vibration, wo der Browser es kann */
  ruettle(stark, schwach, ms = 60) { if (!this.set.vibration || this.art !== 'controller') { if (this.art === 'touch' && stark > .6 && navigator.vibrate && this.set.vibration) navigator.vibrate(min(40, stark * 40)); return; } const p = this.pads()[0], a = p?.vibrationActuator; if (!a?.playEffect || performance.now() < (this.bis || 0)) return; this.bis = performance.now() + ms * .7; a.playEffect('dual-rumble', { duration: ms, strongMagnitude: klemm(stark * this.set.vibration, 0, 1), weakMagnitude: klemm(schwach * this.set.vibration, 0, 1) }).catch(() => {}); }
}
