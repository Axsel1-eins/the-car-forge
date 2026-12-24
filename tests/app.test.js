// Installierbar und offline: Die Liste im Offline-Speicher muss zu den Dateien passen, die das Spiel wirklich lädt
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path';
test('Offline-Speicher enthält jede Datei, die das Spiel lädt, und keine, die es nicht gibt', () => {
  const t = fs.readFileSync('sw.js', 'utf8'), liste = Function(t.match(/const SPEICHER[\s\S]*?;\n/)[0] + 'return DATEIEN;')().filter(d => d !== './'); for (const d of liste) assert.ok(fs.existsSync(d), d + ' fehlt');
  const seite = fs.readFileSync('index.html', 'utf8'), offen = [...seite.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(d => d !== 'icon-apple.png'), gesehen = new Set(); while (offen.length) { const d = offen.pop(); if (gesehen.has(d)) continue; gesehen.add(d); if (d.endsWith('.js')) for (const m of fs.readFileSync(d, 'utf8').matchAll(/(?:from|import)\s*'(\.[^']+)'/g)) offen.push(path.posix.join(path.posix.dirname(d), m[1])); }
  assert.ok(gesehen.size > 12, [...gesehen].join()); for (const d of gesehen) assert.ok(liste.includes(d), d + ' steht nicht im Offline-Speicher');
});
test('Manifest: Symbole vorhanden und in der angegebenen Größe', () => { const m = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8')); assert.equal(m.name, 'The Car Forge'); for (const i of m.icons) { const b = fs.readFileSync(i.src); assert.equal(b.readUInt32BE(16) + 'x' + b.readUInt32BE(20), i.sizes, i.src); } });
