/* Alle Strecken des Spiels. Jede ist eine Reihe von Eckpunkten in Metern: [x, z, Radius, Name, Querneigung].
   Daraus werden Geraden und Kurven, danach baut strecke.js alles Weitere. Orte und Namen sind erfunden.
   land: wie die Gegend aussieht (nur Bild), grad: Luft und Straße in Grad zur üblichen Tageszeit zeit, wand: wie nah die Mauern stehen.
   runde: Rundenzeit guter Gegner in Sekunden, sprit: kg je Runde mit Reserve, beides aus Rennen mit voller Physik gemessen, regen: wie oft es dort regnet */
import { Strecke, WERKSKURS } from './strecke.js'; import { PI, sin, tan, atan2, hyp, klemm } from './mathe.js';

/* Boxengasse, überall gleich gebaut: vor der Startlinie 260 m Gerade, dahinter mindestens 310 */
export const BOX = WERKSKURS.box;
/* Aus Eckpunkten Teile machen. Eine Kurve mit Übergangsbögen ist etwas länger als ein Kreisbogen: t ist das Stück der Geraden, das sie auf jeder Seite verbraucht */
export function ausEcken(E, mass = 1) {
  const n = E.length, w = E.map((e, i) => { const q = E[(i + 1) % n]; return atan2(q[1] - e[1], q[0] - e[0]); }), T = E.map((e, i) => { let g = w[i] - w[(i + n - 1) % n]; while (g > PI) g -= 2 * PI; while (g < -PI) g += 2 * PI; const r = e[2], b = Math.abs(g), u = klemm(.3 * b * r, 12, 45), t = (r + u * u / (24 * r)) * tan(b / 2) + u / 2; return { r, grad: g * 180 / PI, name: e[3] || '', quer: e[4] || 0, t }; }), l = E.map((e, i) => { const q = E[(i + 1) % n]; return hyp(q[0] - e[0], q[1] - e[1]) * mass - T[i].t - T[(i + 1) % n].t; });
  const teile = []; T.forEach((t, i) => { teile.push({ r: t.r, grad: t.grad, name: t.name, quer: t.quer }); if (i < n - 1) teile.push({ l: l[i] }); }); const start = l[n - 1]; if (start < 575) throw new Error('Startgerade zu kurz: ' + start.toFixed(0)); if (l.some(x => x < 1)) throw new Error('Kurven zu dicht: ' + l.map(x => x.toFixed(0)).join());
  /* Der winzige Rest wird auf zwei lange Geraden verteilt, die möglichst quer zueinander stehen */
  let best = 0, paar = null; for (let i = 0; i < n; i++) { const q = Math.abs(sin(w[i] - w[n - 1])) * Math.min(l[i], 200); if (i < n - 1 && q > best) { best = q; paar = i; } } teile[paar * 2 + 1] = { l: '?' }; return [{ l: '?' }, ...teile, { l: 260 }];
}
/* Dieselbe Strecke andersherum: Kurven in umgekehrter Folge, die Startlinie rückt ans andere Ende der Geraden, die Box bleibt rechts */
function umgekehrt(plan) {
  const S = new Strecke(plan), T = S.teile, A = T[0].l, L = S.laenge, teile = [{ l: A }, ...T.slice(1, -1).reverse().map(t => t.r ? { ...t, grad: -t.grad } : { ...t }), { l: 260 }]; return { ...plan, rueck: true, name: plan.name + ' rückwärts', teile, hoehe: plan.hoehe && plan.hoehe.map(([s, h]) => [(((A - 260 - s * L) / L) % 1 + 1) % 1, h]).sort((a, b) => a[0] - b[0]) };
}
/* Höhen: [Anteil der Runde, Meter]. Rund um die Startgerade bleibt es flach */
const H = (flach, ...P) => [[0, 0], [flach, 0], ...P, [.945, 0]];

export const STRECKEN = {
  werk: { ...WERKSKURS, land: 'huegel', ort: 'Prüfgelände im Hügelland', text: 'Von allem etwas: lange Gerade, Haarnadel, Schikane, Steilkurve.', grad: { luft: 25, boden: 35 }, zeit: 'tag', runde: 69, sprit: 1.16, regen: .24 },
  kap: { name: 'Kap Kupfer', breite: 13, rauheit: 1.3, land: 'kueste', ort: 'Steilküste am Meer', text: 'Fließende Kurven über dem Meer. Wer hier schnell sein will, braucht Abtrieb.', grad: { luft: 24, boden: 36 }, zeit: 'tag', runde: 75.4, sprit: 1.25, regen: 0.28, box: BOX,
    teile: ausEcken([[780, 0, 60, 'Kupferberg'], [900, 180, 90, 'Brandung'], [1180, 230, 40, 'Klippe'], [1230, 480, 120, 'Möwe'], [1000, 640, 200, 'Leuchtturm'], [700, 600, 70, 'Anker'], [560, 800, 100, 'Mole'], [250, 820, 150, 'Gischt'], [60, 640, 35, 'Wrack'], [150, 420, 45, 'Boje'], [-60, 300, 80, 'Düne'], [-160, 0, 60, 'Hafen', 2]], 1.2), hoehe: H(.13, [.22, 7], [.33, 15], [.43, 22], [.54, 14], [.66, 5], [.75, 9], [.85, 4]) },
  duene: { name: 'Dünenkessel', breite: 14, rauheit: 1.5, land: 'wueste', ort: 'Wüste, abends im Flutlicht', text: 'Lange Geraden und harte Bremspunkte. Hier zählen Topspeed und Bremsen.', grad: { luft: 34, boden: 46 }, zeit: 'abend', runde: 87.5, sprit: 1.41, regen: 0.04, box: BOX,
    teile: ausEcken([[1000, 0, 24, 'Oase'], [760, 190, 60, 'Skorpion'], [900, 420, 130, 'Sandsturm'], [1180, 470, 28, 'Brunnen'], [1150, 700, 90, 'Karawane'], [500, 760, 32, 'Natter eins'], [470, 900, 36, 'Natter zwei'], [150, 900, 70, 'Kessel', 3], [-50, 700, 300, 'Fata Morgana'], [-200, 350, 400, 'Horizont'], [-250, 0, 50, 'Zelt']], 1.2), hoehe: H(.17, [.27, 4], [.36, 9], [.48, 5], [.6, 1], [.7, -3], [.8, 2], [.88, 1]) },
  firn: { name: 'Firnpass', breite: 12.5, rauheit: 1.2, land: 'alpen', ort: 'Bergpass zwischen Schneegipfeln', text: 'Es geht 52 Meter bergauf und wieder hinunter. Bergab werden die Bremswege lang.', grad: { luft: 14, boden: 22 }, zeit: 'tag', runde: 78.6, sprit: 1.18, regen: 0.34, box: BOX,
    teile: ausEcken([[620, 0, 70, 'Talstation'], [760, -200, 110, 'Lawine'], [1000, -260, 35, 'Gondel'], [960, -480, 90, 'Murmeltier'], [700, -560, 60, 'Firnfeld'], [640, -760, 45, 'Grat'], [380, -740, 27, 'Passhöhe'], [500, -520, 30, 'Kehre'], [250, -420, 160, 'Gletscher'], [-60, -480, 80, 'Steinschlag'], [-220, -250, 200, 'Almweg'], [-250, 0, 55, 'Schlucht', 3]], 1.2), hoehe: H(.15, [.24, 9], [.33, 24], [.43, 41], [.52, 52], [.6, 43], [.69, 27], [.79, 13], [.88, 3]) },
  nacht: { name: 'Nachtviertel', breite: 12, rauheit: .8, land: 'stadt', ort: 'Straßen einer Großstadt bei Nacht', text: 'Enge Ecken zwischen Mauern. Kein Platz für Fehler, dafür glatter Asphalt.', grad: { luft: 27, boden: 30 }, zeit: 'nacht', wand: .35, runde: 99.2, sprit: 1.18, regen: 0.16, box: BOX,
    teile: ausEcken([[660, 0, 20, 'Bahnhof'], [660, 220, 21, 'Kiosk'], [920, 220, 22, 'Oper'], [920, 520, 21, 'Markthalle'], [640, 520, 34, 'Zebra'], [540, 620, 42, 'Tram'], [310, 620, 20, 'Neon'], [310, 810, 20, 'Hochhaus'], [-60, 810, 38, 'Brücke'], [-180, 602, 90, 'Uferstraße'], [-180, 350, 20, 'Theater'], [30, 350, 20, 'Laterne'], [30, 190, 20, 'Imbiss'], [-240, 190, 20, 'Rathaus'], [-240, 0, 22, 'Parkhaus']], 1.02), hoehe: H(.15, [.25, 2], [.4, 3], [.55, 1], [.7, 4], [.82, 1]) },
  au: { name: 'Auwald', breite: 12.5, rauheit: 1.4, land: 'wald', ort: 'Alter Wald am Fluss', text: 'Fast immer Vollgas. Wenig Flügel bringt viel, und der Windschatten entscheidet.', grad: { luft: 19, boden: 26 }, zeit: 'tag', runde: 80.3, sprit: 1.41, regen: 0.36, box: BOX,
    teile: ausEcken([[800, 0, 42, 'Fischteich eins'], [872, 72, 42, 'Fischteich zwei'], [1100, 72, 260, 'Buchenbogen'], [1230, 557, 140, 'Eichenbogen'], [1000, 787, 120, 'Hirsch'], [985, 962, 75, 'Sägewerk'], [620, 1026, 300, 'Wolfsbogen'], [250, 891, 45, 'Köhler'], [330, 671, 60, 'Fuchsbau'], [60, 482, 200, 'Uhu'], [-69, 0, 95, 'Flussbogen', 4]], 1.34), hoehe: H(.18, [.27, 3], [.38, 10], [.47, 17], [.58, 9], [.68, 12], [.78, 6], [.88, 1]) }
};
export const REIHE = Object.keys(STRECKEN);
/* Kennung mit Richtung: „kap“ oder „kap-r“ für rückwärts */
export const plan = id => { const [k, r] = String(id || 'werk').split('-'), p = STRECKEN[k] || STRECKEN.werk; return r ? umgekehrt(p) : p; };
const fertig = {}; export const streckeVon = id => { const k = STRECKEN[String(id).split('-')[0]] ? id : 'werk'; if (!fertig[k]) { fertig[k] = new Strecke(plan(k)); fertig[k].kennung = k; } return fertig[k]; };
export const streckenname = id => plan(id).name;
/* Wärme zu einer Tageszeit. Zwischen Mittag und Abend liegen 5 Grad in der Luft und 9 auf der Straße, zur Nacht 9 und 17 */
const KUEHLER = { tag: [0, 0], abend: [5, 9], nacht: [9, 17] };
export function gradFuer(S, zeit) { const p = S.plan, g = p.grad || { luft: 25, boden: 35 }, a = KUEHLER[p.zeit] || KUEHLER.tag, b = KUEHLER[zeit] || a; return { luft: g.luft + a[0] - b[0], boden: g.boden + a[1] - b[1] }; }
