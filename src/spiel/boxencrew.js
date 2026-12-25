/* Boxencrew: die Seiten „Setup“ und „Renningenieur“. Jede Änderung wird sofort mit der echten Physik nachgefahren (messfahrt.js), im Hintergrund und ohne Bild.
   Ein Stand der Einstellungen: { setup, winkel: [vorne, hinten], sturz, spur, mischung, druckV, druckH } */
import { el, text, zahl, komma, plus, kopf, satz, regler, wahl, knopf } from './bausteine.js'; import { messe } from './rechnen.js';
import { MISCHUNGEN } from '../kern/daten.js'; import { REGLER, SETUPS, grundSetup, klemmeSetup } from '../kern/setup.js'; import { STURZ } from '../kern/regeln.js'; import { befund, wende, inWorten, PROBEN, NERVOES } from '../kern/ingenieur.js';
const $ = s => document.querySelector(s), { min, max, abs, round } = Math, kopie = n => structuredClone(n), gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b), mittel = L => L.reduce((a, b) => a + b, 0) / L.length, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
const NAMEN = MISCHUNGEN.map(m => m.name);
export const balanceWort = b => b < .03 ? 'Heck bricht leicht aus' : b < NERVOES ? 'Heck ist sehr lebendig' : b < .24 ? 'ausgewogen' : b < .34 ? 'schiebt leicht, gutmütig' : 'schiebt über die Vorderräder';
/* Gemeinsam: einen Stand vermessen */
class Seite {
  constructor(o) { this.o = o; this.offen = false; this.frage = 0; }
  async messung(n) { const o = this.o, f = await o.feldFuer(n.winkel); return messe(o.wagen(n, f), o.reifenwahl(n), o.kennung(n)); }
  fehler(f) { this.o.merke('Messfahrt: ' + (f.stack || f)); }
}

/* ---- Setup ---- */
const GRUPPEN = [['fertig', 'Fertige'], ['fluegel', 'Flügel'], ['fahrwerk', 'Fahrwerk'], ['raeder', 'Räder'], ['antrieb', 'Antrieb']];
export class Setupseite extends Seite {
  constructor(o) { super(o); this.gruppe = 'fertig'; }
  auf() { this.offen = true; this.war = this.o.jetzt(); this.n = kopie(this.war); this.M = this.M0 = null; this.grenzen = this.o.winkelgrenzen(); this.bauen(); this.messen(); }
  zu() { this.offen = false; this.frage++; clearTimeout(this.spaeter); }
  aendere(f) { f(this.n); this.knopf(); clearTimeout(this.spaeter); this.spaeter = setTimeout(() => this.messen(), 160); }
  async messen() {
    const nr = ++this.frage, s = $('#suStand'); s.textContent = 'fährt Probe …'; try { const [a, b] = await Promise.all([this.messung(this.war), this.messung(kopie(this.n))]); if (nr !== this.frage) return; this.M0 = a; this.M = b; this.zeigen(); s.textContent = ''; } catch (f) { if (nr === this.frage) s.textContent = 'Messen geht hier nicht'; this.fehler(f); }
  }
  bauen() {
    const c = $('#cSetup'), r = el('div', 'wreiter'); for (const [k, n] of GRUPPEN) { const b = knopf(n, () => { this.gruppe = k; this.bauen(); c.scrollTop = 0; }); b.setAttribute('aria-pressed', k === this.gruppe); r.append(b); } this.werte = el('div', 'suwerte'); $('#suOben').replaceChildren(this.werte, r); c.replaceChildren(...this['g_' + this.gruppe]()); this.knopf(); this.zeigen();
  }
  zeile(r) { return regler(r.name, r.von, r.bis, r.st, this.n.setup[r.k], v => `${komma(v, r.st < 1 ? 1 : 0)} ${r.e}${v > r.ab + 1e-9 ? '. ' + r.mehr : v < r.ab - 1e-9 ? '. ' + r.weniger : ', Grundwert'}`, v => this.aendere(n => { n.setup[r.k] = v; })); }
  g_fertig() {
    const L = [satz('Ein guter Anfang. Danach kannst du in den anderen Reitern jeden Wert einzeln ändern.')], V = el('div', 'wstoffe'), st = this.o.stand; SETUPS.forEach(([n, w, s]) => { const S = klemmeSetup({ ...grundSetup(), ...s }), b = knopf('', () => { this.aendere(x => { x.setup = kopie(S); }); this.bauen(); }); b.append(text('b', '', n), text('small', '', w)); b.setAttribute('aria-pressed', gleich(S, this.n.setup)); V.append(b); }); L.push(V, kopf('Eigene Setups'));
    const liste = Array.isArray(st.setups) ? st.setups : []; if (!liste.length) L.push(satz('Noch keines gespeichert.')); liste.forEach((g, i) => { const z = el('div', 'zeile'); let sicher = false; z.append(text('span', '', String(g.n)), knopf('Laden', () => { this.aendere(x => { this.o.leseStand(x, g.w); }); this.bauen(); }), knopf('Löschen', e => { if (!sicher) { sicher = true; e.target.textContent = 'Wirklich?'; return; } liste.splice(i, 1); st.setups = liste; this.o.sichern(); this.bauen(); })); L.push(z); });
    const z = el('div', 'zeile'), name = el('input'); name.type = 'text'; name.maxLength = 30; name.placeholder = 'Name'; name.setAttribute('aria-label', 'Name des Setups'); z.append(name, knopf('Speichern', () => { const n = name.value.trim() || 'Setup ' + (liste.length + 1), g = { n, w: kopie(this.n) }, i = liste.findIndex(x => x.n === n); if (i < 0) liste.push(g); else liste[i] = g; st.setups = liste.slice(-30); this.o.sichern(); this.bauen(); })); L.push(z); return L;
  }
  g_fluegel() {
    const G = this.grenzen, R = (i, name, art) => regler(name, ...G[i], .5, klemm(this.n.winkel[i], ...G[i]), v => (v ? `${plus(v)} Grad, ${v > 0 ? 'steiler: mehr' : 'flacher: weniger'} Abtrieb ${art}` : 'Grundstellung') + (v >= G[i][1] && this.o.set.regeln ? '. Mehr passt nicht in den erlaubten Kasten' : ''), v => this.aendere(n => { n.winkel[i] = v; }));
    return [satz('Steile Klappen drücken das Auto auf die Straße und bremsen auf der Geraden. Der Frontflügel verschiebt außerdem die Balance nach vorne.'), R(0, 'Frontflügel', 'vorne'), R(1, 'Heckflügel', 'hinten'), satz('Nach jeder Änderung wird die Luft neu gerechnet, das dauert ein paar Sekunden.'), ...REGLER.filter(r => r.k.startsWith('hoehe')).map(r => this.zeile(r))];
  }
  g_fahrwerk() { return [satz('Federn und Stabilisatoren verteilen die Last auf die vier Räder. Die Achse, die härter abgestützt ist, verliert in der Kurve eher den Halt.'), ...REGLER.filter(r => r.g === 'fahrwerk' && !r.k.startsWith('hoehe')).map(r => this.zeile(r))]; }
  g_raeder() {
    const frei = !this.o.set.regeln, grad = v => komma(v, 2) + ' Grad', R = (k, i, name, a, b, st, zeig) => regler(name, a, b, st, this.n[k][i], zeig, v => this.aendere(n => { n[k][i] = v; })), D = (k, name, a) => regler(name, a, a + .4, .02, this.n[k], v => komma(v, 2) + ' bar' + (v <= a ? ', Mindestdruck' : ''), v => this.aendere(n => { n[k] = v; })), spur = v => komma(v, 2) + ' Grad' + (abs(v) < .01 ? ', gerade' : v < 0 ? ', vorne auseinander: lenkt schneller ein' : ', vorne zusammen: läuft ruhiger geradeaus');
    return [kopf('Reifendruck'), satz('Wenig Druck haftet besser, viel Druck rollt leichter und reagiert schneller.'), D('druckV', 'Vorne', 1.72), D('druckH', 'Hinten', 1.65), kopf('Sturz'), satz('Oben nach innen geneigt haften die Räder in Kurven besser, beim Bremsen und Beschleunigen etwas schlechter.'), R('sturz', 0, 'Vorne', frei ? -4.5 : STURZ[0], 0, .05, grad), R('sturz', 1, 'Hinten', frei ? -3.5 : STURZ[1], 0, .05, grad), kopf('Spur'), R('spur', 0, 'Vorne', -.6, .6, .05, spur), R('spur', 1, 'Hinten', -.6, .6, .05, spur)];
  }
  g_antrieb() { return REGLER.filter(r => r.g === 'antrieb').map(r => this.zeile(r)); }
  knopf() { const b = $('[data-geh=suEin]'), gl = gleich(this.n, this.war); if (this.baut) return; b.disabled = gl; b.textContent = gl ? 'So fährt dein Auto' : 'Übernehmen'; $('[data-geh=heim].suZu').textContent = gl ? 'Fertig' : 'Verwerfen'; }
  zeigen() { zeigeWerte(this.werte, this.M, this.M0); }
  async einbauen() { if (this.baut || gleich(this.n, this.war)) return; this.baut = true; const b = $('[data-geh=suEin]'); b.disabled = true; b.textContent = 'Wird eingestellt …'; try { await this.o.anwenden(this.n, p => { b.textContent = `Wird eingestellt: ${p} %`; }); this.baut = false; this.o.fertig(); } catch (f) { this.fehler(f); this.baut = false; $('#suStand').textContent = 'Das hat nicht geklappt'; this.knopf(); } }
}
/* Sechs Messwerte und die Balance, jeweils mit dem Unterschied zum Auto, wie es jetzt ist */
function zeigeWerte(z, M, M0) {
  if (!z) return; const d = (a, b, n, e, gutMehr) => { if (!M || abs(a - b) < .5 * 10 ** -n) return ''; return `<em class="${a > b === gutMehr ? 'gut' : 'schlecht'}">${plus(a - b, n)} ${e}</em>`; }, k = (n, v, e, x) => `<div><small>${n}</small><b>${v}${e ? ` <i>${e}</i>` : ''}</b>${x}</div>`; if (!M) { z.innerHTML = `<div class="kacheln sechs">${['Langsame Kurven', 'Schnelle Kurven', 'Bremsweg', 'Höchsttempo', 'Unter dem Auto', 'Runde'].map(n => k(n, '…', '', '')).join('')}</div>`; return; }
  const q = (X, a, b) => mittel(X.quer.slice(a, b)), dt = M.runde - M0.runde, b = mittel(M.balance), b0 = mittel(M0.balance), ort = v => klemm((v + .1) / .6, .02, .98) * 100;
  z.innerHTML = `<div class="kacheln sechs">${k('Langsame Kurven', komma(q(M, 0, 2), 2), 'g', d(q(M, 0, 2), q(M0, 0, 2), 2, 'g', true))}${k('Schnelle Kurven', komma(q(M, 2, 4), 2), 'g', d(q(M, 2, 4), q(M0, 2, 4), 2, 'g', true))}${k('Bremsweg', komma(M.bremsweg, 0), 'm', d(M.bremsweg, M0.bremsweg, 1, 'm', false))}${k('Höchsttempo', komma(M.spitze, 0), 'km/h', d(M.spitze, M0.spitze, 1, 'km/h', true))}${k('Unter dem Auto', M.tief < .0005 ? 'schleift' : komma(M.tief * 1000, 0), M.tief < .0005 ? '' : 'mm', d(M.tief * 1000, M0.tief * 1000, 0, 'mm', true))}${k('Runde', abs(dt) < .005 ? 'wie jetzt' : plus(dt, 2), abs(dt) < .005 ? '' : 's', abs(dt) < .005 ? '' : `<em class="${dt < 0 ? 'gut' : 'schlecht'}">${dt < 0 ? 'schneller' : 'langsamer'}</em>`)}</div><div class="subalance" role="img" aria-label="Balance: ${balanceWort(b)}"><span>Heck leicht</span><div>${abs(b - b0) > .005 ? `<i class="alt" style="left:${ort(b0)}%"></i>` : ''}<i style="left:${ort(b)}%"></i></div><span>schiebt</span></div><p class="kwort">Balance: ${balanceWort(b)}. Alles nachgefahren auf einer Testfläche, die Runde ist daraus gerechnet.</p>`;
}

/* ---- Renningenieur ---- */
const wirkung = (M, A) => { const L = [], q = (X, a, b) => mittel(X.quer.slice(a, b)), t = M.runde - A.runde, z = (v, g, n, e, w) => { if (abs(v) >= g) L.push([`${w} ${plus(v, n)} ${e}`]); }; if (abs(t) >= .005) L.push([`${komma(abs(t), 2)} s je Runde ${t < 0 ? 'schneller' : 'langsamer'}`, t < 0 ? 'gut' : 'schlecht']); z(q(M, 0, 2) - q(A, 0, 2), .008, 2, 'g', 'langsame Kurven'); z(q(M, 2, 4) - q(A, 2, 4), .008, 2, 'g', 'schnelle Kurven'); z(M.bremsweg - A.bremsweg, .3, 1, 'm', 'Bremsweg'); z(M.spitze - A.spitze, .5, 0, 'km/h', 'Höchsttempo'); const b = mittel(M.balance) - mittel(A.balance); if (abs(b) > .006) L.push([b < 0 ? 'lenkt williger ein' : 'Heck liegt ruhiger']); if (abs(M.tief - A.tief) > .0009) L.push([`${plus((M.tief - A.tief) * 1000, 0)} mm unter dem Auto`]); return L.length ? L : [['kaum messbar']]; };
export class Ingenieurseite extends Seite {
  auf() { this.offen = true; this.bauen(); }
  zu() { this.offen = false; this.frage++; }
  bauen() {
    const c = $('#cIng'), r = this.o.letzteRunde, L = [], n = this.o.jetzt(); this.n = n; const nr = ++this.frage;
    if (!r) L.push(satz('Fahr eine ganze Runde. Danach sage ich dir hier, wo Zeit liegen bleibt und was du ändern kannst.')); else {
      const B = befund(r, { setup: this.o.zeitfahren ? n.setup : null }).slice(0, 5); L.push(satz(`Letzte Runde: ${this.o.zeit(r.zeit)}${r.gilt ? '' : ', zählt nicht'}. Spitze ${zahl(r.spitze)} km/h.`)); if (this.neu) L.push(satz(this.neu, 'achtung')); if (!B.length) L.push(satz('Das war sauber: Beide Achsen arbeiten gleich stark, die Reifen sind im richtigen Bereich. Unten kann ich noch Feinheiten suchen.')); for (const b of B) L.push(this.karte(b, n, nr));
    }
    L.push(kopf('Was geht noch?')); const p = satz(`Ich probiere ${PROBEN.length} kleine Änderungen auf der Testfläche aus und zeige dir die besten.`), mk = el('div', 'knoepfe'), los = knopf('Durchrechnen', () => this.suchen(los, ziel, nr)), ziel = el('div'); mk.append(los); L.push(p, mk, ziel); c.replaceChildren(...L);
  }
  karte(b, n, nr) {
    const k = el('article', 'rat'); k.append(text('b', '', b.titel), satz(b.text)); if (!b.rat.length) return k; const z = el('div', 'ratzeile'), w = satz('Ich rechne nach …', 'kwort'); z.append(w); k.append(z); const G = this.o.winkelgrenzen();
    (async () => { try { const A = await this.messung(n), V = b.rat.map(r => wende(n, r, G)).filter(Boolean); if (nr !== this.frage) return; if (!V.length) { w.textContent = 'Hier ist schon alles bis zum Anschlag eingestellt.'; return; } const E = await Promise.all(V.map(async v => ({ v, M: await this.messung(v) }))); if (nr !== this.frage) return; z.replaceChildren(...E.slice(0, 2).map((e, i) => this.vorschlag(n, e, A, i ? 'Oder: ' : ''))); } catch (f) { this.fehler(f); w.textContent = 'Nachrechnen hat nicht geklappt.'; } })(); return k;
  }
  vorschlag(n, { v, M }, A, davor = '') { const d = el('div', 'vorschlag'), t = el('div'), w = el('div', 'wirkung'); t.append(text('span', '', davor + inWorten(n, v, NAMEN).join(', ')), w); for (const [s, k] of wirkung(M, A)) w.append(text('small', k || '', s)); const b = knopf('Übernehmen', async () => { b.disabled = true; b.textContent = 'Moment …'; try { await this.o.anwenden(v); this.neu = 'Eingebaut: ' + inWorten(n, v, NAMEN).join(', ') + '. Fahr eine Runde und vergleich.'; if (this.offen) { this.bauen(); $('#cIng').scrollTop = 0; } } catch (f) { this.fehler(f); b.textContent = 'Fehler'; } }); d.append(t, b); return d; }
  async suchen(los, ziel, nr) {
    const n = this.n, G = this.o.winkelgrenzen(); los.disabled = true; let fertig = 0; try { const A = await this.messung(n), V = PROBEN.map(p => wende(n, p, G)).filter(Boolean), E = await Promise.all(V.map(async v => { const M = await this.messung(v); fertig++; if (nr === this.frage) los.textContent = `${fertig} von ${V.length}`; return { v, M }; })); if (nr !== this.frage) return;
      const gut = E.filter(({ M }) => M.runde < A.runde - .008 && min(...M.balance) > min(NERVOES, ...A.balance) && (M.tief > .002 || M.tief >= A.tief)).sort((a, b) => a.M.runde - b.M.runde).slice(0, 4); ziel.replaceChildren(...(gut.length ? gut.map(e => { const k = el('article', 'rat'); k.append(this.vorschlag(n, e, A)); return k; }) : [satz('Mit kleinen Schritten geht es nicht mehr schneller. Jetzt zählt, wie du fährst.')])); los.textContent = 'Noch einmal rechnen'; los.disabled = false; } catch (f) { this.fehler(f); los.textContent = 'Das hat nicht geklappt'; }
  }
}
