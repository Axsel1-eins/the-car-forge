// Die eigenen Rechenfunktionen gegen die des Rechners
import test from 'node:test'; import assert from 'node:assert';
import * as K from '../src/kern/mathe.js';

const nah = (a, b, rel, was) => assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), `${was}: ${a} statt ${b}`);

test('Sinus, Kosinus, Arkustangens, Potenz und Logarithmus stimmen auf 15 Stellen', () => {
  const R = K.zufall(7);
  for (let i = 0; i < 40000; i++) {
    const x = (R() - .5) * 400, u = (R() - .5) * 60, p = R() * 1e4 + 1e-9, y = (R() - .5) * 20, a = 10 ** ((R() - .5) * 12) * (R() < .5 ? -1 : 1);
    nah(K.sin(x), Math.sin(x), 4e-15, 'sin ' + x); nah(K.cos(x), Math.cos(x), 4e-15, 'cos ' + x); nah(K.atan(a), Math.atan(a), 1e-15, 'atan ' + a);
    nah(K.atan2(x, y), Math.atan2(x, y), 1e-15, 'atan2'); nah(K.exp(u), Math.exp(u), 1e-15, 'exp ' + u); nah(K.log(p), Math.log(p), 1e-15, 'log ' + p); nah(K.tanh(y), Math.tanh(y), 2e-15, 'tanh'); nah(K.pow(p, .7), p ** .7, 1e-14, 'pow');
  }
  assert.equal(K.atan2(0, -1), Math.PI); assert.equal(K.log(1), 0); assert.equal(K.exp(0), 1); assert.equal(K.sin(0), 0); assert.equal(K.cos(0), 1); nah(K.asin(.3), Math.asin(.3), 1e-15, 'asin'); assert.equal(K.asin(2), K.PI / 2); nah(K.log(1e-310), Math.log(1e-310), 1e-13, 'winzig');
});

test('Der Kern benutzt nirgends Rechenfunktionen, die je nach Browser verschieden runden', async () => {
  const fs = await import('node:fs'); for (const f of fs.readdirSync('src/kern').filter(f => f.endsWith('.js'))) { const t = fs.readFileSync('src/kern/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), m = t.match(/Math\.(sin|cos|tan|atan2?|asin|acos|exp|log\w*|pow|tanh|sinh|cosh|hypot|cbrt|random)\b|\*\*|Date\b|performance\b/g); assert.equal(m, null, f + ': ' + m); }
});

test('Feste Prüfzahl: Diese Werte müssen auf jedem Gerät bis aufs letzte Bit gleich herauskommen', () => {
  const v = new DataView(new ArrayBuffer(8)); let h = 2166136261; const dazu = x => { v.setFloat64(0, x); for (let i = 0; i < 8; i++) h = Math.imul(h ^ v.getUint8(i), 16777619) >>> 0; }; const R = K.zufall(1);
  for (let i = 0; i < 5000; i++) { const x = (R() - .5) * 200; dazu(K.sin(x)); dazu(K.cos(x)); dazu(K.atan(x)); dazu(K.exp(x / 10)); dazu(K.log(Math.abs(x) + 1e-6)); } assert.equal(h, 122300035, 'Prüfzahl');
});
