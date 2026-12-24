// Verbrenner, Elektromotor und Speicher gegen die FIA-Technikregeln 2026, Ausgabe 17
import test from 'node:test'; import assert from 'node:assert';
import { Antrieb, strom, eGrenze } from '../src/kern/antrieb.js'; import { Auto, eingabe, DT } from '../src/kern/auto.js'; import { ROHLING } from '../src/kern/daten.js'; import { Ebene } from '../src/kern/strecke.js';
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (±${tol})`);

test('Kraftstoffstrom und Leistung des Elektromotors folgen den Formeln aus Artikel C5.2', () => {
  assert.equal(strom(12000), 3000); nah(strom(10500), 3000, 1e-9, 'Grenze'); nah(strom(6000), 1785, 1e-9, '6000'); for (const [v, k, u] of [[100, 350, 350], [290, 350, 350], [300, 300, 350], [337.5, 112.5, 350], [340, 100, 300], [345, 0, 200], [355, 0, 0], [380, 0, 0]]) { nah(eGrenze(v, false), k, 1e-9, v + ' km/h'); nah(eGrenze(v, true), u, 1e-9, v + ' km/h beim Überholen'); }
});

test('Verbrenner: 400 kW aus 3000 MJ/h zwischen 10 500 und 12 500 Umdrehungen, darunter und darüber weniger', () => {
  const m = new Antrieb(ROHLING.antrieb), P = n => m.voll(n) * n / 9.5493 / 1000; nah(P(11000), 400, 1, '11 000'); nah(P(12400), 400, 1, '12 400'); assert.ok(P(8000) < 330 && P(8000) > 270); assert.ok(P(13400) < 380); assert.equal(ROHLING.antrieb.gaenge.length, 8); for (let i = 1; i < 8; i++) assert.ok(ROHLING.antrieb.gaenge[i] < ROHLING.antrieb.gaenge[i - 1] * .92, 'jeder Gang ist deutlich länger');
});

test('Energie: Was der Elektromotor abgibt, fehlt im Speicher; Bremsen lädt höchstens mit 350 kW, nie über 4 MJ', () => {
  const a = new Auto(ROHLING, new Ebene(), { abs: 1 }).stelle(0, 0, 40, 4), e = { ...eingabe(), gas: 1, ers: 2 }, m = a.antrieb; let E = 0, max = 0; const s0 = m.soc; for (let i = 0; i < 1500; i++) { a.schritt(e); E += m.PE * DT; max = Math.max(max, m.PE); } nah((s0 - m.soc) * .95, E, E * .001, 'Bilanz'); assert.ok(max <= 350001 && max > 340000); e.gas = 0; e.bremse = .6; let min = 0; const s1 = m.soc; for (let i = 0; i < 700; i++) { a.schritt(e); min = Math.min(min, m.PE); assert.ok(m.soc <= 4e6); } assert.ok(min >= -350001 && min < -250000, 'lädt mit ' + min); assert.ok(m.soc > s1); nah(m.geladen, m.soc - s1, 1, 'gezählt');
});

test('Start aus dem Stand: Der Elektromotor hilft erst ab 50 km/h, die Kupplung greift von selbst, der Motor stirbt nicht ab', () => {
  const a = new Auto(ROHLING, new Ebene(), { tc: 1 }).stelle(0), e = { ...eingabe(), gas: 1 }, m = a.antrieb; for (let i = 0; i < 1500; i++) { a.schritt(e); if (a.kmh < 50) assert.equal(m.PE, 0); assert.ok(m.n > 3500, 'Drehzahl ' + m.n); } assert.ok(a.kmh > 95); e.gas = 0; e.bremse = 1; for (let i = 0; i < 2500; i++) a.schritt(e); assert.ok(Math.abs(a.kmh) < .5 && m.n > 3500, 'steht mit laufendem Motor'); assert.equal(m.gang, 1);
});

test('Schalten: Hochdrehen über die Grenze wird verweigert, von Hand geht jeder Gang einzeln', () => {
  const a = new Auto(ROHLING, new Ebene(), { automatik: false }).stelle(0, 0, 80, 8), e = eingabe(), m = a.antrieb; for (let i = 0; i < 6; i++) { for (let j = 0; j < 60; j++) a.schritt(e); a.schritt({ ...e, runter: true }); } assert.ok(m.gang >= 5, 'bei fast 290 km/h nicht in den ' + m.gang + '. Gang'); assert.ok(m.n < ROHLING.antrieb.begrenzer + 400); const g = m.gang; for (let j = 0; j < 100; j++) a.schritt(e); a.schritt({ ...e, hoch: true }); assert.equal(m.gang, g + 1);
});
