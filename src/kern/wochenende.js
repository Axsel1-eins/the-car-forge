/* Ein Rennwochenende: welche Sitzungen es gibt, wer weiterkommt, Startaufstellung mit Strafen, Reifensätze, gesperrtes Setup, Punkte.
   Der ganze Stand ist ein einfaches Objekt, damit er sich speichern und später weiterspielen lässt.
   Regeln nach dem Sportlichen Reglement der FIA 2026 (Abschnitt B, Ausgabe 07). Verkürzte Zeiten sind unsere Zugabe. */
import { klemm, zufall } from './mathe.js'; import { PUNKTE, PUNKTE_SPRINT } from './rennen.js'; import { sitzungswetter } from './wetter.js';
export const FORMATE = {
  schnell: { name: 'Nur Rennen', text: 'Sofort in die Startaufstellung', plan: ['rennen'] },
  kurz: { name: 'Kurzes Wochenende', text: 'Ein Qualifying, dann das Rennen', plan: ['q', 'rennen'] },
  normal: { name: 'Ganzes Wochenende', text: 'Drei Trainings, Qualifying in drei Teilen, Rennen', plan: ['t1', 't2', 't3', 'q1', 'q2', 'q3', 'rennen'] },
  sprint: { name: 'Sprint-Wochenende', text: 'Ein Training, Sprint-Qualifying, Sprint, Qualifying, Rennen', plan: ['t1', 's1', 's2', 's3', 'sprint', 'q1', 'q2', 'q3', 'rennen'] }
};
const NAMEN = { t1: 'Training 1', t2: 'Training 2', t3: 'Training 3', q: 'Qualifying', q1: 'Qualifying 1', q2: 'Qualifying 2', q3: 'Qualifying 3', s1: 'Sprint-Qualifying 1', s2: 'Sprint-Qualifying 2', s3: 'Sprint-Qualifying 3', sprint: 'Sprint', rennen: 'Rennen' };
/* Minuten in voller Länge laut Reglement, daneben die kurze Fassung */
const DAUER = { t1: [60, 8], t2: [60, 8], t3: [60, 8], q: [12, 6], q1: [18, 5], q2: [15, 4], q3: [13, 4], s1: [12, 4], s2: [10, 4], s3: [8, 3.5] };
/* Wie viele scheiden je Teil aus? 22 Autos: 6 und 6, 20: 5 und 5 */
export const raus = n => n > 12 ? Math.round((n - 10) / 2) : Math.max(1, Math.round(n * .3));
export const SAETZE = { normal: { 3: 8, 2: 3, 1: 2 }, sprint: { 3: 6, 2: 4, 1: 2 }, kurz: { 3: 3, 2: 2, 1: 1 }, schnell: { 3: 1, 2: 1, 1: 1 } }, NASSE = { 5: 5, 6: 2 };      // Mischung: Zahl der Sätze. 13 (Sprint: 12) laut Reglement, die Aufteilung ist eine Annahme. NASSE: fünf Sätze Intermediates und zwei Sätze Regenreifen

/* fahrer: [{ i, koennen }], 0 ist der Spieler */
export function neuesWochenende(o) { const f = FORMATE[o.format] ? o.format : 'kurz'; return { v: 1, format: f, voll: !!o.voll, runden: o.runden || 5, strecke: o.strecke || 'werk', runde: o.runde || 69, saat: o.saat ?? 1, wetter: o.wetter || 'trocken', n: o.n, sitzungen: FORMATE[f].plan.map(k => ({ k, name: NAMEN[k], art: k[0] === 't' ? 'training' : k === 'sprint' || k === 'rennen' ? 'rennen' : 'quali', dauer: DAUER[k] ? DAUER[k][o.voll ? 0 : 1] * 60 : 0, runden: k === 'rennen' ? o.runden || 5 : k === 'sprint' ? Math.max(3, Math.round((o.runden || 5) / 3)) : 0, fertig: null })), jetzt: 0, saetze: Object.entries({ ...SAETZE[f], ...(o.wetter && o.wetter !== 'trocken' ? NASSE : {}) }).flatMap(([m, z]) => Array.from({ length: z }, (_, i) => ({ id: m + '-' + i, m: +m, ab: 0, runden: 0 }))).sort((a, b) => a.m - b.m), strafen: {}, gitter: null, gitterSprint: null, programme: {}, punkte: 0, gesperrt: false }; }
export const sitzung = w => w.sitzungen[w.jetzt] || null;
/* Das Wetter der laufenden Sitzung, genau so, wie es die Rennleitung rechnen wird. null heißt trocken */
export const saatDer = w => w.saat * 7 + w.jetzt, wetterDer = (w, einf = false) => { const s = sitzung(w); return s ? sitzungswetter({ lage: w.wetter, saat: saatDer(w), art: s.art, runden: s.runden, runde: w.runde, dauer: s.dauer, einfuehrung: einf && s.k === 'rennen' }) : null; };
/* Welche Reifenart passt zum Start? mm: Regen am Anfang in mm/h */
export const artZumStart = mm => mm < .4 ? 0 : mm < 12 ? 1 : 2;
/* Wer fährt in dieser Sitzung mit? */
export function dabei(w) { const s = sitzung(w), alle = Array.from({ length: w.n }, (_, i) => i); if (!s || !/[qs][23]/.test(s.k)) return alle; const vor = w.sitzungen[w.jetzt - 1].fertig; return vor ? vor.folge.slice(0, vor.folge.length - raus(w.n)) : alle; }
/* Parc fermé: Vom ersten Verlassen der Box im (Sprint-)Qualifying bis zum Start des dazugehörigen Rennens ist das Setup gesperrt. Nur die Klappe am Frontflügel und die Reifen bleiben frei */
export const gesperrt = w => { const s = sitzung(w); return !!s && (w.gesperrt || /^s[23]|^q[23]|^sprint/.test(s.k) || s.k === 'rennen' && w.format !== 'schnell'); };
/* Startplätze nach Strafen: bis 15 Plätze zurück, mehr heißt ganz nach hinten. Wer keine Strafe hat, rückt auf */
export function startplaetze(folge, strafen = {}) { const n = folge.length, mit = folge.map((i, k) => ({ i, k, s: strafen[i] || 0 })), hinten = mit.filter(x => x.s > 15), P = new Array(n).fill(null); for (const x of mit.filter(x => x.s > 0 && x.s <= 15).sort((a, b) => a.k + a.s - b.k - b.s || a.k - b.k)) { const m = n - hinten.length; let p = Math.min(m - 1, x.k + x.s); while (p < m && P[p] !== null) p++; if (p >= m) { p = m - 1; while (P[p] !== null) p--; } P[p] = x.i; } const frei = [...mit.filter(x => !x.s), ...hinten]; for (let p = 0; p < n; p++) if (P[p] === null) P[p] = frei.shift().i; return P; }
/* Rundenzeit eines Gegners, wenn die Sitzung übersprungen wird: aus Runden mit voller Physik abgeleitet (Können 0,94: 68,2 s, 0,64: 69,4 s mit weichen Reifen und wenig Sprit) */
export const schaetzeZeit = (koennen, R, art = 'quali', runde = 69) => (67.95 + (1 - koennen) * 4.1 + (art === 'quali' ? 0 : .7) + (R() + R() + R() - 1.5) * .42) * runde / 69;
/* Sitzung abschließen. folge: Reihenfolge der Fahrer, zeiten: beste Zeit je Fahrer */
export function abschliessen(w, folge, zeiten = {}, mehr = {}) {
  const s = sitzung(w); if (!s) return w; s.fertig = { folge: folge.slice(), zeiten, ...mehr }; if (/^[qs][123]$|^q$/.test(s.k)) w.gesperrt = true; const teil = (z, a) => { const F = w.sitzungen.filter(x => x.k[0] === z && x.k !== 'sprint' && x.fertig).map(x => x.fertig.folge), l = F.at(-1).slice(); for (let i = F.length - 2; i >= 0; i--) for (const x of F[i]) if (!l.includes(x)) l.push(x); return a ? startplaetze(l, w.strafen) : l; };
  if (s.k === 'q3' || s.k === 'q') w.gitter = teil('q', true); if (s.k === 's3') w.gitterSprint = teil('s', false); if (s.k === 'sprint') w.gesperrt = false; w.jetzt++; return w;
}
/* Qualifying oder Training ohne Zusehen: Zeiten aus der Schätzung, die des Spielers bleibt stehen, falls er eine hat */
export function ueberspringen(w, fahrer, eigene = null, runde = 69) { const s = sitzung(w), R = zufall(w.saat * 131 + w.jetzt * 17 + 3), z = {}; for (const i of dabei(w)) z[i] = i === 0 ? eigene : schaetzeZeit(fahrer[i].koennen, R, s.art, runde) - (fahrer[i].plus || 0) * runde / 69; const folge = dabei(w).sort((a, b) => (z[a] ?? 1e9) - (z[b] ?? 1e9)); return abschliessen(w, folge, z, { geschaetzt: true }); }
export const punkteFuer = (platz, art, gewertet = true) => gewertet ? (art === 'sprint' ? PUNKTE_SPRINT : PUNKTE)[platz] || 0 : 0;
/* Reifensatz mit Laufzeit zurücklegen */
export function satzZurueck(w, id, ab, runden) { const x = w.saetze.find(q => q.id === id); if (x) { x.ab = Math.max(x.ab, ab); x.runden += runden; } }

/* ---- Trainingsprogramme ---- Sie bringen Entwicklungspunkte. pruefe bekommt die gefahrenen Runden seit dem Verlassen der Box: { zeit, gilt, ab (mm Abrieb), akku (0 bis 1), geladen (MJ), mischung } */
export const PROGRAMME = [
  { k: 'strecke', name: 'Strecke lernen', text: 'Fahre 3 gültige Runden', punkte: 20, pruefe: R => R.filter(r => r.gilt).length / 3 },
  { k: 'reifen', name: 'Reifen schonen', text: 'Fahre 4 Runden am Stück, die letzte höchstens 0,8 s langsamer als die zweite', punkte: 35, pruefe: R => { if (R.length < 4) return R.length / 4; for (let i = 0; i + 3 < R.length; i++) if (R[i + 3].zeit - R[i + 1].zeit <= .8 && R.slice(i, i + 4).every(r => r.gilt)) return 1; return .9; } },
  { k: 'quali', name: 'Eine schnelle Runde', text: 'Unterbiete die Zielzeit', punkte: 40, pruefe: (R, ziel) => { const b = Math.min(...R.filter(r => r.gilt).map(r => r.zeit)); return b === Infinity ? 0 : b <= ziel ? 1 : klemm(1 - (b - ziel) / 6, 0, .95); } },
  { k: 'energie', name: 'Energie einteilen', text: 'Beende eine gültige Runde mit mindestens 60 % im Akku, höchstens 2 s über der Zielzeit', punkte: 35, pruefe: (R, ziel) => Math.max(0, ...R.filter(r => r.gilt).map(r => Math.min(klemm(r.akku / .6, 0, 1), r.zeit <= ziel + 2 ? 1 : .8))) }
];
/* Rundenzahl: Das echte Rennen geht über mehr als 305 km, der Sprint über mehr als 100 km */
export const volleRunden = laenge => Math.ceil(305000 / laenge), LAENGEN = [[3, '3 Runden'], [5, '5 Runden'], [10, '10 Runden'], [18, '25 %'], [36, '50 %'], [72, 'Volle Länge']];
/* Gewählte Rennlänge auf einer Strecke: Ab 25 % zählt der Anteil am vollen Rennen, darunter die Rundenzahl selbst */
export const rundenAuf = (wahl, laenge) => wahl < 18 ? wahl : Math.round(volleRunden(laenge) * wahl / 72);
/* Damit Reifen und Taktik auch in kurzen Rennen zählen, altern sie dort schneller */
export const reifenEile = (runden, voll = 72) => klemm(voll / runden, 1, 5);
/* Stärke der Gegner 0 bis 100: Mitte des Feldes, jeder Fahrer hat dazu sein eigenes Können zwischen -1 und 1 */
export const koennenAus = (staerke, eigen) => klemm(-.75 + staerke / 100 * 1.65 + eigen * .13, -1, 1.02);
