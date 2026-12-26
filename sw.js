/* Offline spielen: Beim ersten Besuch wird alles gespeichert. Mit Internet kommt immer die neueste Fassung, ohne Internet die gespeicherte.
   Damit nie alte und neue Dateien gemischt werden, holt jeder Seitenaufruf entweder alles aus dem Netz oder alles aus dem Speicher. */
const SPEICHER = 'car-forge-12', DATEIEN = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'src/spiel/stil.css', ...['spiel', 'modelle', 'wagen', 'umwelt', 'boxenhaus', 'sicherheitsauto', 'texturen', 'grafik', 'bild', 'eingabe', 'klang', 'raumklang', 'funktexte', 'funk', 'stimme', 'funker', 'messen', 'reifenbox', 'windkanal', 'kanal-rechner', 'arbeiter', 'halle', 'rechnen', 'bausteine', 'werkstatt', 'boxencrew', 'crewhilfe', 'fahrhilfen', 'geist', 'zuzweit', 'rennbetrieb', 'wetterbild', 'szenarien', 'streckenwahl', 'karriereseite', 'gegenden', 'wochenendseite', 'schnellmenue'].map(n => `src/spiel/${n}.js`), ...['mathe', 'koerper', 'reifen', 'antrieb', 'auto', 'daten', 'strecke', 'strecken', 'karriere', 'fahrer', 'gummi', 'wetter', 'luft', 'wirbel', 'form', 'rohling-luft', 'sog', 'lenker', 'teile', 'entwurf', 'regeln', 'setup', 'messfahrt', 'ingenieur', 'teams', 'stoss', 'gegner', 'rennen', 'wochenende', 'feld'].map(n => `src/kern/${n}.js`), ...['addons/csm/CSMFrustum', 'addons/csm/CSMShadowNode', 'addons/math/Halton', 'addons/tsl/display/BloomNode', 'addons/tsl/display/GTAONode', 'addons/tsl/display/TAAUNode', 'addons/tsl/utils/TAAUtils', 'addons/utils/Reprojection', 'three.core', 'three.nodes', 'three.tsl', 'three.webgpu'].map(n => `lib/three/${n}.js`)];
let ohneNetz = false;
self.addEventListener('install', e => { e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('car-forge-') && n !== SPEICHER).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return; e.respondWith(hole(r, r.mode === 'navigate'));
});
async function hole(r, seite) {
  const c = await caches.open(SPEICHER), alt = () => c.match(seite ? './' : r, { ignoreSearch: true }); if (!seite && ohneNetz) { const a = await alt(); if (a) return a; }
  try {
    const zu = new AbortController(), wecker = seite ? setTimeout(() => zu.abort(), 4000) : 0, n = await fetch(seite ? r.url : r, { signal: zu.signal, cache: 'no-cache' }); clearTimeout(wecker); if (seite) ohneNetz = false; if (n.ok) { c.put(seite ? './' : r, n.clone()); return n; } const a = await alt(); return a || n;
  } catch (f) { if (seite) ohneNetz = true; const a = await alt(); if (a) return a; throw f; }
}
