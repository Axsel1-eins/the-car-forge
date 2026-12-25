/* Rechnet das Kennfeld des Rohlings neu und legt es in src/kern/rohling-luft.js ab. Aufruf: npm run luft
   Nötig, sobald sich form.js, luft.js oder wirbel.js ändern. Der Test „Kennfeld passt zum Entwurf“ merkt, wenn es vergessen wurde. */
import fs from 'node:fs'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { ENTWURF } from '../src/kern/form.js'; import { kennfeld, stuetze, STUETZEN } from '../src/kern/luft.js'; import { ROHLING } from '../src/kern/daten.js';
if (!isMainThread) parentPort.on('message', nr => parentPort.postMessage([nr, stuetze(ENTWURF, ROHLING, nr)])); else {
  const t = Date.now(), S = []; let dran = 0, fertig = 0; await new Promise((ja, nein) => { for (let i = 0; i < 6; i++) { const w = new Worker(new URL(import.meta.url)); w.on('error', nein); const los = () => dran < STUETZEN ? w.postMessage(dran++) : w.terminate(); w.on('message', ([nr, r]) => { S[nr] = r; if (++fertig === STUETZEN) ja(); los(); }); los(); } });
  const k = kennfeld(ENTWURF, ROHLING, S); fs.writeFileSync(new URL('../src/kern/rohling-luft.js', import.meta.url), `/* Kennfeld des Rohlings, gerechnet mit „npm run luft“. Nicht von Hand ändern */\nexport const ROHLING_LUFT = ${JSON.stringify(k).replace(/([\[,:-])0\./g, '$1.')};\n`); console.log('fertig in', ((Date.now() - t) / 1000).toFixed(1), 's,', k.w.length, 'Werte');
}
