/* Karriere: ein kleines Team über viele Saisons. Kalender, Geld, Sponsoren, Entwicklung, Fabrik, begrenzte Motorteile, Fahrer und Verträge, Rivale, Tabellen.
   Der ganze Stand ist ein einfaches Objekt K, damit er sich speichern lässt. Kein Browser, darum testbar.
   Jede Entwicklungsstufe ändert echte Fahrzeugdaten (wagenStand), die Gegner fahren mit denselben Regeln. Alle Beträge sind erfunden, die Grenzen für Motorteile stammen aus dem Sportlichen Reglement 2026 (B8.2). */
import { klemm, zufall, pow } from './mathe.js'; import { TEAMS } from './teams.js'; import { stil } from './feld.js'; import { STRECKEN, REIHE, streckenname, streckeVon } from './strecken.js'; import { koennenAus, neuesWochenende, rundenAuf, punkteFuer, startplaetze } from './wochenende.js';
const { min, max, round, floor, abs } = Math, stelle = (v, n = 100) => round(v * n) / n;

/* ---- Entwicklung ---- Fünf Bereiche, Stufe 0 bis 10. sek: Gewinn je Stufe auf einer Runde von 69 s, gemessen mit dem Autopiloten auf allen sechs Strecken */
export const BEREICHE = [
  { k: 'aero', name: 'Abtrieb', text: 'Mehr Druck auf die Räder, schneller in Kurven', sek: .083, haus: 'kanal' },
  { k: 'wind', name: 'Luftwiderstand', text: 'Weniger Widerstand, mehr Tempo auf der Geraden', sek: .060, haus: 'kanal' },
  { k: 'motor', name: 'Motorleistung', text: 'Mehr Leistung aus demselben Kraftstoff', sek: .090, haus: 'pruefstand' },
  { k: 'leicht', name: 'Gewicht', text: 'Das Auto kommt näher an das Mindestgewicht', sek: .037, haus: 'fertigung' },
  { k: 'halt', name: 'Haltbarkeit', text: 'Motorteile altern langsamer und gehen seltener kaputt', sek: 0, haus: 'pruefstand' }
];
export const STUFE_MAX = 10;
/* Aus einem Auto und einem Entwicklungsstand werden neue Fahrzeugdaten. Stufe 5 ist das Grundauto, nur beim Gewicht ist es Stufe 10: leichter als das Mindestgewicht darf niemand sein. kraft: Verlust durch alte Motorteile */
export function wagenStand(d, stufen, kraft = 1, akku = 1) {
  const [aero, wind, motor, leicht] = stufen, ab = 1 + (aero - 5) * .012, wid = 1 - (wind - 5) * .010, f = d.luftfeld;
  return { ...d, masse: stelle(d.masse + (STUFE_MAX - leicht) * 2), luftfeld: f && { ...f, w: f.w.map((v, i) => { const k = i % 11; return k === 0 || k === 3 || k === 6 || k === 9 || k === 10 ? v * ab : k === 1 || k === 4 || k === 7 ? v * wid : v; }), cwRest: f.cwRest * wid }, antrieb: { ...d.antrieb, wirkung: d.antrieb.wirkung * (1 + (motor - 5) * .007) * kraft, speicher: d.antrieb.speicher * akku } };
}
/* Vorsprung in Sekunden auf 69 s gegenüber einem Auto auf Stufe 0 */
export const vorsprung = stufen => BEREICHE.reduce((s, b, i) => s + stufen[i] * b.sek, 0);

/* ---- Fabrik ---- Stufe 0 bis 3 */
export const FABRIK = [
  { k: 'kanal', name: 'Windkanal', text: 'Entwicklung bei Abtrieb und Luftwiderstand kostet 15 % weniger je Stufe' },
  { k: 'pruefstand', name: 'Motorenprüfstand', text: 'Entwicklung bei Motor und Haltbarkeit kostet 15 % weniger je Stufe' },
  { k: 'fertigung', name: 'Fertigung', text: 'Neue Teile und Reparaturen kosten 12 % weniger je Stufe, ab Stufe 2 sind Projekte ein Rennen früher fertig' },
  { k: 'sim', name: 'Simulator', text: '15 Entwicklungspunkte mehr je Rennen und Stufe' },
  { k: 'werbung', name: 'Gästehaus', text: 'Sponsoren zahlen 8 % mehr je Stufe' }
];
export const fabrikPreis = stufe => [70000, 140000, 240000][stufe] ?? null;
/* Laufende Kosten je Rennen: Eine große Fabrik und ein bekanntes Team brauchen mehr Leute */
export const betrieb = K => 28000 + Object.values(K.fabrik).reduce((a, b) => a + b, 0) * 3500 + round(K.ruf) * 550;
export const rabatt = (K, haus) => 1 - (haus === 'fertigung' ? .12 : .15) * (K.fabrik[haus] || 0);

/* ---- Motorteile ---- erlaubt: Stück je Fahrer bei 24 Rennen, im Jahr 2026 ist überall eines mehr frei (B8.2.2 und B8.2.3) */
export const MOTORTEILE = [
  { k: 'verbrenner', name: 'Verbrennungsmotor', erlaubt: 4, preis: 32000 }, { k: 'lader', name: 'Turbolader', erlaubt: 4, preis: 14000 },
  { k: 'akku', name: 'Akku', erlaubt: 3, preis: 22000 }, { k: 'emotor', name: 'Elektromotor', erlaubt: 3, preis: 18000 }
];
export const erlaubt = (teil, rennen) => max(1, Math.ceil(teil.erlaubt * rennen / 24 - 1e-9));
/* Wie viel ein Rennen von der Lebensdauer nimmt: Mit den erlaubten Stücken kommt man gerade so durch die Saison */
export const verschleiss = (K, teil) => erlaubt(teil, K.kalender.length) / K.kalender.length * (1.02 - .025 * K.stufen[4]);
/* Gefahr eines Defekts in einem Rennen: neu fast nie, über 90 % Laufzeit steigt sie schnell */
export const gefahr = ab => klemm(.003 + (ab > .85 ? (ab - .85) * (ab - .85) * 1.8 : 0), 0, .6);

/* ---- Fahrer ---- 0 bist du, 1 bis 21 die Stammfahrer, danach freie Fahrer */
export const FREIE = [
  { name: 'Matteo Falkenrath', kurz: 'FAL', nr: 15, stil: [.25, .8, .7, .3, .8] }, { name: 'Ingrid Solheimdal', kurz: 'SOL', nr: 28, stil: [.45, .3, .1, .8, .4] }, { name: 'Ravi Chandrasol', kurz: 'CHA', nr: 38, stil: [-.35, .6, .5, .5, .7] }, { name: 'Clara Wiesengrund', kurz: 'WIE', nr: 44, stil: [.05, .5, .25, .7, .5] },
  { name: 'Tomasz Brzeskow', kurz: 'BRZ', nr: 52, stil: [-.65, .7, .6, .4, .6] }, { name: 'Zola Nkemdiri', kurz: 'NKE', nr: 61, stil: [-.1, .75, .35, .45, .85] }, { name: 'Pepijn Dreesveld', kurz: 'DRE', nr: 77, stil: [-.85, .4, .4, .7, .5] }, { name: 'Aiko Hoshikawa', kurz: 'HOS', nr: 82, stil: [-.5, .35, .15, .9, .45] }
];
const stamm = id => id < 22 ? { ...TEAMS[id >> 1].fahrer[id & 1], stil: stil(id) } : FREIE[id - 22];
export const person = (K, id) => { const s = stamm(id), L = K.leute[id] || {}; return { id, name: id === 0 && K.name ? K.name : id === 1 && K.zuzweit ? 'Spieler 2' : s.name, kurz: id === 0 && K.name ? kuerzel(K.name) || s.kurz : id === 1 && K.zuzweit ? 'SP2' : s.kurz, nr: s.nr, stil: [L.k ?? s.stil[0], ...s.stil.slice(1)] }; };
const kuerzel = n => (n.trim().split(/\s+/).at(-1) || '').replace(/[^\p{L}\d]/gu, '').slice(0, 3).toUpperCase();
/* Werte für die Anzeige, 0 bis 100 */
export const EIGENSCHAFTEN = ['Tempo', 'Zweikampf', 'Ruhe', 'Reifen', 'Start'];
export const werte = p => [round(50 + p.stil[0] * 42), round(p.stil[1] * 100), round((1 - p.stil[2]) * 100), round(p.stil[3] * 100), round(p.stil[4] * 100)];
export const teamName = (K, t) => t === 0 && K.team?.name ? K.team.name : TEAMS[t].name;
/* Wer sitzt auf Platz i? Gleiche Form wie fahrer() aus feld.js, dazu die Fahrzeugdaten über standVon */
export function fahrerVon(K, i) { const id = K.sitze[i], p = person(K, id), T = TEAMS[i >> 1], [eigen, angriff, fehler, schonung, start] = p.stil; return { i, id, name: p.name, kurz: p.kurz, nr: p.nr, team: i >> 1, teamname: teamName(K, i >> 1), farbe: T.haupt, zweit: T.zweit, art: { koennen: koennenAus(K.staerke, eigen), angriff, fehler, schonung, start } }; }
export const standVon = (K, i) => i < 2 ? K.stufen : K.teams[i >> 1].stufen;
/* Wunschgehalt je Rennen: gute Fahrer sind teuer, ein guter Ruf macht sie etwas günstiger */
export const wunschgehalt = (K, id) => { const w = werte(person(K, id)), g = w[0] * .62 + w[1] * .12 + w[2] * .12 + w[3] * .08 + w[4] * .06; return round((2500 + pow(max(0, g - 20) / 60, 2.2) * 34000) * (1.15 - K.ruf * .003) / 100) * 100; };
/* Antwort auf ein Angebot: 1 sagt zu, 0 will mehr, -1 hat kein Interesse. Sehr gute Fahrer kommen erst, wenn das Team einen Namen hat */
export function antwort(K, id, gehalt, saisons = 1) { const t = werte(person(K, id))[0], noetig = max(0, (t - 62) * 1.9); if (K.ruf + 8 < noetig) return -1; return gehalt >= wunschgehalt(K, id) * (saisons > 1 ? .94 : 1) - 1 ? 1 : 0; }
/* Wen kann man holen? Freie Fahrer und Fahrer, deren Vertrag nach dieser Saison endet */
export const markt = K => [...Array(22 + FREIE.length).keys()].filter(id => id !== 0 && id !== K.sitze[1] && (!K.sitze.includes(id) || K.phase === 'winter' && (K.vertrag[id]?.bis ?? 0) <= K.saison));

/* ---- Sponsoren ---- */
const SPONSOREN = [['Esse Motoröl', 0], ['Feile Werkzeug', 0], ['Schlacke Radio', 0], ['Kolben & Co', 5], ['Zunder', 12], ['Funkenflug', 18], ['Blitzbremse', 26], ['Talwind', 34], ['Hammerschlag', 44], ['Nordlicht', 56], ['Glutwerk', 70]];
export const PLAETZE = 3;
export function zieltext(K, z) { return { platz: `Platz ${z.wert} oder besser im Rennen`, quali: `Startplatz ${z.wert} oder besser`, punkte: z.wert === 1 ? 'Mindestens ein Punkt fürs Team' : `Mindestens ${z.wert} Punkte fürs Team`, rivale: K.rivale ? `Vor ${person(K, K.rivale.id).name} ins Ziel` : 'Vor deinem Rivalen ins Ziel', sauber: 'Ins Ziel ohne Strafe und ohne Schaden', beide: 'Beide Autos ins Ziel' }[z.art]; }
export function angebote(K) {
  const R = wuerfel(K), frei = SPONSOREN.filter(([n, r]) => r <= K.ruf + 4 && !K.sponsoren.some(s => s.name === n)), L = []; const n = K.sitze.length, E = erwartung(K); while (L.length < 3 && frei.length) { const [name, r] = frei.splice(floor(R() * R() * frei.length), 1)[0] || []; if (!name) break; const wert = 9000 + r * 420 + K.ruf * 130 + R() * 4000, art = ['platz', 'quali', 'punkte', 'rivale', 'sauber', 'beide'][floor(R() * 6)], schwer = R(), w = art === 'platz' || art === 'quali' ? klemm(round(E - 1 - schwer * 3), 1, n - 2) : art === 'punkte' ? max(1, round((punkteFuer(max(0, round(E) - 2), 'rennen') + 1) * (.6 + schwer * .5))) : 0;
    L.push({ name, fest: round(wert * (1.15 - schwer * .4) / 500) * 500, bonus: round(wert * (.5 + schwer * 1.1) / 500) * 500, ziel: { art, wert: w }, rennen: 4 + floor(R() * 4), geschafft: 0 }); }
  return L;
}

/* ---- Hilfen ---- */
export function wuerfel(K) { K.zug = (K.zug || 0) + 1; return zufall(K.saat * 7919 + K.zug * 104729); }
/* Selbst gebaute Teile kosten Geld: ein Drittel des Teilepreises für jedes, das sich geändert hat. alt, neu: Entwürfe, teile: aus wagenDaten */
export const teilekosten = (K, alt, neu, teile) => round(Object.keys(teile).reduce((s, t) => s + (JSON.stringify(alt[t]) === JSON.stringify(neu[t]) ? 0 : teile[t].kosten * .35), 0) * rabatt(K, 'fertigung') / 100) * 100;
export const euro = v => `${v < 0 ? '−' : ''}${String(abs(round(v))).replace(/\B(?=(\d{3})+$)/g, '.')}\u00a0€`;
export function melde(K, t, art = 'info') { K.post.unshift({ s: K.saison, r: K.rennen + 1, t, art }); if (K.post.length > 40) K.post.length = 40; }
function buche(K, betrag, wofuer) { betrag = round(betrag); K.geld += betrag; const L = K.buch; if (L[0] && L[0].t === wofuer && L[0].r === K.rennen + 1) L[0].b += betrag; else L.unshift({ r: K.rennen + 1, t: wofuer, b: betrag }); if (L.length > 60) L.length = 60; }
export const zahle = (K, betrag, wofuer) => { if (K.geld < betrag) return false; buche(K, -betrag, wofuer); return true; };
/* Der wievielte Platz wäre normal? Auto und Fahrer aller Teilnehmer der Reihe nach. Für dich zählt ein Fahrer in der Mitte des Feldes */
export function erwartung(K) { const T = K.sitze.map((id, i) => -vorsprung(standVon(K, i)) + (1 - koennenAus(K.staerke, i === 0 ? .2 : person(K, id).stil[0])) * 4.1); return T.filter(t => t < T[0]).length + 1; }

/* ---- Neue Karriere ---- o: { name, team, n (Autos), rennen (6, 9 oder 12), runden, format, staerke, saat, nachwuchs, zuzweit } */
export const LAENGEN = [6, 9, 12];
export function kalender(rennen, saat, klasse = 'formel') { const R = zufall(saat * 31 + 5), K = []; if (klasse === 'nachwuchs') return ['werk', 'au', 'firn', 'kap', 'nacht'].map(strecke => ({ strecke, sprint: false, wetter: wetterWahl(strecke, R), erg: null })); const vor = REIHE.slice(), rueck = REIHE.map(k => k + '-r'), mische = L => { for (let i = L.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }; const A = mische(vor), B = mische(rueck); while (B[0].slice(0, -2) === A.at(-1)) B.push(B.shift()); const L = [...A, ...B].slice(0, rennen), sprint = new Set(rennen < 9 ? [3] : [2, 7]); L.forEach((strecke, i) => K.push({ strecke, sprint: sprint.has(i), wetter: wetterWahl(strecke, R), erg: null })); return K; }
const wetterWahl = (id, R) => { const q = R(), p = STRECKEN[id.replace('-r', '')].regen; return q < p * .35 ? 'regen' : q < p * .7 ? 'wechsel' : q < p * .85 ? 'nass' : q < p ? 'stark' : 'trocken'; };
const START = [null, 6.6, 5.4, 5.9, 4.7, 4.2, 5.0, 6.2, 3.6, 3.2, 2.8];      // durchschnittliche Stufe der anderen Teams am Anfang
export function neueKarriere(o = {}) {
  const saat = o.saat ?? 1, R = zufall(saat * 97 + 11), n = o.n || 22, klasse = o.nachwuchs ? 'nachwuchs' : 'formel'; const K = {
    v: 1, saat, zug: 0, klasse, name: o.name || '', team: { name: o.team || '' }, n, runden: o.runden || 5, format: o.format || 'kurz', staerke: o.staerke ?? 50, waechst: o.waechst !== false, zuzweit: !!o.zuzweit, laenge: o.rennen || 9, saison: 1, rennen: 0, phase: 'saison',
    geld: 260000, ruf: 8, ep: 110, stufen: [2, 2, 2, 3, 2], projekte: [], fabrik: { kanal: 0, pruefstand: 0, fertigung: 0, sim: 0, werbung: 0 }, bauten: [], teams: TEAMS.map((_, t) => t ? { stufen: BEREICHE.map((b, i) => klemm(stelle(START[t] + (R() - .5) * 2.4 + (i === 3 ? 1 : 0)), 0, 9)), kraft: stelle(.8 + (START[t] - 2.8) / 3.8 * .35 + R() * .2) } : null),
    sitze: Array.from({ length: n }, (_, i) => i), leute: {}, vertrag: {}, sponsoren: [], angebot: [], motor: {}, kalender: [], punkte: {}, teampunkte: TEAMS.map(() => 0), siege: {}, rivale: null, post: [], buch: [], saisons: [], statistik: { rennen: 0, siege: 0, podien: 0, pole: 0, punkte: 0, titel: 0, teamtitel: 0, duelle: 0 }, woche: null, zuletzt: null
  }; for (let i = 1; i < n; i++) K.vertrag[K.sitze[i]] = { gehalt: wunschgehalt(K, K.sitze[i]), bis: 1 + (i % 3 ? 1 : 0) }; K.vertrag[1] = { gehalt: K.zuzweit ? 0 : 6000, bis: K.zuzweit ? 999 : klasse === 'nachwuchs' ? 2 : 1 };
  saisonStart(K); melde(K, klasse === 'nachwuchs' ? 'Willkommen in der Nachwuchsserie. Alle fahren das gleiche Auto. Wer hier auffällt, gründet danach ein stärkeres Team.' : 'Dein Team ist gegründet. Das Auto ist noch nicht schnell, aber es gehört dir.', 'gut'); if (klasse === 'formel') { K.angebot = angebote(K); melde(K, 'Drei Firmen wollen auf dein Auto. Such dir unter „Team“ Sponsoren aus.'); } return K;
}
function saisonStart(K) { K.rennen = 0; K.phase = 'saison'; K.kalender = kalender(K.klasse === 'nachwuchs' ? 5 : K.laenge, K.saat + K.saison * 13, K.klasse); K.punkte = {}; K.siege = {}; K.teampunkte = TEAMS.map(() => 0); K.motor = Object.fromEntries(MOTORTEILE.map(t => [t.k, { drin: 0, extra: 0, stueck: [{ nr: 1, ab: 0 }] }])); K.strafe = 0; K.woche = null; waehleRivale(K); }
/* Rivale: der Fahrer eines anderen Teams, der ungefähr so schnell sein dürfte wie du */
function waehleRivale(K) { const e = K.sitze.map((id, i) => ({ id, i, t: -vorsprung(standVon(K, i)) + (1 - koennenAus(K.staerke, i === 0 ? .2 : person(K, id).stil[0])) * 4.1 })), ich = e[0].t, alt = K.rivale?.id, L = e.filter(x => x.i > 1 && x.id !== alt).sort((a, b) => abs(a.t - ich + .15) - abs(b.t - ich + .15)); if (L.length) K.rivale = { id: L[0].id, ich: 0, er: 0 }; }

/* ---- Entwicklung kaufen ---- */
export const projektPreis = (K, b) => { const s = K.stufen[b] + K.projekte.filter(p => p.b === b).length, r = rabatt(K, BEREICHE[b].haus); return s >= STUFE_MAX ? null : { ep: round((26 + s * 8 + s * s * 1.2) * r), geld: round((8000 + s * 2500 + s * s * 600) * r / 500) * 500, dauer: K.fabrik.fertigung >= 2 ? 1 : 2, stufe: s + 1 }; };
export const projektePlatz = K => 2 + (K.fabrik.fertigung >= 3 ? 1 : 0) - K.projekte.length;
export function entwickle(K, b) { const p = projektPreis(K, b); if (!p || projektePlatz(K) < 1 || K.ep < p.ep || !zahle(K, p.geld, 'Entwicklung')) return false; K.ep -= p.ep; K.projekte.push({ b, rest: p.dauer }); return true; }
export function baue(K, k) { const s = K.fabrik[k], p = fabrikPreis(s); if (p === null || K.bauten.some(x => x.k === k) || !zahle(K, p, 'Fabrik')) return false; K.bauten.push({ k, rest: 2 }); return true; }

/* ---- Motorteile ---- */
export const motorLager = (K, k) => { const t = MOTORTEILE.find(t => t.k === k), M = K.motor[k], darf = erlaubt(t, K.kalender.length); return { ...t, M, darf, uebrig: darf - M.stueck.length, strafe: M.stueck.length < darf ? 0 : M.extra ? 5 : 10, preis: round(t.preis * rabatt(K, 'pruefstand') / 500) * 500 }; };
/* Ein neues Stück holen. Mehr als erlaubt heißt Startplatzstrafe: beim ersten Mal zehn Plätze, danach fünf (B8.2.8) */
export function neuesTeil(K, k) { const L = motorLager(K, k); if (!zahle(K, L.preis, 'Motorteile')) return false; if (L.strafe) { K.strafe += L.strafe; L.M.extra++; } L.M.stueck.push({ nr: L.M.stueck.length + 1, ab: 0 }); L.M.drin = L.M.stueck.length - 1; return true; }
export const setzeTeil = (K, k, i) => { K.motor[k].drin = i; };
export const drin = (K, k) => K.motor[k].stueck[K.motor[k].drin];
/* Alte Teile geben weniger Kraft: der Verbrenner bis 2 %, der Akku speichert bis 6 % weniger */
export const motorKraft = K => 1 - .014 * min(1.3, drin(K, 'verbrenner').ab) - .006 * min(1.3, drin(K, 'lader').ab), akkuKraft = K => 1 - .06 * min(1.3, drin(K, 'akku').ab);
/* Wahrscheinlichkeit, dass im nächsten Rennen etwas bricht */
export const defektrisiko = K => 1 - MOTORTEILE.reduce((p, t) => p * (1 - gefahr(drin(K, t.k).ab)), 1);

/* ---- Fahrzeugdaten je Sitz ---- d: das Auto des Spielers oder das Grundauto */
export const datenFuer = (K, i, d, grund = d) => K.klasse === 'nachwuchs' ? nachwuchsWagen(grund) : i < 2 ? wagenStand(d, K.stufen, i ? 1 : motorKraft(K), i ? 1 : akkuKraft(K)) : wagenStand(grund, K.teams[i >> 1].stufen);
/* Einheitsauto der Nachwuchsserie: leichter Motor ohne Elektroantrieb, weniger Abtrieb, für alle gleich */
export const nachwuchsWagen = d => ({ ...d, masse: 700, luftfeld: { ...d.luftfeld, w: d.luftfeld.w.map((v, i) => { const k = i % 11; return k === 0 || k === 3 || k === 6 || k === 9 || k === 10 ? v * .5 : k === 1 || k === 4 || k === 7 ? v * .66 : v; }), cwRest: d.luftfeld.cwRest * .9 }, antrieb: { ...d.antrieb, wirkung: d.antrieb.wirkung * .92, eMax: 0, eMoment: 0, rueck: 0 } });

/* ---- Rennwochenende ---- */
export const jetzt = K => K.kalender[K.rennen] || null;
export function neueWoche(K) { const r = jetzt(K), S = streckeVon(r.strecke), w = neuesWochenende({ format: K.zuzweit ? 'schnell' : r.sprint ? 'sprint' : K.klasse === 'nachwuchs' ? 'kurz' : K.format, n: K.sitze.length, runden: rundenAuf(K.runden, S.laenge), strecke: r.strecke, runde: S.runde, wetter: r.wetter, saat: (K.saat * 131 + K.saison * 1009 + K.rennen * 37) % 1e6 }); w.karriere = true; if (K.strafe) w.strafen[0] = K.strafe; const R = zufall(w.saat + 77); if (K.klasse === 'formel') for (let i = 2; i < K.sitze.length; i++) if (K.rennen > K.kalender.length * .5 && R() < .035) { w.strafen[i] = 10; melde(K, `${person(K, K.sitze[i]).name} bekommt einen zusätzlichen Motor und muss zehn Startplätze nach hinten.`); } if (K.zuzweit) w.gitter = startplaetze(schaetzeQuali(K, w.saat), w.strafen); return K.woche = w; }
/* Vorsprung des Autos auf Platz i, für Zeiten aus der Schätzung. Null ist das Grundauto aus feld.js */
export const zeitvorteil = (K, i) => K.klasse === 'nachwuchs' ? -9 : vorsprung(standVon(K, i)) - vorsprung([5, 5, 5, 10, 5]);
const form = (K, i, R, streu) => -(koennenAus(K.staerke, i === 0 ? .2 : person(K, K.sitze[i]).stil[0]) - 1) * 4.1 - zeitvorteil(K, i) + (R() + R() + R() - 1.5) * streu;
export function schaetzeQuali(K, saat) { const R = zufall(saat * 3 + 1), T = K.sitze.map((_, i) => form(K, i, R, .42)); return T.map((_, i) => i).sort((a, b) => T[a] - T[b]); }
/* Ein Rennen ohne Fahren, aus Auto, Fahrer, Startplatz und Zufall. Für „Simulieren“ und die Tests */
export function rechneRennen(K, gitter, saat) { const R = zufall(saat * 5 + 9), aus = {}, T = K.sitze.map((id, i) => { const q = i === 0 ? defektrisiko(K) + .02 : .025 + person(K, id).stil[2] * .04 + (K.klasse === 'formel' && i > 1 ? (6 - standVon(K, i)[4]) * .004 : 0); if (R() < q) aus[i] = R() < .5 ? 'Motorschaden' : 'Unfall'; return form(K, i, R, .75) + gitter.indexOf(i) * .075 + (aus[i] ? 1000 - R() * 100 : 0); }); return { folge: T.map((_, i) => i).sort((a, b) => T[a] - T[b]), aus }; }

/* ---- Abrechnung ---- nach jedem Rennen und Sprint. e: { k: 'rennen' oder 'sprint', folge: Sitze nach Platz, aus: { Sitz: Grund }, start: Startplatz (1 = vorne), strafe, schaden: Reparatur in €, defekt } */
const PREIS = [52, 40, 33, 28, 24, 21, 18, 16, 14, 12];
export function abrechnen(K, e) {
  const F = K.klasse === 'formel', art = e.k, sprint = art === 'sprint', aus = e.aus || {}, platz = i => e.folge.indexOf(i), z = { k: art, platz: platz(0) + 1, aus: aus[0] || null, punkte: 0, team: 0, posten: [], ziele: [] }, soll = erwartung(K);
  e.folge.forEach((i, p) => { const id = K.sitze[i], q = punkteFuer(p, art, !aus[i]); K.punkte[id] = (K.punkte[id] || 0) + q; K.teampunkte[i >> 1] += q; if (p === 0 && !sprint) K.siege[id] = (K.siege[id] || 0) + 1; if (i === 0) z.punkte = q; if (i < 2) z.team += q; });
  if (!sprint) {
    const st = K.statistik, p = z.platz, da = !aus[0]; st.rennen++; if (da && p === 1) st.siege++; if (da && p < 4) st.podien++; if (e.start === 1) st.pole++; jetzt(K).erg = { folge: e.folge.slice(0, 10).map(i => K.sitze[i]), platz: da ? p : null, start: e.start, kollege: aus[1] ? null : platz(1) + 1 };
    if (K.rivale) { const r = K.sitze.indexOf(K.rivale.id); if (r > 0) { const vorn = platz(0) < platz(r) && da; K.rivale[vorn ? 'ich' : 'er']++; z.rivale = vorn; } }
    z.ruf = stelle(da ? klemm((soll - p) * .55, -2, 4) + (p === 1 ? 3 : p < 4 ? 1.5 : 0) + (z.rivale ? .5 : 0) : -.8, 10);
  } else z.ruf = stelle(klemm((soll - z.platz) * .2, -.5, 1.5), 10);
  K.statistik.punkte += z.punkte; K.ruf = klemm(stelle(K.ruf + z.ruf, 10), 0, 100);
  if (F) {
    const posten = (t, b) => { if (b) { z.posten.push([t, round(b)]); buche(K, b, t); } }, preis = i => aus[i] ? 0 : (PREIS[platz(i)] ?? 7) * 1000 * (sprint ? .3 : 1);
    posten('Preisgeld', preis(0) + preis(1)); if (!sprint) { posten('Startgeld', 24000); for (const s of K.sponsoren) { posten(s.name, s.fest * (1 + .08 * K.fabrik.werbung)); const ok = geschafft(K, s.ziel, e, z); z.ziele.push([s.name, zieltext(K, s.ziel), ok, s.bonus]); if (ok) { s.geschafft++; posten(`Bonus ${s.name}`, s.bonus * (1 + .08 * K.fabrik.werbung)); } } posten('Betrieb', -betrieb(K)); posten(`Gehalt ${person(K, K.sitze[1]).name}`, -(K.vertrag[K.sitze[1]]?.gehalt || 0)); }
    if (e.schaden) posten('Reparatur', -e.schaden * rabatt(K, 'fertigung')); const ep = sprint ? 8 : 72 + max(0, 14 - z.platz) * 3 + K.fabrik.sim * 15 + round(werte(person(K, K.sitze[1]))[2] / 10); K.ep += ep; z.ep = ep;
  }
  if (!sprint) { z.name = streckenname(jetzt(K).strecke); K.zuletzt = z; } else K.sprintZettel = z; return z;
}
function geschafft(K, x, e, z) { const da = !z.aus; switch (x.art) { case 'platz': return da && z.platz <= x.wert; case 'quali': return !!e.start && e.start <= x.wert; case 'punkte': return z.team >= x.wert; case 'rivale': return !!z.rivale; case 'sauber': return da && !e.strafe && !e.schaden; case 'beide': return da && !(e.aus || {})[1]; default: return false; } }

/* Nach dem Rennen geht die Welt weiter: Teile altern, Projekte werden fertig, andere entwickeln auch, Sponsoren gehen und kommen. Wer weit hinter dem besten Auto liegt, schaut sich mehr ab und holt schneller auf */
export function weiter(K, e = {}) {
  const R = wuerfel(K), neu = []; if (K.klasse === 'formel') {
    for (const t of MOTORTEILE) drin(K, t.k).ab = stelle(drin(K, t.k).ab + verschleiss(K, t), 1000); if (e.defekt) { drin(K, 'verbrenner').ab = max(1.2, drin(K, 'verbrenner').ab); melde(K, 'Der Verbrennungsmotor ist hinüber. Du brauchst einen anderen.', 'schlecht'); } K.strafe = 0;
    for (const p of K.projekte) if (--p.rest <= 0) { K.stufen[p.b] = min(STUFE_MAX, K.stufen[p.b] + 1); neu.push(p.b); melde(K, `${BEREICHE[p.b].name}: Stufe ${K.stufen[p.b]} ist fertig und eingebaut.`, 'gut'); } K.projekte = K.projekte.filter(p => p.rest > 0);
    for (const b of K.bauten) if (--b.rest <= 0) { K.fabrik[b.k]++; melde(K, `${FABRIK.find(f => f.k === b.k).name}: Stufe ${K.fabrik[b.k]} ist eröffnet.`, 'gut'); } K.bauten = K.bauten.filter(b => b.rest > 0);
    const spitze = max(...K.sitze.map((_, i) => vorsprung(standVon(K, i)))); K.teams.forEach((T, t) => { if (!T || t >= K.sitze.length / 2) return; const s = (1 + klemm((spitze - vorsprung(T.stufen)) * 1.1, 0, 1.5) * .9) * R() * (2.3 / K.kalender.length) * 2 * T.kraft, b = floor(R() * 5), vor = T.stufen[b]; T.stufen[b] = stelle(min(STUFE_MAX, vor + s * (1.35 - vor / STUFE_MAX) * 2.4)); if (T.stufen[b] - vor > 1.15) melde(K, `${TEAMS[t].name} bringt ein großes Paket: ${BEREICHE[b].name}.`); });
    for (const s of K.sponsoren) s.rennen--; for (const s of K.sponsoren.filter(s => s.rennen <= 0)) melde(K, `Der Vertrag mit ${s.name} ist zu Ende. Ziel ${s.geschafft} Mal geschafft.`); K.sponsoren = K.sponsoren.filter(s => s.rennen > 0); K.angebot = angebote(K);
    if (K.geld < 0 && !K.gerettet) { K.gerettet = K.saison; buche(K, 150000, 'Rettungsgeld'); K.ruf = max(0, K.ruf - 6); melde(K, 'Das Konto war leer. Die Rennserie hilft einmal je Saison mit 150.000 €, das kostet Ansehen.', 'schlecht'); }
  }
  K.woche = null; K.sprintZettel = null; K.rennen++; if (K.rivale && K.rennen < K.kalender.length && abs(K.rivale.ich - K.rivale.er) >= 5) { const alt = person(K, K.rivale.id).name, gut = K.rivale.ich > K.rivale.er; if (gut) { K.statistik.duelle++; K.ruf = min(100, K.ruf + 3); } waehleRivale(K); melde(K, `${gut ? 'Du hast das Duell gegen' : 'Das Duell gegen'} ${alt} ${gut ? 'gewonnen' : 'ist verloren'}. Neuer Rivale: ${person(K, K.rivale.id).name}.`, gut ? 'gut' : 'info'); } if (K.rennen >= K.kalender.length) saisonEnde(K); return neu;
}

/* ---- Tabellen ---- Gleichstand: mehr Siege zuerst, dann die Reihenfolge der Sitze */
export const fahrertabelle = K => K.sitze.map((id, i) => ({ id, i, punkte: K.punkte[id] || 0, siege: K.siege[id] || 0 })).sort((a, b) => b.punkte - a.punkte || b.siege - a.siege || a.i - b.i);
export const teamtabelle = K => TEAMS.map((_, t) => ({ t, punkte: K.teampunkte[t] })).filter(x => x.t < K.sitze.length / 2).sort((a, b) => b.punkte - a.punkte || a.t - b.t);

/* ---- Saisonende und Winter ---- */
const PRAEMIE = [420, 350, 300, 260, 225, 195, 165, 140, 120, 100, 85];
function saisonEnde(K) {
  const F = fahrertabelle(K), T = teamtabelle(K), platz = F.findIndex(x => x.id === 0) + 1, tp = T.findIndex(x => x.t === 0) + 1, z = { saison: K.saison, klasse: K.klasse, platz, team: tp, punkte: K.punkte[0] || 0, sieger: F[0].id, siegerTeam: T[0].t }; K.phase = 'winter'; if (platz === 1) { K.statistik.titel++; K.ruf = min(100, K.ruf + 10); } if (K.klasse === 'formel') { z.praemie = round(PRAEMIE[tp - 1] * 1000); buche(K, z.praemie, 'Prämie Teamwertung'); if (tp === 1) K.statistik.teamtitel++; }
  if (K.rivale) { z.duell = [K.rivale.ich, K.rivale.er]; if (K.rivale.ich > K.rivale.er) { K.statistik.duelle++; K.ruf = min(100, K.ruf + 4); } } if (K.waechst && K.klasse === 'formel') { const q = platz / F.length; K.staerke = klemm(K.staerke + (q <= .15 ? 6 : q <= .35 ? 3 : q > .85 ? -3 : 0), 0, 100); } K.saisons.push(z); melde(K, platz === 1 ? 'Du bist Meister!' : `Saison ${K.saison} ist vorbei: Platz ${platz} in der Fahrerwertung.`, platz < 4 ? 'gut' : 'info');
}
/* Nächste Saison: Verträge laufen aus, Fahrer wechseln, das neue Reglement schiebt alle Autos etwas zusammen */
export function naechsteSaison(K) {
  if (K.phase !== 'winter') return false; if (K.klasse === 'nachwuchs') return gruende(K); const R = wuerfel(K); K.saison++; K.gerettet = 0; K.stufen = K.stufen.map(s => round(s * .66 + 1.4)); K.projekte = []; K.teams.forEach((T, t) => { if (!T) return; T.stufen = T.stufen.map(s => stelle(s * .68 + 1.35 + (R() - .5) * 1.1)); T.kraft = stelle(klemm(T.kraft + (R() - .5) * .3, .65, 1.25)); });
  for (const id of Object.keys(K.vertrag).map(Number)) if (id) { const p = person(K, id); K.leute[id] = { k: klemm(stelle(p.stil[0] + (R() - .5) * .24), -1, 1) }; }
  const frei = []; for (let i = 2; i < K.sitze.length; i++) { const id = K.sitze[i]; if ((K.vertrag[id]?.bis ?? 0) < K.saison) frei.push(i); } const topf = frei.map(i => K.sitze[i]).concat(FREIE.map((_, f) => 22 + f).filter(id => !K.sitze.includes(id))).sort((a, b) => person(K, b).stil[0] - person(K, a).stil[0] + (R() - .5) * .5); frei.sort((a, b) => vorsprung(standVon(K, b)) - vorsprung(standVon(K, a))); for (const i of frei) { const neu = topf.shift(), alt = K.sitze[i]; K.sitze[i] = neu; K.vertrag[neu] = { gehalt: wunschgehalt(K, neu), bis: K.saison + floor(R() * 2) }; if (neu !== alt) melde(K, `${person(K, neu).name} fährt jetzt für ${TEAMS[i >> 1].name}.`); }
  if ((K.vertrag[K.sitze[1]]?.bis ?? 0) < K.saison) { const alt = K.sitze[1], g = wunschgehalt(K, alt); K.vertrag[alt] = { gehalt: g, bis: K.saison }; melde(K, `${person(K, alt).name} bleibt ein weiteres Jahr für ${euro(g)} je Rennen.`); } saisonStart(K); melde(K, `Saison ${K.saison} beginnt. Neue Regeln haben alle Autos näher zusammengebracht.`); return true;
}
/* Aus der Nachwuchsserie ins eigene Team: Der Platz in der Meisterschaft entscheidet über Startgeld und Ansehen */
function gruende(K) { const p = K.saisons.at(-1).platz, extra = max(0, 9 - p); K.klasse = 'formel'; K.saison++; K.ruf = klemm(K.ruf + extra * 1.5, 8, 40); K.geld = 260000 + extra * 22000; K.ep = 110 + extra * 12; saisonStart(K); K.angebot = angebote(K); melde(K, `Aufstieg! Als ${p === 1 ? 'Meister' : p + '.'} der Nachwuchsserie gründest du dein Team mit ${euro(K.geld)}.`, 'gut'); return true; }
/* Teamkollegen verpflichten. Während der Saison nur freie Fahrer, dafür ist eine Ablöse von zwei Rennen fällig */
export function verpflichte(K, id, gehalt, saisons = 1) { if (!markt(K).includes(id) || antwort(K, id, gehalt, saisons) !== 1) return false; const alt = K.sitze[1], imWinter = K.phase === 'winter'; if (!imWinter && !zahle(K, (K.vertrag[alt]?.gehalt || 0) * 2, 'Ablöse')) return false; const wo = K.sitze.indexOf(id); K.sitze[1] = id; if (wo > 0) K.sitze[wo] = alt; K.vertrag[id] = { gehalt, bis: K.saison + saisons - (imWinter ? 0 : 1) }; melde(K, `${person(K, id).name} fährt jetzt für dich.`, 'gut'); return true; }
export const verlaengere = (K, gehalt, saisons = 1) => { const id = K.sitze[1]; if (antwort(K, id, gehalt, saisons) !== 1) return false; K.vertrag[id] = { gehalt, bis: K.saison + saisons }; return true; };
export function nimmSponsor(K, i) { if (K.sponsoren.length >= PLAETZE || !K.angebot[i]) return false; const s = K.angebot.splice(i, 1)[0]; K.sponsoren.push(s); melde(K, `${s.name} klebt jetzt auf deinem Auto.`, 'gut'); return true; }
/* Ganzes Wochenende rechnen lassen. Liefert den Zettel des Hauptrennens */
export function simuliere(K) { const w = K.woche || neueWoche(K), G = startplaetze(schaetzeQuali(K, w.saat), w.strafen); let z; for (const k of w.sitzungen.some(s => s.k === 'sprint' && !s.fertig) ? ['sprint', 'rennen'] : ['rennen']) { const g = (k === 'sprint' ? w.gitterSprint : w.gitter) || G, e = rechneRennen(K, g, w.saat + (k === 'sprint' ? 1 : 0)); const defekt = e.aus[0] === 'Motorschaden'; z = abrechnen(K, { k, ...e, start: g.indexOf(0) + 1, schaden: e.aus[0] === 'Unfall' ? 24000 : 0, defekt }); if (k === 'rennen') weiter(K, { defekt }); } return z; }
