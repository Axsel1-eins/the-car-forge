# The Car Forge

Zu Beginn jeder Sitzung lesen, laufend aktualisieren. Antworten und Spieltexte auf Deutsch, einfach formuliert.

## Stand
- 25.12.2026: **Meilenstein 3 gebaut (0.3.0):** Reifen mit Temperatur in Schichten, Druck, Verschleiß, fünf Mischungen, Gummi auf der Linie, Seite „Reifen“, Rundenliste. 53 Tests.
- 25.12.2026: **Meilenstein 2 gebaut (0.2.0):** große Grafik mit three.js, neues Auto, volle Umgebung, Tag, Abend, Nacht, nass und Regen (nur Aussehen), vier Stufen mit automatischer Wahl, Grafik-Test. 43 Tests. **Offen: Messwert vom Handy des Besitzers.**
- 24.12.2026: **Meilenstein 1 fertig:** ein Auto auf dem Werkskurs, alle Eingabearten, Messwerte, einfacher Motorsound, Autopilot, Menüs, „Fehler melden“. 37 Tests, darunter 90 Unfälle und ein nachgebauter Tastaturfahrer.
- Online: https://axsel1-eins.github.io/the-car-forge/ (öffentliches Repository, Rechte siehe unten, beides vom Besitzer freigegeben).

## Aufbau
- `src/kern/`: Rechenkern ohne Browser. SI-Einheiten, Achsen am Auto x vorwärts, y oben, z rechts, fester Takt 1/500 s, nur eigene Rechenfunktionen aus `mathe.js` (Tests prüfen das). `daten.js` hält Autos, Mischungen und Wärmewerte, Annahmen sind dort markiert. `gummi.js` ist der Zustand der Straße, er gehört zur Fahrt und steckt nicht in `auto.sichern()` (beim Rückspulen später mitdenken).
- `src/spiel/`: `spiel.js` Ablauf und Menüs, `grafik.js` große Grafik (three.js), `bild.js` einfacher WebGL2-Zeichner als Ersatz mit denselben Anschlüssen, `wagen.js` Auto und Lackierung, `umwelt.js` Bauten, Bäume, Zuschauer, `texturen.js` Oberflächen, `modelle.js` Strecke, Land und altes Auto, `eingabe.js`, `klang.js`, `messen.js`, `reifenbox.js` (Anzeige, Auswahl, Rundenliste).
- `lib/three/`: unveränderter Teil von three.js 0.188.0. Namen wie `three/webgpu` löst die Bausteinliste (importmap) in `index.html` auf.
- Kein Bauschritt: ES-Module direkt aus `index.html`. Tests: `npm test`.
- Zum Prüfen: `?stufe=0..3`, `?webgl`, `?alt` (einfacher Zeichner), `?zeit=nacht`, `?nass=2`, `?zeitlich` (zeitliches Hochrechnen); `forge.schau = [[Auge], [Ziel], Winkel]` stellt die Kamera frei, Maße am Auto.

## Entscheidungen
- Eigenes Projekt, getrennt von Platsch. Name „The Car Forge“ (nicht Apexwerk, ohne Plus).
- Rechte: Spiel und Website nur spielen, alle Rechte vorbehalten. Nur `src/kern/` dürfen andere verwenden (PolyForm Noncommercial).
- Ziel des Besitzers: Mit der Engine soll man im Prinzip ein Formelauto entwerfen können. Darum kommen in den Teile-Editor auch echte Querlenker (Meilenstein 5), und jedes Teilmodell wird gegen veröffentlichte Messwerte geprüft.
- Gleiches Rechnen auf jedem Gerät, darum eigene Funktionen für Sinus und Co. Keine Gegner, die je nach Abstand schneller werden.
- Kantenglättung: vier Proben je Bildpunkt statt zeitlichem Hochrechnen. Beim Fahren verglichen: gleich schnell, aber viel schärfer. Hochrechnen (TAAU) bleibt als `?zeitlich` erhalten.
- Bremse ist der Prozessor, nicht die Grafikkarte: Jeder Zeichenbefehl kostet rund 0,01 ms. Darum große Felder, ein gemeinsamer Stoff für Bauten (`BUENDEL`) und Scharen für alles, was oft vorkommt. Bäume, Gras und Leute liegen auf Ebene 1 und fehlen im Vorlauf für den Umgebungsschatten.
- Rechenzeit messen: Unterschied zwischen 2 und 10 Bildern am Stück (`rechenzeit()`). three.js zeichnet je Takt nur einmal, darum vorher `B.weiter()`. Es gilt die kleinste von drei Messungen, denn Störungen machen nur langsamer.
- Erster Start: `B.vorbereiten()` übersetzt alle Oberflächen gleichzeitig, bevor das erste Bild kommt (5,2 statt 7,5 s mit leerem Zwischenspeicher).
- Bilder aus dem Prüfbrowser: Bei 2360 × 1640 mit WebGPU bleibt nur die Bildaufnahme hängen, das Spiel läuft weiter. Tablets quer darum mit Faktor 1 aufnehmen.
- Texturen an Nähten: Ableitungen vor dem `select` ausrechnen und mit `.grad()` übergeben, sonst gibt es gepunktete Linien.
- Auto nach Reglement: höchstens 1,90 m breit, Frontflügel 1,80 m (Test prüft das). Alle Werbenamen sind erfunden.
- Bewegungsunschärfe beim Fahren ab Werk aus, der Besitzer mag keine unscharfen Bilder.
- Force Feedback nur über WebHID, also nur in Chrome und Edge am PC.
- GitHub Pages kann keine eigenen Kopfzeilen senden, darum kein gemeinsamer Speicher zwischen Fäden.
- Mauern haben einen Fangzaun ohne Höhengrenze. Beim Zurückfedern ist die Kraft viel kleiner, sonst gewann das Auto bei Unfällen Energie.
- `sw.js`: mit Netz immer die neueste Fassung, ohne Netz die gespeicherte. Neue Dateien dort in die Liste eintragen (`tests/app.test.js` prüft das).
- Reifen: Modell nach West und Limebeer (Quelle in `PLAN.md`). Körnen zählt nur, wenn der Reifen arbeitet, sonst nutzt er sich im Stand ab. Ohne Wärmedaten (`waermeV` fehlt, Vergleichswagen) oder mit `reifen.m = null` haftet er immer gleich.
- Der Autopilot fährt unter dem Grenzbereich, seine Reifen bleiben kühler als im echten Rennen (70 bis 90 statt 100 Grad außen). Wer schärfer fährt, kommt ins Fenster.
- Ändert sich das Fahrverhalten, in `spiel.js` `PHYSIK` erhöhen: Alte Bestzeiten werden dann gelöscht, und das Startmenü sagt es.
- Kupplung: Drehen die Räder gegen den Gang, bremst sie. Vorher drehten sie bei Vollgas rückwärts bis ins Absurde und schleuderten das Auto aus dem Kies.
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
- Schäden und Wetter fehlen noch. Die Verteilung von Staub, Gummi und Krümeln, der Verschleiß je Mischung und die Wirkung des Drucks sind Annahmen. Bremsplatten und Bremswärme im Reifen fehlen. Nässe und Regen ändern nur das Bild. Bremsglut ist geschätzt, nicht gerechnet. Nasse Straße spiegelt Himmel und Licht, aber noch keine Autos und Mauern. Reifenform und Dämpfer sind Annahmen.
- Auf echten Handys, Controllern und Lenkrädern noch nicht geprüft, nur mit nachgebauten Eingaben.
- Offline und Installieren sind in Edge am PC geprüft, auf Handys noch nicht.
- Browser nehmen bei zwei Grafikkarten oft die eingebaute. Messwerte in Full HD auf der eingebauten Radeon 780M: Mittel 7 ms, Schön 11 ms je Bild.

## Nächste Schritte
1. Messwert vom Handy abwarten (Startmenü → Grafik-Test → Ergebnis kopieren), Stufen danach nachstellen.
2. Meilenstein 4: Aerodynamik (Rechenkern, Windkanal, Windschatten, aktive Flügel), danach Teile-Editor.
