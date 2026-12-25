/* Reglement: Maße, Gewicht, Belastungstest, Kosten. Ein Auto darf nur in die Wertung, wenn alle Punkte erfüllt sind.
   Maßkästen, Mindestmasse, Achslasten und Radstand nach FIA Abschnitt C 2026 (Ausgabe 17). Belastungstest vorne wie dort: 1000 N, höchstens 10 mm.
   Eigene Regeln dieses Spiels (Annahme): der gleiche Test hinten, die Höhe des Diffusors und das Kostenlimit. Eine neue Saison braucht nur neue Zahlen. */
import { klemm } from './mathe.js'; import { blatt, kippe, standhoehe } from './form.js';
export const REGELN = {
  name: 'Reglement 2026', kosten: 140000, masse: 768, achse: [.44, .54], radstand: 3.4, breite: 1.9, durch: .010, diffusor: .175, luft: .020,      // luft: kleinster Abstand der Planke zur Straße im Stand
  kasten: { vorn: { x: [.475, 1.25], y: [.06, .30], z: .681 }, heck: { x: [-.76, -.165], y: [.725, .881], z: .576 } }      // x ab der Achse, y über der Bezugsebene, z ab der Mitte
};
/* Sturzgrenzen gibt der Reifenhersteller für jede Strecke vor, Grad */
export const STURZ = [-3.25, -2];
const mm = v => String(Math.round(v * 1000)).replace('-', '−'), komma = (v, n = 1) => v.toFixed(n).replace('.', ',').replace('-', '−'), euro = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ') + ' €';
export const FLUEGEL = { vorn: 'Frontflügel', heck: 'Heckflügel' }, BLAETTER = ['Hauptblatt', 'Klappe 1', 'Klappe 2'];

/* Wie weit ragt jedes Blatt aus dem Kasten? Eingestellter Klappenwinkel mitgerechnet, Flügel in der Kurvenstellung */
export function ausKasten(E, d, teil, R = REGELN) {
  const F = E[teil], K = R.kasten[teil], A = teil === 'vorn' ? d.lf : -d.lr, { hv, hh } = standhoehe(d), ebene = x => hv + E.boden.planke + (hh - hv) * (d.lf - x) / (d.lf + d.lr), k = F.klappe, r = [];
  F.blaetter.forEach((P, nr) => { const b = blatt(P), m = { nr, vor: 0, hinter: 0, ueber: 0, unter: 0, breit: Math.max(0, b.bis - K.z) }; for (let i = 0; i <= 12; i++) { const z = b.von + (b.bis - b.von) * i / 12; for (let j = 0; j <= 16; j++) { const [x0, y0, di] = b.an(z, j / 16), [x, y] = k.teile.includes(nr) && F.winkel ? kippe([x0, y0, z], k.a, k.b, -F.winkel) : [x0, y0], Y = y - ebene(A + x); m.vor = Math.max(m.vor, x - K.x[1]); m.hinter = Math.max(m.hinter, K.x[0] - x); m.ueber = Math.max(m.ueber, Y + di / 2 - K.y[1]); m.unter = Math.max(m.unter, K.y[0] - Y + di / 2); } } r.push(m); }); return r;
}
const SEITEN = { vor: ['nach vorne', 'Schieb es nach hinten oder mach es kürzer'], hinter: ['nach hinten', 'Schieb es nach vorne oder mach es kürzer'], ueber: ['nach oben', 'Setz es tiefer oder stell es flacher'], unter: ['nach unten', 'Setz es höher'], breit: ['zur Seite', 'Mach es schmaler'] };

/* Abnahme: E der Entwurf mit eingestellten Winkeln, W aus wagenDaten(). Liefert alle Punkte, jeder mit { id, teil, name, ist, soll, ok, text } */
export function abnahme(E, W, R = REGELN, sturz = STURZ) {
  const d = W.d, L = [], punkt = (id, teil, name, ist, soll, ok, text = '') => L.push({ id, teil, name, ist, soll, ok, text: ok ? '' : text });
  for (const teil of ['vorn', 'heck']) { const M = ausKasten(E, d, teil, R); let s = null; for (const m of M) for (const k of Object.keys(SEITEN)) if (m[k] > .0005 && (!s || m[k] > s.um)) s = { um: m[k], k, nr: m.nr }; punkt('kasten', teil, FLUEGEL[teil] + ': Maßkasten', s ? mm(Math.max(s.um, .001)) + ' mm zu weit' : 'passt hinein', 'alle Blätter im Kasten', !s, s ? `${FLUEGEL[teil]}, ${BLAETTER[s.nr]}: ragt ${mm(Math.max(s.um, .001))} mm ${SEITEN[s.k][0]} aus dem erlaubten Kasten. ${SEITEN[s.k][1]}.` : ''); }
  for (const teil of ['vorn', 'heck']) { const w = W.teile[teil].test; punkt('test', teil, FLUEGEL[teil] + ': Belastungstest', komma(w * 1000) + ' mm', `höchstens ${mm(R.durch)} mm`, w <= R.durch + 5e-5, `${FLUEGEL[teil]}: biegt sich im Test mit 1000 Newton um ${komma(w * 1000)} mm durch, erlaubt sind ${mm(R.durch)}. Nimm eine dickere Wand oder steiferes Material.`); }
  const h = E.boden.hoehe; punkt('diffusor', 'boden', 'Höhe des Diffusors', mm(h) + ' mm', `höchstens ${mm(R.diffusor)} mm`, h <= R.diffusor + 1e-6, `Unterboden: Der Diffusor steigt ${mm(h)} mm an, erlaubt sind ${mm(R.diffusor)}. Mach ihn flacher.`);
  const st = standhoehe(d), tief = Math.min(st.hv, st.hh); punkt('hoehe', 'setup', 'Bodenabstand im Stand', mm(tief) + ' mm', `mindestens ${mm(R.luft)} mm`, tief >= R.luft - 1e-6, `Das Auto liegt im Stand nur ${mm(tief)} mm hoch, verlangt sind ${mm(R.luft)}. Stell es im Setup höher.`);
  for (const [teil, wo, i] of [['lenkerV', 'vorne', 0], ['lenkerH', 'hinten', 1]]) { const s = E[teil].sturz; punkt('sturz', teil, 'Sturz ' + wo, komma(s, 2) + ' Grad', `bis ${komma(sturz[i], 2)} Grad`, s >= sturz[i] - 1e-6, `Sturz ${wo}: ${komma(s, 2)} Grad sind mehr, als der Reifenhersteller auf dieser Strecke erlaubt (${komma(sturz[i], 2)}). Der Reifen würde innen überhitzen.`); }
  for (const [teil, T] of Object.entries(W.teile)) if (T.sicher < 1) punkt('fest', teil, { vorn: 'Frontflügel', heck: 'Heckflügel', boden: 'Unterboden', lenkerV: 'Vorderachse', lenkerH: 'Hinterachse' }[teil] + ': Festigkeit', komma(T.sicher, 2) + '-fach', 'mindestens 1-fach', false, `${{ vorn: 'Der Frontflügel', heck: 'Der Heckflügel', boden: 'Der Unterboden', lenkerV: 'Die Vorderachse', lenkerH: 'Die Hinterachse' }[teil]} hält Renntempo nicht aus. Nimm mehr Wandstärke oder festeres Material.`);
  const l = d.lf + d.lr, vorn = d.masse * d.lr / l, hinten = d.masse * d.lf / l; punkt('masse', 'auto', 'Gewicht ohne Sprit', komma(d.masse) + ' kg', `mindestens ${R.masse} kg`, d.masse >= R.masse - .05, `Das Auto wiegt nur ${komma(d.masse)} kg, verlangt sind ${R.masse}.`);
  punkt('achseV', 'auto', 'Last auf der Vorderachse', komma(vorn) + ' kg', `mindestens ${komma(R.achse[0] * R.masse)} kg`, vorn >= R.achse[0] * R.masse - .05, `Auf der Vorderachse liegen nur ${komma(vorn)} kg, verlangt sind ${komma(R.achse[0] * R.masse)}. Schieb den Ballast nach vorne oder mach Teile hinten leichter.`); punkt('achseH', 'auto', 'Last auf der Hinterachse', komma(hinten) + ' kg', `mindestens ${komma(R.achse[1] * R.masse)} kg`, hinten >= R.achse[1] * R.masse - .05, `Auf der Hinterachse liegen nur ${komma(hinten)} kg, verlangt sind ${komma(R.achse[1] * R.masse)}. Schieb den Ballast nach hinten oder mach Teile vorne leichter.`);
  punkt('radstand', 'auto', 'Radstand', mm(l) + ' mm', `höchstens ${mm(R.radstand)} mm`, l <= R.radstand + 1e-6, 'Der Radstand ist zu lang.');
  punkt('kosten', 'auto', 'Kosten der Teile', euro(W.kosten), `höchstens ${euro(R.kosten)}`, W.kosten <= R.kosten + .5, `Die Teile kosten ${euro(W.kosten)}, das Limit sind ${euro(R.kosten)}. Du musst ${euro(W.kosten - R.kosten)} sparen: ein günstigeres Material oder dünnere Wände.`); return L;
}
export const verstoesse = (...a) => abnahme(...a).filter(p => !p.ok);
/* Wie viel vom Kostenlimit ist verbraucht, 0 bis 1 und darüber */
export const auslastung = (W, R = REGELN) => klemm(W.kosten / R.kosten, 0, 9);
