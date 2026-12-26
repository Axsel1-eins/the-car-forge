/* Boxenfunk ohne Browser, damit ihn Tests prüfen können.
   Funk: wählt den Satz aus, ordnet nach Wichtigkeit, hält Ruhezeiten ein und wiederholt sich nicht ständig.
   Ingenieur: schaut mehrmals je Sekunde auf das Rennen und meldet, was gerade wichtig ist. Er weiß nur, was auch in den Daten steht. */
import { FUNK, GRUND, REIFEN } from './funktexte.js';
const { min, max, abs, floor, round } = Math, komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
export const MENGEN = [['Aus', 9], ['Nur Wichtiges', 2], ['Normal', 1], ['Viel', 0]];

/* ---- Werte in Worten ---- jedes Mal als [deutsch, englisch] oder mit eigener Aussprache als [[Text, gesprochen], …] */
export const W = {
  platz: n => ['Platz ' + n, 'P' + n], name: s => { const x = String(s).trim().split(/\s+/).pop(); return [x, x]; }, runden: n => n === 1 ? ['eine Runde', 'one lap'] : [n + ' Runden', n + ' laps'], inRunden: n => n === 1 ? ['einer Runde', 'one lap'] : [n + ' Runden', n + ' laps'],
  luft: s => { const v = s < 10 ? max(.1, round(s * 10) / 10) : round(s); return s < 10 ? [v === 1 ? 'eine Sekunde' : komma(v) + ' Sekunden', v === 1 ? 'one second' : v.toFixed(1) + ' seconds'] : [v + ' Sekunden', v + ' seconds']; },
  zeit: t => { const z = round(t * 10), m = floor(z / 600), s = floor(z % 600 / 10), d = z % 10, ss = String(s).padStart(2, '0'); return [[`${m}:${ss},${d}`, m ? `${m} ${s < 10 ? 'null ' : ''}${s} Komma ${d}` : `${s} Komma ${d}`], [`${m}:${ss}.${d}`, m ? `${m} ${s < 10 ? 'oh ' : ''}${s} point ${d}` : `${s} point ${d}`]]; },
  reifen: m => [REIFEN.de[m].replace(/^./, c => c.toUpperCase()), REIFEN.en[m].replace(/^./, c => c.toUpperCase())], zahl: (v, n = 0) => [komma(v, n), v.toFixed(n)], dauer: s => { if (s < 50) { const v = max(10, round(s / 10) * 10); return [v + ' Sekunden', v + ' seconds']; } const m = max(1, round(s / 60)); return m === 1 ? ['einer Minute', 'one minute'] : [m + ' Minuten', m + ' minutes']; }, rest: s => { const m = round(s / 60); return s < 50 ? [round(s / 10) * 10 + ' Sekunden', round(s / 10) * 10 + ' seconds'] : m === 1 ? ['eine Minute', 'one minute'] : [m + ' Minuten', m + ' minutes']; },
  grund: g => { const k = Object.keys(GRUND).find(k => g.startsWith(k)), rest = k === 'Kollision' ? g.slice(k.length).replace(/^ mit /, '') : ''; return [g, k ? GRUND[k] + (rest ? ' with ' + rest : '') : 'rules breach']; }
};
const satz = (t, w, s, laut) => t.replace(/\{(\w)\}/g, (_, k) => { const x = w[k]?.[s]; return x === undefined ? '' : Array.isArray(x) ? x[laut ? 1 : 0] : x; });

export class Funk {
  /* merk: { Ereignis: [zuletzt benutzte Sätze] }, wird gespeichert, damit sich auch das nächste Rennen nicht gleich anhört */
  constructor({ menge = 2, zufall = Math.random, merk = {} } = {}) { this.menge = menge; this.zufall = zufall; this.merk = merk; this.neu(); }
  neu() { this.warte = []; this.jetzt = null; this.zuletzt = {}; this.ende = -99; this.t = 0; this.still = false; }
  get ab() { return this.still ? 2 : MENGEN[this.menge][1]; }
  /* werte: Objekt oder Funktion. Eine Funktion wird erst beim Sprechen gefragt und darf null liefern: Dann stimmt die Meldung nicht mehr und fällt weg */
  ruf(name, werte = {}, o = {}) {
    const E = FUNK[name]; if (!E) throw new Error('Funk kennt nicht: ' + name); const [prio, ruhe, frist] = E; if (prio < this.ab || this.menge === 0) return false; const faktor = this.menge === 3 && prio < 2 ? .7 : 1; if (this.t - (this.zuletzt[name] ?? -1e9) < ruhe * faktor && !o.immer) return false; if (this.warte.some(x => x.name === name)) return false;
    if (prio >= 2) this.warte = this.warte.filter(x => !(o.statt || []).includes(x.name)); this.warte.push({ name, prio, werte, seit: this.t, bis: this.t + (o.frist ?? frist) }); return true;
  }
  weg(...namen) { this.warte = this.warte.filter(x => !namen.includes(x.name)); }
  /* Liefert die Meldung, die jetzt gesprochen werden soll, oder null. ruhig: gerade Strecke, der Fahrer hat ein Ohr frei */
  takt(t, ruhig = true) {
    this.t = t; this.warte = this.warte.filter(x => x.bis > t); const J = this.jetzt; if (J && t > J.bis) this.fertig(); if (!this.warte.length) return null; this.warte.sort((a, b) => b.prio - a.prio || a.seit - b.seit);
    while (this.warte.length) {
      const x = this.warte[0]; if (this.jetzt && !(x.prio === 3 && this.jetzt.prio < 3)) return null; const pause = t - this.ende; if (x.prio === 2 && pause < .7 || x.prio === 1 && pause < (this.menge === 3 ? 4 : 7) || x.prio === 0 && pause < (this.menge === 3 ? 14 : 24)) return null; if (x.prio < 2 && !ruhig) return null;
      this.warte.shift(); const w = typeof x.werte === 'function' ? x.werte() : x.werte; if (!w) continue; const i = this.waehle(x.name), [de, en] = FUNK[x.name][3][i], gross = s => s.replace(/^./, c => c.toUpperCase()), m = { name: x.name, prio: x.prio, nr: i, t, unterbricht: !!this.jetzt, text: [gross(satz(de, w, 0, false)), gross(satz(en, w, 1, false))], laut: [satz(de, w, 0, true), satz(en, w, 1, true)] }; m.dauer = 1.1 + m.laut[0].length * .062; this.zuletzt[x.name] = t; this.jetzt = { prio: x.prio, bis: t + m.dauer + 4, m }; return m;
    }
    return null;
  }
  fertig(t = this.t) { this.jetzt = null; this.ende = t; }
  /* Ein Satz, der länger nicht dran war */
  waehle(name) { const n = FUNK[name][3].length, l = this.merk[name] ||= [], frei = [...Array(n).keys()].filter(i => !l.includes(i)), i = frei[floor(this.zufall() * frei.length)] ?? 0; l.push(i); while (l.length > max(1, floor(n * .6)) || l.length >= n) l.shift(); return i; }
}

const profil = r => max(0, 1 - r.ab / r.W.profil);
export class Ingenieur {
  constructor(funk) { this.f = funk; this.R = null; }
  frisch(R, w, t = 0) { this.R = R; this.w = w; const f = this.f; f.neu(); f.t = t; Object.assign(this, { phase: '', platz0: w ? w.rang : 0, lage: null, rang: null, rangT: 0, sc: '', strafen: w?.strafen.length || 0, warn: w?.warnung || 0, zurueck: null, regnet: R ? R.regnet : false, ausW: new Set(), schnellster: -1, runde: -9, zeiten: w?.zeiten.length || 0, alt: {}, luftAlt: {}, druckT: 0, dranT: 0, heil: [1, 1, 1], bruch: 0, defekt: false, box: 0, wunsch: null, ziel: false, heissT: 0, stehT: 0, stopp: 0, start: null, kaltT: 0, regenT: 0, halb: false, rund: 0, stoss: 0, stossT: -9, restG: 0, lauf: '', spritT: 0, knapp: false, gelb: false, folge: w ? this.namen(R) : [], beste: null, zuvor: {}, satzR: -1 }); }
  namen(R) { return R.reihe.map(w => w.i); }
  /* Mehrmals je Sekunde. x: { ruhig, blau, wunschMenge, sprit: { reicht, noch }, weiter: so viele kommen ins nächste Qualifying } */
  schau(R, w, x = {}, dt = .2) {
    const f = this.f, t = R.t; if (R !== this.R || w !== this.w) this.frisch(R, w, t); if (t < f.t - .05) { this.spult(R, w); } f.t = t; if (w.garage) { this.lauf = ''; this.zeiten = w.zeiten.length; return; }
    if (R.art === 'rennen') this.rennen(R, w, x, dt); else this.sitzung(R, w, x, dt); this.auto(R, w, x, dt); this.wetter(R, w); this.flaggen(R, w, x);
  }
  /* Nach dem Zurückspulen gilt der alte Stand nicht mehr: alles neu merken, nichts melden */
  spult(R, w) { const f = this.f, m = f.merk; const P = this.platz0; this.frisch(R, w, R.t); f.merk = m; this.platz0 = P; this.rang = w.rang; this.rangT = R.t; this.lage = R.lage; this.phase = R.phase; this.heil = [...w.a.heil]; this.bruch = w.a.bruch.filter(b => b).length; for (const o of R.wagen) if (o.aus) this.ausW.add(o.i); this.start = 1; this.runde = w.runde; this.schnellster = R.schnellste?.w ?? -1; }

  /* ---- Rennen ---- */
  rennen(R, w, x, dt) {
    const f = this.f, t = R.t, P = () => ({ p: W.platz(w.rang) }), rest = R.runden - w.runde - 1;
    if (R.phase !== this.phase) { const war = this.phase; this.phase = R.phase; if (R.phase === 'einfuehrung') f.ruf('einfuehrung'); if (R.phase === 'platz') { this.platz0 = w.rang; f.weg('einfuehrung'); f.ruf(war === 'rot' || R.neu ? 'neustart' : R.nass ? 'vorStartNass' : 'vorStart', P); } if (R.phase === 'rot') f.ruf('rot'); if (R.phase === 'rennen') { this.start = null; f.weg('vorStart', 'vorStartNass', 'neustart'); this.rang = null; } }
    if (w.aus) { if (!this.ziel) { this.ziel = true; f.warte = []; f.ruf('aus'); } return; }
    if (w.ziel !== null) { if (!this.ziel) { this.ziel = true; f.warte = []; const p = w.rang; f.ruf(p === 1 ? 'sieg' : p <= 3 ? 'podium' : p <= 10 && p <= R.wagen.length * .6 ? 'punkte' : 'ziel', P, { frist: 25 }); } return; }
    if (R.phase !== 'rennen' && R.phase !== 'ziel') return; const seit = t - R.gruen;
    if (this.start === null) { if (seit < 11) return; this.start = seit; this.rang = w.rang; this.rangT = t; this.folge = this.namen(R); const d = this.platz0 - w.rang; if (R.lage === null && w.runde <= 0) f.ruf(d >= 2 ? 'startGut' : d <= -2 ? 'startSchlecht' : 'startOk', P); }
    /* Platzwechsel: erst melden, wenn er drei Sekunden hält */
    if (w.rang === this.rang || w.defekt) this.rangT = t; else if (t - this.rangT > 3) this.platzwechsel(R, w); if (w.box || R.lage !== null) { this.rangT = t; if (w.box) this.rang = w.rang; }
    /* Ausgeschiedene */
    for (const o of R.wagen) if (o.aus && !this.ausW.has(o.i)) { this.ausW.add(o.i); if (o === w) continue; const a = W.name(o.name); if (o.team === w.team) f.ruf('teamAus', { a }); else if (abs(o.rang - w.rang) <= 4 || o.rang < w.rang) f.ruf('gegnerAus', () => ({ a, ...P() })); }
    if (R.schnellste && R.schnellste.w !== this.schnellster) { this.schnellster = R.schnellste.w; if (this.schnellster === w.i && w.runde > 1) { f.weg('rundeGut'); f.ruf('schnellste', { z: W.zeit(R.schnellste.zeit) }); } }
    if (w.zeiten.length > this.zeiten) { const z = w.zeiten.at(-1); this.zeiten = w.zeiten.length; if (w.zeiten.length > 2 && z.gilt && !z.box && z.zeit <= w.beste + 1e-9 && this.schnellster !== w.i) f.ruf('rundeGut', { z: W.zeit(z.zeit) }); else if (w.zeiten.length > 3 && abs(z.zeit - w.zeiten.at(-2).zeit) < .35) f.ruf('lob'); }
    if (w.runde !== this.runde) { this.runde = w.runde; this.berichtet = false; if (w.runde > 0) { if (rest === 0) f.ruf('letzte', P, { statt: ['noch', 'vorn', 'hinten'] }); else if (R.runden >= 8 && !this.halb && w.runde >= R.runden / 2) { this.halb = true; f.ruf('halb', P); } else if (rest + 1 === 3 && R.runden > 4 || rest + 1 === 5 && R.runden > 11 || rest + 1 === 10 && R.runden > 20) f.ruf('noch', { r: W.runden(rest + 1) }); } if (R.regeln.zweiMischungen && w.saetze.every(m => m === w.saetze[0]) && w.saetze[0] < 5 && !R.nass && rest > 1 && rest < R.runden * .45 && !w.wunsch) f.ruf('pflicht'); if (w.drive) f.ruf('durchfahrt'); }
    this.boxen(R, w, rest); if (R.lage === null && !w.box && R.phase === 'rennen') { if (!this.berichtet && w.runde > 0 && (w.s / R.S.laenge) > .04) { this.berichtet = true; this.abstaende(R, w, rest); } this.zweikampf(R, w, dt); }
    if (x.sprit) { const S = x.sprit; if (S.reicht < S.noch - .05) { this.spritT += dt; if (this.spritT > 3 && f.ruf('spritKnapp')) this.knapp = true; } else { this.spritT = 0; if (this.knapp && S.reicht > S.noch + .05 && f.ruf('spritGut')) this.knapp = false; } }
  }
  platzwechsel(R, w) {
    const f = this.f, war = this.rang, jetzt = w.rang, vor = jetzt < war; this.rang = jetzt; this.rangT = R.t; const alt = this.folge, neu = this.namen(R), ich = w.i, davor = l => l.slice(0, l.indexOf(ich)); const wer = vor ? davor(alt).filter(i => !davor(neu).includes(i)) : davor(neu).filter(i => !davor(alt).includes(i)); this.folge = neu; const o = R.wagen[wer.at(-1)]; if (!o) return; const a = W.name(o.name), gilt = () => w.rang === jetzt ? { a, p: W.platz(jetzt) } : null;
    if (vor && jetzt === 1 && !o.aus) { f.weg('gewonnen', 'geschenkt'); f.ruf('fuehrung', gilt, { statt: ['vorn', 'dran'] }); } else if (vor) { if (o.aus) return; f.ruf(o.box ? 'geschenkt' : 'gewonnen', gilt); } else if (!o.box) f.ruf('verloren', gilt); this.luftAlt = {};
  }
  /* Einmal je Runde: der Nachbar, der gerade wichtiger ist, und ob der Abstand schrumpft */
  abstaende(R, w, rest) {
    const f = this.f, v = R.reihe[w.rang - 2], h = R.reihe[w.rang], ok = o => o && !o.aus && !o.box && o.ziel === null, lv = ok(v) && w.luft > 0 ? w.luft : null, lh = ok(h) && h.luft > 0 ? h.luft : null, A = this.luftAlt, dv = lv !== null && A[v.i] !== undefined ? lv - A[v.i] : null, dh = lh !== null && A['h' + h.i] !== undefined ? lh - A['h' + h.i] : null; this.luftAlt = {}; if (lv !== null) this.luftAlt[v.i] = lv; if (lh !== null) this.luftAlt['h' + h.i] = lh;
    const vorne = () => { const l = w.luft; return R.reihe[w.rang - 2] === v && l > 0 && ok(v) ? { a: W.name(v.name), l: W.luft(l) } : null; }, hinten = () => R.reihe[w.rang] === h && h.luft > 0 && ok(h) ? { a: W.name(h.name), l: W.luft(h.luft) } : null; const nachVorn = lv !== null && lv < 20 && (lh === null || lh > lv * 1.4 || lh > 20 || this.runde % 2 === 0);
    if (nachVorn) { if (dv !== null && dv < -.35 && lv > 1.2 && lv / -dv <= rest) f.ruf('einholen', () => vorne() && { ...vorne(), r: W.inRunden(max(1, Math.ceil(lv / -dv))) }); else f.ruf(dv === null || abs(dv) < .2 ? 'vorn' : dv < 0 ? 'vornNah' : 'vornWeg', vorne); } else if (lh !== null && lh < 20) f.ruf(dh === null || abs(dh) < .2 ? 'hinten' : dh < 0 ? 'hintenNah' : 'hintenWeg', hinten); else { const m = R.wagen.find(o => o !== w && o.team === w.team && !o.aus); if (m) f.ruf('team', () => ({ a: W.name(m.name), p: W.platz(m.rang) })); }
  }
  /* Über denselben Gegner nicht alle paar Kurven dasselbe sagen */
  schon(k, t) { return t - (this.zuvor[k] ?? -1e9) < 170; }
  merke(k, t, ja) { if (ja) this.zuvor[k] = t; }
  zweikampf(R, w, dt) {
    const f = this.f, v = R.reihe[w.rang - 2], h = R.reihe[w.rang], nah = o => o && !o.aus && !o.box && o.ziel === null; if (R.t - R.gruen < 20) return;
    if (nah(h) && h.luft > 0 && h.luft < .8) { this.druckT += dt; if (this.druckT > 4 && !this.schon('h' + h.i, R.t)) this.merke('h' + h.i, R.t, f.ruf('druck', () => R.reihe[w.rang] === h && h.luft > 0 && h.luft < 1.1 ? { a: W.name(h.name) } : null)); } else this.druckT = 0;
    if (nah(v) && w.luft > 0 && w.luft < .8) { this.dranT += dt; if (this.dranT > 4 && !this.schon('v' + v.i, R.t)) this.merke('v' + v.i, R.t, f.ruf('dran', () => R.reihe[w.rang - 2] === v && w.luft > 0 && w.luft < 1.1 ? { a: W.name(v.name) } : null)); } else this.dranT = 0; if (w.ueber && R.ueberAb && !R.nass && w.F.darf) f.ruf('hilfeDa', () => w.F.darf ? {} : null);
  }
  boxen(R, w, rest) {
    const f = this.f, m = w.wunsch?.mischung ?? null; if (m !== this.wunsch) { if (m !== null) { f.weg('boxNein', 'boxOk'); f.ruf('boxOk', () => w.wunsch ? { t: W.reifen(w.wunsch.mischung) } : null, { immer: true, statt: ['ratSlick', 'ratInter', 'ratRegen', 'reifenFertig', 'scBox'] }); } else if (!w.box) { f.weg('boxOk'); f.ruf('boxNein'); } this.wunsch = m; }
    const r = R.S.rel(w.s); if (w.wunsch && !w.box && r > -1000 && r < -700) f.ruf('boxJetzt', () => w.wunsch && !w.aus ? {} : null, { statt: ['vorn', 'hinten'] });
    if (w.box === 2 && w.arbeit) this.arbeit = { ...w.arbeit }; if (w.box === 3 && this.box === 2 && this.arbeit) { const s = this.arbeit.zeit - (this.arbeit.strafe || 0); if (s > 1) f.ruf(s < 3.6 ? 'boxFertig' : 'boxLang', { n: W.zahl(s, 1) }); this.arbeit = null; this.stopp = R.t; } if (w.box) this.berichtet = true; if (!w.box && this.box === 3) { f.ruf('boxRaus', () => ({ p: W.platz(w.rang) })); this.rang = w.rang; this.rangT = R.t; this.folge = this.namen(R); this.luftAlt = {}; } this.box = w.box;
  }

  /* ---- Training und Qualifying ---- */
  sitzung(R, w, x, dt) {
    const f = this.f, t = R.t, P = () => ({ p: W.platz(w.rang) }), rest = R.dauer - t; if (this.phase !== 'offen') { this.phase = 'offen'; this.zeiten = w.zeiten.length; this.beste = w.beste; }
    const lauf = w.lauf?.art || ''; if (lauf !== this.lauf) { if (lauf === 'aus') f.ruf('raus'); if (lauf === 'schnell' && w.gilt) f.ruf('schnell'); this.lauf = lauf; }
    if (w.zeiten.length > this.zeiten) { const z = w.zeiten.at(-1), besser = z.gilt && (this.beste === null || z.zeit < this.beste - 1e-9), draussen = x.weiter && w.rang > x.weiter; this.zeiten = w.zeiten.length; if (!z.gilt) f.ruf('qWeg'); else { const v = () => ({ z: W.zeit(z.zeit), p: W.platz(w.rang) }); f.ruf(besser ? draussen ? 'qRaus' : w.rang === 1 && R.wagen.length > 1 ? 'qPole' : 'qZeit' : 'qLangsamer', v); } this.beste = w.beste; }
    for (const [k, s] of [[1, 180], [2, 60]]) if (rest < s && rest > s - 8 && this.restG < k) { this.restG = k; if (s === 180) f.ruf('qRest', () => ({ n: W.rest(R.dauer - R.t) })); else if (rest > 5) f.ruf(lauf === 'aus' ? 'qLetzte' : 'qRest', () => ({ n: W.rest(R.dauer - R.t) })); } if (w.ziel !== null && !this.ziel) { this.ziel = true; f.ruf('qEnde', P); }
    if (lauf === 'aus' || lauf === 'schnell') { const l = R.S.laenge; let d0 = 1e9, v = null; for (const o of R.wagen) { if (o === w || !R.faehrt(o) || o.box || o.lauf?.art === 'schnell') continue; let d = o.s - w.s; if (d < 0) d += l; if (d < d0) { d0 = d; v = o; } } const s = d0 / max(20, w.a.vor); if (v && s < 3 && lauf === 'schnell' && w.a.vor > 40) f.ruf('verkehr', () => ({ a: W.name(v.name), l: W.luft(s) })); }
    if (x.blau && lauf !== 'schnell') { const v = R.wagen.find(o => o !== w && o.lauf?.art === 'schnell' && R.faehrt(o) && (w.s - o.s + R.S.laenge) % R.S.laenge < 90); if (v) f.ruf('platzMachen', { a: W.name(v.name) }); }
  }

  /* ---- Auto und Reifen ---- */
  auto(R, w, x, dt) {
    const f = this.f, a = w.a, t = R.t; if (a.heil[0] < 1 && this.heil[0] === 1) f.ruf('schadenVorn'); if (a.heil[2] < 1 && this.heil[2] === 1) f.ruf('schadenHeck'); if (a.heil[1] < 1 && this.heil[1] === 1) f.ruf('schadenBoden'); const b = a.bruch.filter(b => b).length; if (b > this.bruch) f.ruf('schadenRad'); this.heil = [...a.heil]; this.bruch = b; if (w.defekt && !this.defekt) { this.defekt = true; f.ruf('defekt'); }
    if (w.auto || w.box || w.aus || w.ziel !== null) { this.stehT = this.heissT = 0; return; }
    this.stoss = max(this.stoss * .9, x.stoss || 0); if ((x.stoss || 0) > 5) this.stossT = t; if (this.stossT > 0 && t - this.stossT > 2.5) { this.stossT = -9; if (!a.kaputt) f.ruf('heil'); }
    if ((R.phase === 'rennen' || R.phase === 'offen') && t - (R.gruen || 0) > 8 && !w.defekt && !b && Math.abs(a.vor) < 3) { this.stehT += dt; if (this.stehT > 2.5) f.ruf('steht'); } else this.stehT = 0;
    const RR = a.raeder.map(r => r.reifen), m = RR[0].m; if (!m || R.lage === 'sc' || R.phase !== 'rennen' && R.phase !== 'offen') return; const T = RR.reduce((s, r) => s + r.To, 0) / 4, Tk = RR.reduce((s, r) => s + r.Tk, 0) / 4, haft = min(...RR.map(r => r.haft / m.haft)), p = min(...RR.map(profil)), rest = R.art === 'rennen' ? R.runden - w.runde - 1 : 9;
    if (T > m.fenster[1] + 12) { this.heissT += dt; if (this.heissT > 6) f.ruf('reifenHeiss', () => a.raeder.reduce((s, r) => s + r.reifen.To, 0) / 4 > m.fenster[1] + 6 ? {} : null); } else this.heissT = 0; const frisch = R.art === 'rennen' && this.stopp && t - this.stopp > 6 && t - this.stopp < 40; if (frisch && Tk < m.fenster[0] - 28 && a.vor > 30) f.ruf('reifenKalt');
    if (R.art === 'rennen' && w.alter > 2 && !w.wunsch) { const S = w.stopps + '.' + (p < .22 || haft < .86 ? rest > 1 ? 'reifenFertig' : 'reifenHalten' : p < .5 && haft < .95 ? 'reifenAb' : ''); if (!S.endsWith('.') && !this.schon(S, t) && !(S.includes('Ab') && this.zuvor[S])) this.merke(S, t, f.ruf(S.slice(S.indexOf('.') + 1))); } if (a.antrieb.soc < a.d.antrieb.speicher * .07 && x.angriff) f.ruf('akku');
  }

  /* ---- Wetter ---- */
  wetter(R, w) {
    const f = this.f, V = R.wetter, t = R.t; if (!V || w.ziel !== null || w.aus || R.phase === 'platz' || R.phase === 'ampel') return; if (R.regnet !== this.regnet) { this.regnet = R.regnet; if (R.phase === 'rennen' || R.phase === 'offen') f.ruf(R.regnet ? 'regenJetzt' : 'regenEnde', {}, { statt: ['regenKommt'] }); }
    if (!R.regnet && t - this.regenT > 5 && t - (R.gruen || 0) > 15) { this.regenT = t; const n = V.vorschau(t, 4).find(([, r, s]) => r > .55 && s > 1); if (n && n[0] > 15) { const da = t + n[0]; f.ruf('regenKommt', () => R.regnet || da - R.t < 12 ? null : { n: W.dauer(da - R.t) }); } }
  }
  /* Rat der Box: 0 Slicks, 1 Intermediates, 2 Regenreifen */
  rat(a, w) { return this.f.ruf(['ratSlick', 'ratInter', 'ratRegen'][a], () => w.wunsch || w.box || w.ziel !== null ? null : {}, { statt: ['regenKommt', 'vorn', 'hinten'] }); }

  /* ---- Flaggen und Strafen ---- */
  flaggen(R, w, x) {
    const f = this.f; if (w.aus || w.ziel !== null) return; if (R.lage !== this.lage) { const war = this.lage; this.lage = R.lage; this.sc = ''; if (R.lage) f.weg('vorn', 'vornNah', 'vornWeg', 'hinten', 'hintenNah', 'hintenWeg', 'druck', 'dran', 'einholen', 'hilfeDa', 'gelb'); if (R.lage === 'sc') { f.ruf('sc'); if (R.art === 'rennen' && w.alter > 2 && R.runden - w.runde > 3 && !w.wunsch) f.ruf('scBox', () => R.lage === 'sc' && !w.wunsch && !w.box ? {} : null); } if (R.lage === 'vsc') f.ruf('vsc'); if (!R.lage && war && R.phase === 'rennen') { f.weg('scHeim', 'vscEnde', 'scBox'); f.ruf('gruen'); this.rang = w.rang; this.rangT = R.t; this.folge = this.namen(R); } }
    if (R.lage === 'sc' && (R.sc?.phase === 'heim' || R.rest) && this.sc !== 'heim') { this.sc = 'heim'; f.ruf('scHeim', {}, { statt: ['scBox'] }); } if (R.lage === 'vsc' && R.ende && this.sc !== 'heim') { this.sc = 'heim'; f.ruf('vscEnde'); }
    const g = R.lage === null && !!R.gelbBei(w.s, 600); if (g && !this.gelb && !w.box) f.ruf('gelb', () => R.gelbBei(w.s, 600) ? {} : null); this.gelb = g; if (x.blau && R.art === 'rennen') f.ruf('blau');
    if (w.strafen.length > this.strafen) { const s = w.strafen.at(-1); this.strafen = w.strafen.length; if (s.art === 'durchfahrt') f.ruf('durchfahrt'); else f.ruf('strafe', { n: W.zahl(s.art), g: W.grund(s.grund) }, { statt: ['grenzen', 'grenzenLetzte'] }); } if (w.warnung > this.warn) f.ruf(w.warnung >= 3 ? 'grenzenLetzte' : 'grenzen', { n: W.zahl(w.warnung) }); this.warn = w.warnung;
    if (w.zurueck && w.zurueck !== this.zurueck) { const Z = w.zurueck; f.ruf('platzZurueck', () => w.zurueck === Z ? { a: W.name(R.wagen[Z.w].name) } : null); } this.zurueck = w.zurueck;
  }

  /* ---- Testfahrt und Zeitfahren ---- z: { zeit, gilt, beste: Bestzeit davor oder null } */
  frei(z) { if (!z.gilt) this.f.ruf('qWeg'); else if (z.beste === null || z.zeit < z.beste) this.f.ruf('fBest', { z: W.zeit(z.zeit) }); else { const d = z.zeit - z.beste; this.f.ruf(d < 1.2 ? 'fNah' : 'fLangsam', { z: W.zeit(z.zeit), l: W.luft(d) }); } }

  /* ---- Der Fahrer fragt ---- */
  frag(was, x = {}) {
    const f = this.f, R = this.R, w = this.w, ja = (n, v) => f.ruf(n, v, { immer: true }); if (was === 'probe') return ja('probe'); if (was === 'still') { f.still = !f.still; return ja(f.still ? 'still' : 'redeWieder'); } if (was === 'wetter') { const V = x.W || R?.wetter; if (!V) return ja('aTrocken'); const t = x.t ?? R.t, r = V.regen(t), L = V.vorschau(t, 6); if (r > .1) { const b = L.find(l => l[2] < .3); return b ? ja('aBesser', { n: W.dauer(b[0]) }) : ja('aRegen', { n: W.dauer(L[2][0]) }); } const k = L.find(l => l[1] > .5 && l[2] > .8); return k ? ja('regenKommt', { n: W.dauer(k[0]) }) : ja('aTrocken'); }
    const a = x.auto || w?.a; if (!a) return false; if (was === 'reifen') { const P = a.raeder.map(r => r.reifen); return P[0].m ? ja('aReifen', { n: W.zahl(min(...P.map(profil)) * 100), g: W.zahl(P.reduce((s, r) => s + r.Tk, 0) / 4) }) : ja('aHeil'); } if (was === 'auto') return ja(a.kaputt ? 'aKaputt' : 'aHeil'); if (was === 'lage' && R && w) { const o = R.reihe[w.rang - 2], h = R.reihe[w.rang]; if (R.art !== 'rennen') return w.beste === null ? ja('qRest', { n: W.rest(max(10, R.dauer - R.t)) }) : ja('qZeit', { z: W.zeit(w.beste), p: W.platz(w.rang) }); return o && w.luft > 0 ? ja('aLage', { p: W.platz(w.rang), a: W.name(o.name), l: W.luft(w.luft) }) : h && h.luft > 0 ? ja('aLageVorn', { p: W.platz(1), a: W.name(h.name), l: W.luft(h.luft) }) : ja('halb', { p: W.platz(w.rang) }); } if (was === 'sprit') { const v = x.verbrauch || 1.1; return ja('aSprit', { r: W.runden(floor(a.antrieb.sprit / v)) }); } return false;
  }
}
/* Gerade Strecke? Dann hat der Fahrer ein Ohr frei: kaum Lenkung, nicht auf der Bremse */
export const ruhigIm = a => a.vor < 12 || abs(a.e?.lenk ?? 0) < .22 && (a.e?.bremse ?? 0) < .1;
