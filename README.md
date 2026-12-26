# The Car Forge

Ein Formel-Rennspiel im Browser mit echter Fahrphysik. Du baust deine Fahrzeugteile selbst, und jede Entscheidung wirkt sich auf das Fahren aus.

**Spielen:** https://axsel1-eins.github.io/the-car-forge/

## Was schon geht

- Sechs erfundene Strecken, jede auch rückwärts: Werkskurs, Kap Kupfer am Meer, Dünenkessel in der Wüste, Firnpass im Gebirge, Nachtviertel in der Stadt und Auwald
- Fahrphysik mit 500 Schritten je Sekunde: Reifen mit Schlupf, Federung, Abtrieb, Verbrennungsmotor mit Hybrid, Differential, Bremsen
- Aerodynamik aus der Form des Autos: Flügel mit dem Wirbelgitterverfahren, Unterboden als Kanal, Klappen, die auf Geraden flach werden, und Windschatten
- Werkstatt: Flügel, Unterboden und Aufhängung selbst formen, Material wählen, auf dem Prüfstand bis zum Bruch belasten, einbauen, speichern und als Link teilen
- Aufhängung mit echten Querlenkern: Aus den Anlenkpunkten folgen Sturz, Spur, Rollzentrum und die Kräfte in jeder Strebe. Zu schwache Teile brechen beim Fahren
- Reglement mit Abnahme: Maße, Gewicht, Belastungstest und Budget. Wer dagegen verstößt, erfährt genau, was zu ändern ist. Freies Bauen geht auch
- Setup: Flügel, Federn, Stabilisatoren, Bremsbalance, Differential, Reifendruck, Sturz und Sprit. Jede Änderung wird sofort auf einer Testfläche nachgefahren
- Renningenieur: schreibt beim Fahren mit, erklärt Probleme und schlägt nachgerechnete Änderungen vor, ganz ohne Dienst von außen
- Windkanal: Flügel einstellen, Rauch und Druck ansehen, zwei Versionen vergleichen, ins Auto übernehmen
- Tastatur, Controller mit Vibration, Lenkrad mit Pedalen, Touch und Neigen
- Reifen mit Temperatur, Druck und Verschleiß, fünf Mischungen, dazu Gummi, der sich auf der Ideallinie sammelt
- Rennen gegen bis zu 21 Gegner, die im gleichen Auto mit der gleichen Physik sitzen, mit einstellbarer Stärke und eigenem Fahrstil
- Ganzes Wochenende oder nur das Rennen: Training mit Programmen, Qualifying in drei Teilen, Sprint, Startampel, Boxenstopps, Flaggen, Safety Car, Strafen, Parc fermé
- Wetter, das wirklich auf der Straße liegt: Wasser läuft ab, die Linie trocknet zuerst, dazu Intermediates, Regenreifen, Regenradar und Gischt
- Vierzehn Herausforderungen mit Medaillen, zum Beispiel im Regen von Platz 15 aufs Podium
- Karriere über mehrere Saisons: eigenes Team gründen oder im Nachwuchs anfangen, Sponsoren, Entwicklung, Fabrik, begrenzte Motorteile, Fahrerverträge, Rivalen, auch zu zweit
- Boxenfunk auf Deutsch und Englisch mit Stimme und Untertiteln: meldet Abstände, Reifen, Wetter, Flaggen und antwortet auf Fragen
- Raumklang: Motoren der Gegner mit Richtung und Dopplereffekt, Publikum, Regen, Randsteine, Boxenstopp
- Zurückspulen nach Fehlern, Zeitfahren gegen die eigene beste Runde als Ghost
- Zu zweit am geteilten Bildschirm, mit einer Tastatur oder Controllern
- Fahrhilfen: Ideallinie, die Tempo und Bremspunkt anzeigt, Kurvenschild, Bremshilfe, Gangempfehlung, Automatik, Schlupfregelung, Blockierschutz, Lenkhilfe
- Als App installierbar und nach dem ersten Laden ohne Internet spielbar
- Messwerte beim Fahren, fünf Kameras, Motorsound, Rundenzeiten mit Reifenzustand
- Große Grafik mit WebGPU (sonst WebGL2): glänzender Lack, Schatten, Tribünen mit Zuschauern, Tag, Abend, Nacht und Regen
- Vier Grafikstufen, das Spiel sucht die passende selbst; in den Einstellungen gibt es einen Grafik-Test mit Messwerten
- „Fehler melden“ stellt alle nötigen Angaben als Text zum Kopieren zusammen

Was noch kommt, steht im [Plan](PLAN.md). Es ist kein offizielles Produkt der Formel 1 oder der FIA, alle Namen und Strecken sind erfunden.

## Entwickeln

Kein Bauschritt, nur Node.js ab Version 22 für die Tests.

```
npm test      # prüft die Physik gegen Referenzwerte
npm run luft  # rechnet das Kennfeld neu, nötig nach Änderungen an der Form oder am Aerodynamik-Kern
```

Zum Spielen am eigenen Rechner braucht es einen kleinen Webserver im Projektordner, weil Browser Module nicht direkt von der Festplatte laden.

## Rechte

Die 3D-Bibliothek [three.js](https://threejs.org/) in `lib/three/` steht unter der MIT-Lizenz, siehe `lib/three/LICENSE`.

Das Spiel und die Website darfst du spielen und teilen, aber nicht kopieren oder selbst veröffentlichen. Nur die Physik-Engine in `src/kern/` dürfen andere verwenden, solange sie damit kein Geld verdienen. Genau steht es in [LICENSE.md](LICENSE.md).
