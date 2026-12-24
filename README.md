# The Car Forge

Ein Formel-Rennspiel im Browser mit echter Fahrphysik. Später baust du deine Fahrzeugteile selbst, und jede Entscheidung wirkt sich auf das Fahren aus.

**Spielen:** https://axsel1-eins.github.io/the-car-forge/

## Was schon geht (Meilenstein 1)

- Ein Formelwagen auf dem Werkskurs, einer erfundenen Teststrecke mit 4,3 km
- Fahrphysik mit 500 Schritten je Sekunde: Reifen mit Schlupf, Federung, Abtrieb, Verbrennungsmotor mit Hybrid, Differential, Bremsen
- Tastatur, Controller mit Vibration, Lenkrad mit Pedalen, Touch und Neigen
- Fahrhilfen: Automatik, Schlupfregelung, Blockierschutz, Lenkhilfe, Ideallinie
- Als App installierbar und nach dem ersten Laden ohne Internet spielbar
- Messwerte beim Fahren, fünf Kameras, Motorsound, Rundenzeiten
- „Fehler melden“ stellt alle nötigen Angaben als Text zum Kopieren zusammen

Was noch kommt, steht im [Plan](PLAN.md). Es ist kein offizielles Produkt der Formel 1 oder der FIA, alle Namen und Strecken sind erfunden.

## Entwickeln

Keine Zusatzpakete, kein Bauschritt, nur Node.js ab Version 22 für die Tests.

```
npm test      # prüft die Physik gegen Referenzwerte
```

Zum Spielen am eigenen Rechner braucht es einen kleinen Webserver im Projektordner, weil Browser Module nicht direkt von der Festplatte laden.

## Rechte

Das Spiel und die Website darfst du spielen und teilen, aber nicht kopieren oder selbst veröffentlichen. Nur die Physik-Engine in `src/kern/` dürfen andere verwenden, solange sie damit kein Geld verdienen. Genau steht es in [LICENSE.md](LICENSE.md).
