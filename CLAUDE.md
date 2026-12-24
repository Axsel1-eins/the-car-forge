# The Car Forge

Zu Beginn jeder Sitzung lesen, laufend aktualisieren. Antworten und Spieltexte auf Deutsch, einfach formuliert.

## Stand
- 24.12.2026: **Meilenstein 1 fertig:** ein Auto auf dem Werkskurs, alle Eingabearten, Messwerte, einfacher Motorsound, Autopilot, Menüs, „Fehler melden“. 37 Tests, darunter 90 Unfälle und ein nachgebauter Tastaturfahrer.
- Online: https://axsel1-eins.github.io/the-car-forge/ (öffentliches Repository, Rechte siehe unten, beides vom Besitzer freigegeben).

## Aufbau
- `src/kern/`: Rechenkern ohne Browser. SI-Einheiten, Achsen am Auto x vorwärts, y oben, z rechts, fester Takt 1/500 s, nur eigene Rechenfunktionen aus `mathe.js` (Tests prüfen das). `daten.js` hält die Autos, Annahmen sind dort markiert.
- `src/spiel/`: `spiel.js` Ablauf und Menüs, `bild.js` eigener WebGL2-Zeichner, `modelle.js` alle 3D-Modelle, `eingabe.js`, `klang.js`, `messen.js`.
- Kein Bauschritt: ES-Module direkt aus `index.html`. Tests: `npm test`.

## Entscheidungen
- Eigenes Projekt, getrennt von Platsch. Name „The Car Forge“ (nicht Apexwerk, ohne Plus).
- Rechte: Spiel und Website nur spielen, alle Rechte vorbehalten. Nur `src/kern/` dürfen andere verwenden (PolyForm Noncommercial).
- Ziel des Besitzers: Mit der Engine soll man im Prinzip ein Formelauto entwerfen können. Darum kommen in den Teile-Editor auch echte Querlenker (Meilenstein 5), und jedes Teilmodell wird gegen veröffentlichte Messwerte geprüft.
- Gleiches Rechnen auf jedem Gerät, darum eigene Funktionen für Sinus und Co. Keine Gegner, die je nach Abstand schneller werden.
- Grafik in Meilenstein 1: eigener WebGL2-Zeichner. Für Meilenstein 2 ist three.js mit WebGPU geplant, der Download ist noch nicht freigegeben.
- Bewegungsunschärfe beim Fahren ab Werk aus, der Besitzer mag keine unscharfen Bilder.
- Force Feedback nur über WebHID, also nur in Chrome und Edge am PC.
- GitHub Pages kann keine eigenen Kopfzeilen senden, darum kein gemeinsamer Speicher zwischen Fäden.
- Mauern haben einen Fangzaun ohne Höhengrenze. Beim Zurückfedern ist die Kraft viel kleiner, sonst gewann das Auto bei Unfällen Energie.
- `sw.js`: mit Netz immer die neueste Fassung, ohne Netz die gespeicherte. Neue Dateien dort in die Liste eintragen (`tests/app.test.js` prüft das).
- Lenkhilfe: hält das Rad rund um die echte Bewegungsrichtung der Vorderachse, höchstens beim besten Schräglauf.

## Reglement 2026 (FIA Abschnitt C, Ausgabe 17 vom 28.04.2026)
- Kraftstoff 3000 MJ/h, unter 10500/min 0,27·n + 165. ERS-K 350 kW; bis 340 km/h 1800 − 5v, bis 345 6900 − 20v, dann 0. Überholhilfe 7100 − 20v bis 355 km/h.
- Akkufenster 4 MJ, Rückgewinnung 8,5 MJ je Runde, Elektromotor 500 Nm, beim Start erst ab 50 km/h.
- Mindestmasse 724 kg plus Reifen, vorne mindestens 44 %, hinten 54 % davon, Radstand höchstens 3400 mm, 8 Gänge, 1600 cm³.

## Arbeitsweise
- Kleine Schritte, ein Commit je funktionierendem Schritt, Tests gegen Referenzwerte, vor dem Hochladen aus Spielersicht ansehen (PC, Handy, Tablet).
- Neue Ideen nur in `IDEEN.md`, eingebaut wird erst auf Ansage.
- Nach jedem Meilenstein berichten: was geht, was angenähert ist, was fehlt, was auszuprobieren ist.

## Offene Fragen
- Parc fermé: am FIA-Text (Abschnitt B) prüfen, bevor das Rennwochenende gebaut wird.

## Bekannte Grenzen
- Reifentemperatur, Verschleiß, Schäden und Wetter fehlen noch. Reifenform und Dämpfer sind Annahmen.
- Auf echten Handys, Controllern und Lenkrädern noch nicht geprüft, nur mit nachgebauten Eingaben.
- Offline und Installieren sind in Edge am PC geprüft, auf Handys noch nicht.

## Nächste Schritte
1. Meilenstein 2: Grafiktest mit Auto und Streckenabschnitt, gemessen auf PC und Handy. Vorher den Download von three.js freigeben lassen.
2. Danach Reifen (Temperatur, Verschleiß, Mischungen), Aerodynamik, Teile-Editor.
