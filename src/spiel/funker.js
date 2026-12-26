/* Verbindet den Boxenfunk (funk.js) mit Spiel, Stimme und Klang. H ist die Verbindung aus spiel.js */
import { Funk, Ingenieur, ruhigIm } from './funk.js'; import { Stimme } from './stimme.js';
const max = Math.max; export const FRAGEN = [['lage', 'Abstände'], ['reifen', 'Reifen'], ['wetter', 'Wetter'], ['auto', 'Schäden'], ['sprit', 'Sprit'], ['still', 'Funkstille']];
export class Funker {
  constructor(H, klang) { this.H = H; this.klang = klang; this.funk = new Funk({ menge: H.set.funk, merk: H.stand.funk ||= {} }); this.ing = new Ingenieur(this.funk); this.stimme = new Stimme(H.set, klang); this.uhr = this.T = this.stoss = 0; this.an = false; this.R = undefined; this.K = {}; }
  /* Neue Einstellungen übernehmen */
  stellen() { const s = this.H.set; this.funk.menge = s.funk; this.klang.funkLaut = s.funkLaut; if (!s.funk) this.ruhe(); }
  ruhe() { this.stimme.still(); this.funk.fertig(); this.an = false; }
  schritt(a) { this.stoss = max(this.stoss, a.aufprall, a.schlag || 0); }
  get zeit() { return this.R ? this.R.t : this.uhr; }
  /* Jedes Bild beim Fahren */
  bild(dt, faehrt) {
    const H = this.H, rb = H.rb, R = rb.R; if (!faehrt) { if (this.an) this.ruhe(); return; } if (R) this.laerm(R, rb.w); if (H.zwei.an || H.zuschauen()) return; this.an = true; this.uhr += dt; if (R !== this.R) { this.R = R; this.stimme.still(); if (!R) this.ing.frisch(null, null, this.uhr); } this.T += dt; if (this.T < .15) return; const d = this.T, a = H.auto(); this.T = 0; if (R && R.t < this.funk.t - .05) this.stimme.still();
    if (R) { this.ing.schau(R, rb.w, { blau: rb.blau(), sprit: this.tank(), weiter: H.weiter(), angriff: H.ers() === 2, stoss: this.stoss }, d); this.stoss = 0; } const m = this.funk.takt(this.zeit, ruhigIm(a)); if (m) this.stimme.sag(m, () => this.funk.fertig(this.zeit));
  }
  /* Nur in Rennen mit knappem Tank */
  tank() { const rb = this.H.rb, w = rb.w, l = this.H.S.laenge; if (!rb.c.spritIch || w.weg < l * .6 || w.ziel !== null) return null; const hier = w.weg / l, v = (rb.tank0 - w.a.antrieb.sprit) / hier; return { reicht: w.a.antrieb.sprit / v, noch: rb.R.runden - hier }; }
  runde(z) { if (this.an) this.ing.frei(z); }
  rat(a, w) { return this.H.set.funk > 0 && !this.H.zwei.an && w === this.H.rb.w && this.ing.w === w && this.ing.rat(a, w); }
  frag(was) { if (!this.H.set.funk || this.H.zwei.an) return false; const h = this.H.himmel(); return this.ing.frag(was, { W: h?.W, t: h?.t, auto: this.H.auto() }); }
  /* Funkprobe aus den Einstellungen */
  probe() { this.klang.start(); this.stimme.wecken(); const f = new Funk({ menge: 3, merk: this.H.stand.funk }); f.ruf('probe'); f.t = 0; const m = f.takt(5); if (m) this.stimme.sag(m); }
  /* Geräusche, die zum Rennablauf gehören: Lampen, Jubel, Schlagschrauber */
  laerm(R, w) {
    const K = this.K, r = this.klang.raum; if (K.R !== R) this.K = { R, phase: R.phase, lampen: 0, rang: w.rang, box: w.box, ziel: w.ziel }; else {
      if (R.phase === 'ampel' && R.lampen > K.lampen) r.piep(); if (R.phase === 'rennen' && K.phase === 'ampel') { r.piep(1040, .3, .09); r.jubeln(1.2); } if (R.phase === 'ziel' && K.phase !== 'ziel' || w.ziel !== null && K.ziel === null) r.jubeln(1.3); if (w.rang < K.rang && R.art === 'rennen' && R.phase === 'rennen') r.jubeln(.7); if (this.stoss > 4) r.jubeln(.8);
      if (w.box === 2 && K.box !== 2 && R.art === 'rennen' && w.arbeit) { r.schrauber((w.arbeit.strafe || 0) + .2); r.schrauber((w.arbeit.strafe || 0) + max(1.1, w.arbeit.wechsel * .62)); } if (w.box !== 2 && K.box === 2 && R.art === 'rennen') r.plumps(); K.phase = R.phase; K.lampen = R.phase === 'ampel' ? R.lampen : 0; K.rang = w.rang; K.box = w.box; K.ziel = w.ziel; }
  }
}
