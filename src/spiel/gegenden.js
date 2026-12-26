/* Wie die Gegend um eine Strecke aussieht. Nur Bild, die Physik kennt das nicht. Was fehlt, ist wie im Hügelland.
   wiese: Streifen neben der Straße, land: Boden weiter weg (zwei Töne), fern: Boden ganz hinten, fels: steile Hänge
   huegel, weit: Höhe der Hügel nah und fern, dichte: wie viele Bäume, baeume: Anteile Laubbaum, kleiner Laubbaum, Tanne, kleine Tanne, Palme
   meer: Richtung zur See und Höhe des Wassers, berge: Höhe, Schneegrenze, Tafelberge und Farben, haeuser: 'stadt' oder 'dorf' */
const GRUND = { wiese: ['#414f2b', '#485831'], kies: '#94815f', land: ['#43522d', '#646a3c'], fern: '#2f5426', fels: '#6f6a58', huegel: 1, weit: 1, dichte: 1, nah: 11, tief: 230, baeume: null, gras: true, fest: false, meer: null, haeuser: null, berge: { hoch: 1, unten: '#36502c', oben: '#6d705f' } };
const G = {
  huegel: {},
  kueste: { wiese: ['#4f5a30', '#57633a'], land: ['#56612f', '#857b4c'], fern: '#4a6233', fels: '#8c8069', huegel: .55, weit: .5, dichte: .5, baeume: [.25, .3, .5, 1, 0], meer: { zu: [.42, .907], y: -9 }, haeuser: 'dorf', zahl: 34, putz: ['#e9e4d8', '#e6d3b5', '#dfe4e6', '#e8c9a8'], dach: '#a4502f', berge: { hoch: .55, unten: '#4a5a38', oben: '#7c7a68' } },
  wueste: { wiese: ['#a07c49', '#a88350'], kies: '#b0976a', land: ['#a77f49', '#bf955c'], fern: '#b08352', fels: '#8a5836', huegel: 1.15, weit: .7, dichte: .2, baeume: [0, 0, 0, 0, 1], gras: false, haeuser: 'zelte', zahl: 26, berge: { hoch: .85, tafel: true, unten: '#93633f', oben: '#b98a62' } },
  alpen: { wiese: ['#435729', '#4b6030'], land: ['#46592c', '#5d6b3b'], fern: '#29482a', fels: '#75726c', huegel: 1.6, weit: 2.6, dichte: 1.35, baeume: [0, .06, 1, 1, 0], haeuser: 'dorf', zahl: 16, putz: ['#efe9dc', '#7a5636', '#6d4a2e'], dach: '#4c3a2e', berge: { hoch: 2.1, schnee: 430, unten: '#35482f', oben: '#77756f' } },
  stadt: { wiese: ['#56585b', '#5b5d60'], kies: '#6a6c6f', land: ['#37393c', '#424447'], fern: '#2d2f33', fels: '#55575a', huegel: .06, weit: .1, dichte: .22, nah: 9, baeume: [1, 1, 0, 0, 0], gras: false, fest: true, haeuser: 'stadt', berge: { hoch: .3, unten: '#1f2329', oben: '#2b3038' } },
  wald: { wiese: ['#3b4a26', '#42532b'], land: ['#384824', '#4f5a30'], fern: '#23421f', huegel: .55, weit: .6, dichte: 2, nah: 5, tief: 105, baeume: [1, .8, .5, .35, 0], berge: { hoch: .32, unten: '#2b4425', oben: '#3f5534' } }
};
export const gegend = S => { const k = S.plan.land || 'huegel'; if (!G[k]) return GRUND; const g = { ...GRUND, ...G[k] }; g.berge = { ...GRUND.berge, ...(G[k].berge || {}) }; return g; };
/* Wo das Meer beginnt: Anteil 0 bis 1 an einem Ort, m ist der Abstand zur Strecke */
export function seeseite(S, g) { if (!g.meer) return null; const [a, b] = g.meer.zu; let weit = -1e9; for (let i = 0; i < S.N; i += 6) weit = Math.max(weit, S.x[i] * a + S.z[i] * b); const w = q => { q = q < 0 ? 0 : q > 1 ? 1 : q; return q * q * (3 - 2 * q); }; return (X, Z, m) => w((m - 44) / 100) * w((X * a + Z * b - weit + 330) / 170); }
