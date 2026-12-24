# Rennspiel „Apexwerk“ (Arbeitstitel)

Zu Beginn jeder Sitzung lesen, laufend aktualisieren. Antworten und Spieltexte auf Deutsch, einfach formuliert.

## Stand
- 24.12.2026: Code von Platsch bewertet, Reglement und Referenzwerte recherchiert, `PLAN.md` geschrieben. **Wartet auf das OK des Besitzers.** Kein Spielcode vorhanden.

## Entscheidungen
- Eigenes Projekt, getrennt von Platsch. `vorarbeit/` enthält nur Altes zum Nachschlagen: `wagen.js` verwerfen, aus `kurs.js` höchstens Randsteine, Breiten und Bremspunkte übernehmen.
- Physik: reines JavaScript, fester Takt 500/s, eigene Funktionen für Sinus, Arkustangens, Potenz, damit jedes Gerät exakt gleich rechnet. Keine Gegner, die je nach Abstand schneller werden.
- Grafik: three.js mit WebGPU, Ausweichen auf WebGL2. Bewegungsunschärfe beim Fahren ab Werk aus, der Besitzer mag keine unscharfen Bilder.
- GitHub Pages kann keine eigenen Kopfzeilen senden, darum kein gemeinsamer Speicher zwischen Fäden: Daten werden übergeben.
- Nur eigene Namen, Teams und Strecken.

## Arbeitsweise
- Kleine Schritte, ein Commit je funktionierendem Schritt, Tests gegen Referenzwerte, vor dem Hochladen aus Spielersicht ansehen (PC, Handy, Tablet).
- Neue Ideen nur in `IDEEN.md`, eingebaut wird erst auf Ansage.
- Nach jedem Meilenstein berichten: was geht, was angenähert ist, was fehlt, was auszuprobieren ist.

## Offene Fragen
- Endpunkt der Abregelung des Elektromotors (345 oder 355 km/h), Batteriegröße, Kraftstofffluss, Parc fermé: am FIA-Text prüfen.

## Bekannte Fehler
- keine, noch kein Code

## Nächste Schritte
1. OK abwarten, dann Repository anlegen und three.js laden.
2. Meilenstein 1, Schritt 1: Rechenfunktionen und Starrkörper mit Tests.
