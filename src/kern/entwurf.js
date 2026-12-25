/* Umgang mit Entwürfen: Maßgrenzen, Prüfung, Unterschied zum Grundauto (so klein passt ein Auto in einen Link) und fertige Teile zum Auswählen */
import { klemm } from './mathe.js'; import { ENTWURF, blatt } from './form.js'; import { STOFFE, radmass } from './teile.js'; import { Aufhaengung, Tabelle, zahnstange, GRAD } from './lenker.js';
export const TEILE = ['vorn', 'heck', 'boden', 'lenkerV', 'lenkerH'];
const istStoff = v => typeof v === 'string' && Object.hasOwn(STOFFE, v), um = (b, d) => [b - d, b + d];

/* Grenzen für jede Zahl: um das Grundauto herum, so groß wie der Platz im Maßkasten. weg: Namen und Stellen bis zur Zahl */
export function grenze(weg) {
  const [teil, a, , , i] = weg, k = weg[weg.length - 1], b = weg.reduce((o, n) => o?.[n], ENTWURF); if (teil === 'ballast') return [-1.3, 1.3];
  if (a === 'blaetter') { const vorn = teil === 'vorn'; return { 0: [b, b], 1: vorn ? [b - .10, Math.min(1.275, b + .06)] : [Math.max(-.62, b - .06), Math.min(-.10, b + .06)], 2: vorn ? [Math.max(.095, b - .05), b + .06] : [b - .06, Math.min(.96, b + .05)], 3: [vorn ? .08 : .06, vorn ? .34 : .33], 4: [-.02, .16], 5: [.05, .16], 6: [0, .12] }[i]; }
  if (a === 'platte') return [um(b, .10), um(b, .10), um(b, .07), um(b, .02)][k];
  if (a === 'bau') return k === 'wand' ? [.0004, .008] : k === 'breit' ? [.02, .09] : k === 'dick' ? [.010, .036] : k === 'haut' ? [.0004, .003] : [.003, .03];
  if (teil === 'boden') return { diffusor: [.25, .85], hoehe: [.04, .20], diffBreit: [.24, .42], stufe: [.02, .09], breit: [.60, .75], mitte: [.20, .38], kante: [.004, .04] }[a] || [b, b];
  if (a === 'sturz') return teil === 'lenkerV' ? [-4.5, 0] : [-3.5, 0]; if (a === 'spur') return [-.6, .6];
  if (Array.isArray(ENTWURF[teil]?.[a])) return um(b, (a[1] === 'a' ? [.09, .07, .05] : [.16, .09, .07])[k]); return [b, b];
}
const kopie = (v, soll, weg, fremd) => {
  if (Array.isArray(soll)) return soll.map((s, i) => kopie(fremd ? eigen(v, i) : v?.[i], s, [...weg, i], fremd)); if (soll && typeof soll === 'object') { const o = {}; for (const k of Object.keys(soll)) o[k] = kopie(fremd ? eigen(v, k) : v?.[k], soll[k], [...weg, k], fremd); return o; }
  if (typeof soll === 'string') return istStoff(v) ? v : soll; if (typeof soll !== 'number') return soll; if (typeof v !== 'number' || !Number.isFinite(v)) return soll; if (weg.includes('klappe') || weg[weg.length - 1] === 'winkel') return soll; const g = grenze(weg); return Math.round(klemm(v, g[0], g[1]) * 1e5) / 1e5;
}, eigen = (o, k) => o !== null && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
/* Die Drehachse der Klappen sitzt am Blatt und wandert mit ihm */
function nachziehen(E) { const A = ENTWURF; { const v = E.vorn.blaetter[1], v0 = A.vorn.blaetter[1], K = A.vorn.klappe, n = v.length - 1; E.vorn.klappe = { ...K, a: [K.a[0] + v[0][1] - v0[0][1], K.a[1] + v[0][2] - v0[0][2], K.a[2]], b: [K.b[0] + v[n][1] - v0[n][1], K.b[1] + v[n][2] - v0[n][2], K.b[2]] }; } { const h = E.heck.blaetter[2][0], h0 = A.heck.blaetter[2][0], K = A.heck.klappe, x = h[1] - h0[1], y = h[2] - h0[2]; E.heck.klappe = { ...K, a: [K.a[0] + x, K.a[1] + y, K.a[2]], b: [K.b[0] + x, K.b[1] + y, K.b[2]] }; } return E; }
/* Sauberer Entwurf: nur bekannte Felder, jede Zahl in ihren Grenzen. Fremde Daten aus Datei oder Link kommen nur so ins Spiel */
export const klemme = E => nachziehen(kopie(E, ENTWURF, [], false));
export const frisch = () => klemme(ENTWURF);

/* Unterschied zum Grundauto als verschachtelte Liste, null: keiner */
export function unterschied(E, A = ENTWURF, weg = []) { if (A && typeof A === 'object') { let o = null; for (const k of Object.keys(A)) { if (k === 'klappe' || k === 'winkel') continue; const u = unterschied(E?.[k], A[k], [...weg, k]); if (u !== null) (o ||= {})[k] = u; } return o; } return E === undefined || E === A || typeof E === 'number' && Math.abs(E - A) < 5e-6 ? null : E; }
/* und zurück. Was nicht passt, wird übergangen */
export function ausUnterschied(u) { const mische = (A, v) => { if (A && typeof A === 'object') { if (!v || typeof v !== 'object') return A; if (Array.isArray(A)) return A.map((a, i) => mische(a, eigen(v, i))); const o = {}; for (const k of Object.keys(A)) o[k] = mische(A[k], eigen(v, k)); return o; } return v === undefined ? A : v; }; return nachziehen(kopie(mische(ENTWURF, u), ENTWURF, [], true)); }
export const gleich = (A, B) => JSON.stringify(unterschied(A)) === JSON.stringify(unterschied(B));

/* ---- Prüfung ---- Was sich nicht bauen lässt, wird gesagt. nein: so geht es nicht, sonst nur ein Hinweis */
export function pruefe(E, d) {
  const M = [], NAME = { vorn: 'Frontflügel', heck: 'Heckflügel' }, BLATT = ['Hauptblatt', 'Klappe 1', 'Klappe 2'];
  for (const teil of ['vorn', 'heck']) {
    const B = E[teil].blaetter.map(blatt); for (let i = 0; i + 1 < B.length; i++) { const a = B[i], b = B[i + 1], von = Math.max(a.von, b.von), bis = Math.min(a.bis, b.bis); let eng = 9; for (let k = 0; k <= 6; k++) { const z = von + (bis - von) * k / 6, P = [], Q = []; for (let j = 0; j <= 24; j++) { P.push(a.an(z, j / 24)); Q.push(b.an(z, j / 24)); } for (const [x, y, h] of Q) for (let j = 0; j < 24; j++) if (x <= P[j][0] && x >= P[j + 1][0]) { const t = (P[j][0] - x) / Math.max(1e-9, P[j][0] - P[j + 1][0]), yy = P[j][1] + (P[j + 1][1] - P[j][1]) * t, hh = P[j][2] + (P[j + 1][2] - P[j][2]) * t; eng = Math.min(eng, y - yy - (h + hh) / 2); } const s = P[24], n = Q[0], ab = Math.sqrt((s[0] - n[0]) * (s[0] - n[0]) + (s[1] - n[1]) * (s[1] - n[1])); if (ab > .075) eng = Math.min(eng, 8); } if (eng < .002) M.push({ teil, nein: true, text: `${NAME[teil]}: ${BLATT[i]} und ${BLATT[i + 1]} berühren sich. Lass mindestens 2 mm Spalt.` }); else if (eng === 8) M.push({ teil, text: `${NAME[teil]}: Zwischen ${BLATT[i]} und ${BLATT[i + 1]} ist viel Abstand, der Spalt hilft dort kaum noch.` }); }
  }
  for (const [teil, vorn] of [['lenkerV', true], ['lenkerH', false]]) {
    const L = E[teil], r = radmass(d, vorn), wo = vorn ? 'Aufhängung vorne' : 'Aufhängung hinten', T = new Tabelle(L, r, vorn ? zahnstange(L, r, d.lenkung.max) : 0, vorn ? d.feder.iV : d.feder.iH); if (!T.ok || vorn && T.zMax > .11) { M.push({ teil, nein: true, text: `${wo}: So lässt sich das Rad nicht einfedern${vorn ? ' oder lenken' : ''}, ein Lenker wäre zu kurz.` }); continue; }
    let mr = 9, gr = 0; for (const q of [-.03, -.01, .01, .03, .05]) { const w = T.lies(q); mr = Math.min(mr, w[5]); gr = Math.max(gr, w[5]); } if (mr < .3 || gr > 2.5) M.push({ teil, nein: true, text: `${wo}: Die Druckstrebe steht zu ${mr < .3 ? 'flach, die Feder bekommt kaum Weg' : 'steil, die Feder wird viel zu hart'}.` });
    const a = T.lies(-.02)[1], b = T.lies(.04)[1], s = Math.abs(b - a) / GRAD; if (s > .4) M.push({ teil, text: `${wo}: Beim Einfedern dreht sich das Rad um ${s.toFixed(1).replace('.', ',')} Grad mit. Das macht das Auto auf Bodenwellen unruhig.` });
  } return M;
}
/* Innerer Punkt der Spurstange so gelegt, dass sich das Rad beim Einfedern möglichst nicht mitlenkt */
export function spurRuhig(L, teil, d) {
  const r = radmass(d, teil === 'lenkerV'), mass = si => { const A = new Aufhaengung({ ...L, si }, r); let s = 0; const n = A.werte(0); if (!n) return 1e9; for (const q of [-.03, -.015, .02, .04]) { const w = A.werte(q); if (!w) return 1e9; s += (w.lenk - n.lenk) * (w.lenk - n.lenk); } return s; }; let p = [...L.si], best = mass(p), h = .02; const g = i => grenze([teil, 'si', i]);
  while (h > .0002) { let neu = false; for (const i of [1, 2]) for (const v of [-1, 1]) { const q = [...p]; q[i] = klemm(q[i] + v * h, ...g(i)); const m = mass(q); if (m < best) { best = m; p = q; neu = true; } } if (!neu) h /= 2; } return p.map(v => Math.round(v * 1e5) / 1e5);
}

/* Wandert die Hinterkante eines Blatts, rücken die Blätter dahinter mit, damit der Spalt bleibt. vorher: das Blatt vor der Änderung */
export function mitruecken(F, nr, vorher) {
  const D = F.blaetter[nr].map((s, i) => { const v = vorher[i]; return [s[0], (s[1] - s[3]) - (v[1] - v[3]), (s[2] + s[4]) - (v[2] + v[4])]; });
  for (const P of F.blaetter.slice(nr + 1)) for (const s of P) { let k = 1; while (k < D.length - 1 && D[k][0] < s[0]) k++; const a = D[k - 1], b = D[k], t = klemm((s[0] - a[0]) / (b[0] - a[0]), 0, 1); s[1] += a[1] + (b[1] - a[1]) * t; s[2] += a[2] + (b[2] - a[2]) * t; } return F;
}

/* ---- Fertige Teile ---- jede Vorlage ändert nur ihr Teil */
const klappen = (F, steil, woelb, tief) => { const hoch = [], lang = []; F.blaetter.forEach((P, i) => { if (i) P.forEach((s, k) => { const a = s[4], l = s[3]; s[2] += hoch[k] || 0; s[1] -= lang[k] || 0; s[4] *= steil; s[6] *= woelb; s[3] *= tief; hoch[k] = (hoch[k] || 0) + s[4] - a; lang[k] = (lang[k] || 0) + s[3] - l; }); }); };      // die hintere Klappe rückt mit, damit der Spalt bleibt
const tiefer = (F, h) => F.blaetter.forEach(P => P.forEach(s => { s[2] -= h; }));
export const VORLAGEN = {
  vorn: [['Grundauto', 'Ausgewogen, zum Weiterbauen', () => {}], ['Schnelle Strecke', 'Flachere Klappen: weniger Widerstand, weniger Abtrieb', F => klappen(F, .78, .85, .96)], ['Enge Strecke', 'Steilere, tiefere Klappen: mehr Abtrieb vorne', F => { klappen(F, 1.18, 1.12, 1.03); tiefer(F, .0045); }], ['Leichtbau', 'Dünne Haut: spart Gewicht, verträgt weniger', F => { F.bau.wand = .00115; }], ['Robust', 'Dicke Haut: übersteht auch einen Rempler', F => { F.bau.wand = .0026; }]],
  heck: [['Grundauto', 'Ausgewogen, zum Weiterbauen', () => {}], ['Schnelle Strecke', 'Flaches Hauptblatt und flache Klappen', F => { klappen(F, .6, .7, .92); F.blaetter[0].forEach(s => { s[6] *= .72; }); }], ['Enge Strecke', 'Mehr Wölbung und steilere Klappen', F => { klappen(F, 1.12, 1.1, 1); F.blaetter[0].forEach(s => { s[6] *= 1.08; }); tiefer(F, .010); }], ['Extra steif', 'Biegt sich bei Tempo kaum durch', F => { F.bau.stoff = 'cfkSteif'; F.bau.wand = .0010; }], ['Sparmodell', 'Glasfaser: billig, schwerer und weicher', F => { F.bau.stoff = 'gfk'; F.bau.wand = .0018; }]],
  boden: [['Grundauto', 'Ausgewogen, zum Weiterbauen', () => {}], ['Sanfter Diffusor', 'Flacher: verzeiht Bodenwellen, weniger Sog', B => { B.hoehe = .085; }], ['Großer Diffusor', 'Länger und höher: mehr Sog, solange die Luft anliegt', B => { B.hoehe = .14; B.diffusor = .62; }], ['Leichtbau', 'Dünne Haut: spart mehrere Kilo weit unten', B => { B.bau.haut = .00045; B.bau.kern = .012; }], ['Robust', 'Dicke Haut und dicker Kern', B => { B.bau.haut = .0010; B.bau.kern = .015; }]],
  lenkerV: [['Grundauto', 'Rad bleibt beim Einfedern gerade', () => {}], ['Schlanke Lenker', 'Weniger Luftwiderstand, etwas schwerer und knapp ausgelegt', L => { L.bau.dick = .0175; L.bau.breit = .062; L.bau.wand = .0042; }], ['Robust', 'Hält auch harte Randsteine', L => { L.bau.dick = .024; L.bau.wand = .0042; }], ['Stahl', 'Billig und schlank, aber schwer', L => { Object.assign(L.bau, { stoff: 'stahl', breit: .036, dick: .018, wand: .0016 }); }], ['Mehr Sturz', 'Haftet in Kurven besser, bremst etwas schlechter', L => { L.sturz = -3.25; }]],
  lenkerH: [['Grundauto', 'Rad bleibt beim Einfedern gerade', () => {}], ['Schlanke Lenker', 'Weniger Luftwiderstand, etwas schwerer und knapp ausgelegt', L => { L.bau.dick = .0175; L.bau.breit = .062; L.bau.wand = .0042; }], ['Robust', 'Hält auch harte Randsteine', L => { L.bau.dick = .024; L.bau.wand = .0042; }], ['Stahl', 'Billig und schlank, aber schwer', L => { Object.assign(L.bau, { stoff: 'stahl', breit: .036, dick: .018, wand: .0016 }); }], ['Mehr Traktion', 'Weniger Sturz: mehr Haftung beim Beschleunigen', L => { L.sturz = -.8; }]]
};
/* Ganze Autos aus Vorlagen: [Name, Beschreibung, { Teil: Nummer der Vorlage }] */
export const AUTOS = [['Grundauto', 'Ausgewogen, von hier aus weiterbauen', {}], ['Schnelle Strecke', 'Hohe Spitze, in Kurven weniger Halt', { vorn: 1, heck: 1 }], ['Enge Strecke', 'Viel Abtrieb, langsamer auf der Geraden', { vorn: 2, heck: 2, boden: 2 }], ['Leichtbau', 'Dünne Teile, dafür mehr Ballast tief unten. Empfindlich', { vorn: 3, boden: 3 }], ['Dauerläufer', 'Robuste Teile, verzeiht Rempler und Randsteine, wiegt etwas mehr', { vorn: 4, boden: 4, lenkerV: 2, lenkerH: 2 }]];
export function vorlage(E, teil, nr) { const N = structuredClone(E), t = structuredClone(ENTWURF[teil]); if (E[teil].winkel !== undefined) t.winkel = E[teil].winkel; VORLAGEN[teil][nr][2](t); N[teil] = t; return klemme(N); }
export const autoVorlage = nr => Object.entries(AUTOS[nr][2]).reduce((E, [teil, v]) => vorlage(E, teil, v), frisch());
