# The Car Forge

Zu Beginn jeder Sitzung lesen, laufend aktualisieren. Antworten und Spieltexte auf Deutsch, einfach formuliert.

## Stand
- 26.12.2026: **Karriere gebaut (0.11.0):** Team gründen oder Nachwuchsserie, Kalender mit 6, 9 oder 12 Rennen, Preisgeld, Sponsoren mit Zielen, Entwicklung in fünf Bereichen, Fabrik, begrenzte Motorteile mit Verschleiß, Teamkollege und Verträge, Rivale, Saisonwechsel, zu zweit. Behoben: „Zurücksetzen“ reparierte das Auto im Rennen, und mit der einfachen Grafik zeigten beide Hälften dasselbe Auto.
- 26.12.2026: **Neue Strecken gebaut (0.10.0):** Kap Kupfer, Dünenkessel, Firnpass, Nachtviertel und Auwald, alle sechs auch rückwärts, jede mit eigener Landschaft, Wärme, Spritmenge und Bestzeit. Vier neue Herausforderungen.
- 26.12.2026: **Meilenstein 10 gebaut (0.9.0):** Boxenfunk in zwei Sprachen (104 Ereignisse, 306 Fassungen), Fragen an die Box im Schnellmenü, Raumklang mit Gegnern, Publikum, Regen, Randsteinen und Echo. Runde 1 zählt jetzt ab dem Startsignal, die Seite vor dem Rennen zeigt schon Wetter und Reifen.
- 26.12.2026: **Meilenstein 9 gebaut (0.8.0):** Wetter mit Wasser je Feld der Straße, Intermediates und Regenreifen, Regenradar, Taktik der Gegner bei Regen, Regen, Gischt und abtrocknende Linie im Bild (beide Zeichner), zehn Herausforderungen mit Medaillen.
- 26.12.2026: **Meilenstein 7 und 8 gebaut (0.7.0):** Rennwochenende mit Training, Qualifying, Sprint und Rennen, bis zu 22 Autos mit gleicher Physik, Start, Boxenstopps, Flaggen, Safety Car, Strafen, Parc fermé, Zurückspulen, Ghost, zu zweit am geteilten Bildschirm, neue Ideallinie und Fahrhilfen. Wunsch des Besitzers dazu: „die Ideal Linie sollte noch besser gezeigt werden wie im echten Spiel“.
- 25.12.2026: **Meilenstein 6 gebaut (0.6.0):** Reglement mit Abnahme und Budget in der Werkstatt, Setup mit sofortiger Messfahrt, Renningenieur, Plankenabrieb. Neuer Motorsound aus dem Nebenchat (Zylinder für Zylinder gerechnet). Physik geändert: Bremsen in Kurven, Automatik, Steilkurve ohne Knick. 98 Tests.
- 25.12.2026: **Meilenstein 5 gebaut (0.5.0):** Werkstatt mit ziehbaren Punkten am 3D-Auto, Material, Prüfstand, Vorlagen, Garage, Datei und Link (`#auto=`), Anleitung; echte Querlenker; Teile brechen beim Fahren. 83 Tests.
- 25.12.2026: **Meilenstein 4 gebaut (0.4.0):** Aerodynamik aus der Form, Klappen mit Freigabezonen, Windschatten mit Vorausfahrer, Windkanal mit Vergleich und Einbau ins Auto. 65 Tests.
- Auftrag des Besitzers (25.12.2026): „bitte frag nicht mehr mach das ganze Rennspiel fertig“. Also Meilenstein 5 bis 12 nacheinander bauen, testen, hochladen.
- 25.12.2026: **Meilenstein 3 gebaut (0.3.0):** Reifen mit Temperatur in Schichten, Druck, Verschleiß, fünf Mischungen, Gummi auf der Linie, Seite „Reifen“, Rundenliste. 53 Tests.
- 25.12.2026: **Meilenstein 2 gebaut (0.2.0):** große Grafik mit three.js, neues Auto, volle Umgebung, Tag, Abend, Nacht, nass und Regen (nur Aussehen), vier Stufen mit automatischer Wahl, Grafik-Test. 43 Tests. **Offen: Messwert vom Handy des Besitzers.**
- 24.12.2026: **Meilenstein 1 fertig:** ein Auto auf dem Werkskurs, alle Eingabearten, Messwerte, einfacher Motorsound, Autopilot, Menüs, „Fehler melden“. 37 Tests, darunter 90 Unfälle und ein nachgebauter Tastaturfahrer.
- Online: https://axsel1-eins.github.io/the-car-forge/ (öffentliches Repository, Rechte siehe unten, beides vom Besitzer freigegeben).

## Aufbau
- `src/kern/`: Rechenkern ohne Browser. SI-Einheiten, Achsen am Auto x vorwärts, y oben, z rechts, fester Takt 1/500 s, nur eigene Rechenfunktionen aus `mathe.js` (Tests prüfen das). `daten.js` hält Autos, Mischungen und Wärmewerte, Annahmen sind dort markiert. `gummi.js` ist der Zustand der Straße, er gehört zur Fahrt und steckt nicht in `auto.sichern()` (beim Rückspulen später mitdenken).
- Strecken: `kern/strecken.js` (Eckpunkte mit Radius, `ausEcken` macht daraus Teile, `umgekehrt` dreht um, `streckeVon('kap-r')` liefert die fertige Strecke), `spiel/gegenden.js` (wie die Landschaft aussieht: Farben, Bäume, Berge, Meer, Häuser), `spiel/streckenwahl.js` (Seite mit Karten). `kurs(id)` in `spiel.js` wechselt die Strecke und baut die Umgebung neu. Bestzeiten: Werkskurs ohne Zusatz, sonst `beste@kap-r`.
- Aerodynamik im Kern: `form.js` (die Form als Zahlen, gilt für 3D-Modell und Rechnung), `wirbel.js` (Wirbelgitter und Quellkörper), `luft.js` (Grenzschicht, Unterboden, ganzes Auto, Kennfeld), `rohling-luft.js` (fertiges Kennfeld, neu mit `npm run luft`), `sog.js` (Spur und Windschatten).
- Windkanal: `windkanal.js` (Seite und Halle), `kanal-rechner.js` (Messwerte, Druckfarben, Rauchfäden), `arbeiter.js` (läuft im Hintergrund). Einstellung liegt in `set.winkel`.
- Reglement, Setup, Ingenieur im Kern: `regeln.js` (Maßkästen, Belastungstest, Achslast, Sturz, Kosten; `abnahme` liefert jeden Punkt mit Satz), `setup.js` (15 Regler, `einstellen` macht neue Fahrzeugdaten; `hs0` ist die Schwerpunkthöhe ohne Setup, fürs Zeichnen), `messfahrt.js` (Kreisfahrt, Bremsen, Beschleunigen, Wellen, geschätzte Rundenzeit), `ingenieur.js` (`Schreiber` schreibt beim Fahren mit, `befund` sind die Regeln, `wende` wendet Vorschläge an).
- `boxencrew.js` sind die Seiten „Setup“ und „Renningenieur“, `crewhilfe.js` verbindet sie mit Auto und Kennfeld. Messfahrten laufen in bis zu vier Arbeitern (`messe` in `rechnen.js`) und werden gemerkt.
- Wetter: `kern/wetter.js` (Verlauf, Radar, Haftung auf Wasser, `sitzungswetter` für Rennleitung und Seite davor), Wasser je Feld in `gummi.js`, `spiel/wetterbild.js` (bringt es zum Zeichner, Anzeige beim Fahren). Beim freien Fahren rechnet `frei` in `spiel.js`, immer mit demselben Verlauf.
- Herausforderungen: `spiel/szenarien.js` (nur Daten), Ablauf in `wochenendseite.js` (`sz`, `szW`), Medaillen in `stand.medaillen`.
- Karriere: `kern/karriere.js` (alles Rechnen, der Stand ist ein einfaches Objekt in `stand.karriere`; `wagenStand` macht aus Entwicklungsstufen echte Fahrzeugdaten, `simuliere` rechnet ein Rennen ohne Fahren), `spiel/karriereseite.js` (Seiten). Die Wochenendseite fährt sie: `woche.kar` ist gesetzt, `F(i)` liefert dann Fahrer und Team aus der Karriere. Das Karriere-Auto ist ein zweites Auto: `wagenWahl('karriere' | 'frei')` tauscht Entwurf, Setup und Flügel (`stand.autos`), beim Start des Spiels ist immer das freie eingebaut.
- Boxenfunk: `spiel/funktexte.js` (alle Sätze, immer als Paar deutsch und englisch mit gleichen Platzhaltern), `funk.js` (Auswahl, Ruhezeiten, `Ingenieur` beobachtet das Rennen; ohne Browser, darum testbar), `stimme.js` (Sprachausgabe, Untertitel), `funker.js` (verbindet alles mit dem Spiel).
- Klang: `klang.js` (eigenes Auto, Funkknacken), `raumklang.js` (alles rundherum; Gegner spielen vorab gerechnete Schleifen aus demselben Motorrechner).
- Rennen im Kern: `gegner.js` (Fahrer: denkt über Autos rundherum nach, bedient nur Lenkrad, Pedale und Schalter), `rennen.js` (Ablauf, Start, Flaggen, Safety Car, Strafen, Box, `sichern`/`laden` fürs Zurückspulen, `hochrechnen` für schnelle Ergebnisse), `stoss.js` (Autos gegeneinander), `feld.js` (Fahrer, Können, Sprit), `teams.js` (erfundene Teams), `wochenende.js` (Sitzungen, Reifensätze, Startplätze, Punkte, Programme).
- Rennen im Spiel: `rennbetrieb.js` (Turm, Flaggen, Box, Spulen), `wochenendseite.js` (Einrichten, Garage, Ergebnis), `schnellmenue.js`, `fahrhilfen.js` (Ideallinie, Kurvenschild, Bremshilfe), `geist.js` (Ghost), `zuzweit.js` (zwei Spieler: zweimal je Bild zeichnen und auf `#blatt` kopieren), `sicherheitsauto.js`, `boxenhaus.js`. Alle bekommen dieselbe Verbindung `H` aus `verbindung()` in `spiel.js`. Der Stand des Wochenendes liegt in `stand.woche`.
- Eigene Teile im Kern: `lenker.js` (Querlenker räumlich, Tabelle für die Fahrt), `teile.js` (Material, Gewicht, Festigkeit, Kosten, `wagenDaten` macht aus einem Entwurf ein fahrbares Auto), `entwurf.js` (Grenzen, Prüfung, Unterschied zum Grundauto, Vorlagen).
- Werkstatt: `werkstatt.js` (Seite), `halle.js` (gemeinsame Halle und Kamera mit dem Windkanal), `rechnen.js` (Kennfeld auf mehreren Fäden), `bausteine.js` (Regler, Knöpfe). Das eingebaute Auto liegt in `stand.bau` ({ basis, n, d, feld, last }), der angefangene Entwurf in `stand.werk`, die Garage in `stand.garage`.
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
- Aerodynamik: Beim Fahren zählt nur das Kennfeld (Bodenabstand vorne und hinten, drei Flügelstellungen), eine volle Rechnung dauert 0,4 s. Fünf Kräfte greifen an ihren echten Orten an. Abriss am Flügel ist an den Messungen des Tyrrell 026 angepasst.
- Zwei Fehler, die lange unbemerkt blieben: Radflächen zeigten nach innen, und Nachbarfelder in derselben Ebene galten als das Feld selbst. Der Test „alle Flächen zeigen nach außen“ hält beides fest. Ganze Summen können stimmen, obwohl Teile falsch sind: Immer auch die Strömung ansehen (Rauch, Druck).
- Abriss am Flügel (`grenzschicht`): Die Richtung eines Streifens kommt aus der Lösung ohne Reibung und bleibt fest. Vorher kippte sie an der Endplatte um, und eine Klappe wirkte sprunghaft. Der Test „Klappe Grad für Grad“ hält das fest.
- Wandert die Hinterkante eines Blatts, rücken die Blätter dahinter mit (`mitruecken`), sonst schließt jeder Zug den Spalt.
- Netze für den einfachen Zeichner immer als `Float32Array` und `Uint32Array` übergeben. Gewöhnliche Listen zeichnet WebGL still als nichts.
- Ändern sich `form.js`, `luft.js` oder `wirbel.js`: `npm run luft`. Gespeicherte Autos rechnet das Spiel dann beim Laden selbst neu (`basis`).
- Mehrere Autos: `wagenDinge()` legt ein Auto zum Zeichnen an, `B.lack(nr, anstrich)` gibt ihm eigene Farben, `team` wählt sie aus.
- Kupplung: Drehen die Räder gegen den Gang, bremst sie. Vorher drehten sie bei Vollgas rückwärts bis ins Absurde und schleuderten das Auto aus dem Kies.
- Reglement: Ist `set.regeln` an, lässt sich nur einbauen, was erlaubt ist. Zeiten verbotener Autos stehen in `stand.besteFrei`, nicht in `stand.beste`. Klappenwinkel im Setup und im Windkanal enden dort, wo der Maßkasten endet.
- Setup ändern in der Pause: Das Auto steht danach mit frischen Reifen am Start, die Rundenliste bleibt.
- Balance messen: Schräglauf je Achse im Verhältnis zum besten Schräglauf (`schraeg`), sonst vergleicht man Äpfel mit Birnen. Unter 0,12 wird das Heck unberechenbar (`NERVOES`), solche Vorschläge macht der Ingenieur nicht.
- Reifenhaftung vorne 1,84 und hinten 2,04 (seitlich), damit das Setup die Balance wirklich verschieben kann. 1,86/2,00 war zu nervös.
- Automatik schaltet nach dem Tempo des Autos, nicht nach blockierten Hinterrädern. Der Test `eingabe.test.js` fährt vier Fahrweisen mit der Tastatur, keine darf sich drehen.
- Geht beim Aufbauen der großen Grafik etwas schief, übernimmt jetzt immer der einfache Zeichner.
- Autos fern der Kamera sind ein einfaches Modell (`Wagen.fernwagen`), wie viele nah gezeichnet werden, bestimmt `nahZahl` je Stufe.
- Zurückspulen: Der Zustand der Räder am Boden gehört in `rennen.sichern()`, sonst rechnet der Windschatten im ersten Schritt mit Lücken.
- Nach dem Boxenstopp fährt der Autopilot weiter, bis der Spieler lenkt, Gas gibt oder bremst (`uebergabe`).
- Kaputter Frontflügel: Der Computerfahrer fährt dann bis zu 20 % langsamer, sonst rutscht er in die Boxenmauer. Gebrochene Aufhängung: Aufgabe in der Box. Steht ein Auto schief am Platz, rückt es die Mannschaft gerade.
- Zu zweit: Spieler 2 ist Fahrer 2 im Feld und fährt das Auto von Spieler 1 in den Farben des eigenen Teams. Kein Zurückspulen, keine Einführungsrunde, zählt nicht für die Statistik.
- Funk: Eine Meldung bekommt ihre Zahlen erst beim Sprechen (`werte` als Funktion). Stimmt die Lage nicht mehr, liefert sie null und fällt weg. Unwichtiges kommt nur auf der Geraden.
- Stimmen aus dem Internet (Edge, Chrome) wählt das Spiel nie von selbst, denn sie schicken den Text zum Hersteller.
- Umgebungslicht immer in dasselbe Ziel rechnen (`renderTarget`). Ein neues Ziel übersetzt alle Oberflächen neu und hält das Bild bis zu 0,25 s an.
- Trockenes Fahren ist mit 0.8.0 auf die letzte Stelle gleich geblieben, darum bleibt `PHYSIK` 7. Nasse Zeiten stehen getrennt (`besteNass`, `besteRegen`).
- Wetter läuft in kurzen Rennen bis zu fünfmal schneller, damit sich etwas ändert.
- Hallenlicht: zwei breite Flächen. Schmale Röhren gaben weiße Striche auf dem Lack.
- Neue Strecke anlegen: vor der Linie 260 m gerade, danach mindestens 310 m für Startplätze und Boxengasse, Teile mindestens 75 m auseinander. `tests/strecken.test.js` und `tests/aussehen.test.js` prüfen alle Kurse in beiden Richtungen.
- Ein Wochenende merkt sich seine Strecke (`woche.strecke`), eine Herausforderung auch. Danach kommt die gewählte (`set.strecke`) zurück.
- Karriere abstimmen: Stufen sind so gewählt, dass eine Stufe 0,04 bis 0,09 s je Runde bringt (gemessen mit dem Autopiloten). Saison 1 endet im hinteren Mittelfeld, vorne ist man nach zwei bis vier Saisons. Wer weit hinter dem besten Auto liegt, holt schneller auf, das gilt aber nur für die Entwicklung, nie im Rennen selbst.
- Einfacher Zeichner zu zweit: beide Hälften direkt in Teilfelder malen. Kopieren geht nicht, denn seine Leinwand läuft ohne Zwischenbild (`desynchronized`).
- `setze(w, s, n, v, kaputt)`: Im Rennen bleiben Schäden beim Zurücksetzen, nur Box und Garage reparieren.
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
- Punktetabelle am FIA-Text nachlesen.

## Bekannte Grenzen
- Aerodynamik: Luftwiderstand von Rädern, Rumpf, Kühlung und Lenkern sind Annahmen, die Seitenkraft auch. Hinter Rädern und Auto fehlt im Rauch die verwirbelte Luft. Der Vorausfahrer in der Testfahrt hat keinen Zusammenstoß, man fährt durch ihn hindurch.
- Reglement: Belastungstest hinten, Höhe des Diffusors und das Kostenlimit von 140 000 € sind eigene Regeln (Annahme). Plankenabrieb ist geschätzt.
- Geschätzte Rundenzeit ist die einer perfekten Fahrt, nur der Unterschied zählt. Beim Vergleich zweier Mischungen nimmt sie warme Reifen an.
- Teile: Preise, Ermüdung und die Stoßgrenzen sind Annahmen. Der Rumpf lässt sich nicht formen. Verbiegung wirkt nicht auf die Luft zurück. Abgerissene Flügel sind nur Bild, man fährt durch sie hindurch.
- Rennen: Start aus der Boxengasse ist ersetzt durch den letzten Startplatz. Beide Fahrer eines Teams sehen gleich aus. Überrundete dürfen hinter dem Safety Car nicht zurückrunden.
- Karriere: Alle Beträge sind erfunden. Das Auto des Teamkollegen ist immer deines, ohne eigenen Motorverschleiß. Gegner verschleißen Motorteile nur geschätzt.
- Funk: Zu zweit gibt es keinen. Die Sprachausgabe des Browsers lässt sich nicht durch den eigenen Klang schicken, das Funkrauschen liegt darum daneben. Wie der Klang wirkt, kann nur ein Mensch beurteilen, gemessen sind nur Pegel und Nahtstellen.
- Wetter: Auf der ganzen Strecke regnet es gleich stark. Gischt nimmt den Gegnern keine Sicht. Wind fehlt. Nasse Straße spiegelt Himmel und Licht, aber noch keine Autos und Mauern.
- Die Verteilung von Staub, Gummi und Krümeln, der Verschleiß je Mischung und die Wirkung des Drucks sind Annahmen. Bremsplatten und Bremswärme im Reifen fehlen. Bremsglut ist geschätzt, nicht gerechnet. Reifenform und Dämpfer sind Annahmen.
- Auf echten Handys, Controllern und Lenkrädern noch nicht geprüft, nur mit nachgebauten Eingaben.
- Offline und Installieren sind in Edge am PC geprüft, auf Handys noch nicht.
- Browser nehmen bei zwei Grafikkarten oft die eingebaute. Messwerte in Full HD auf der eingebauten Radeon 780M: Mittel 7 ms, Schön 11 ms je Bild.

## Nächste Schritte
1. Messwert vom Handy abwarten (Einstellungen → Grafik-Test → Ergebnis kopieren), Stufen danach nachstellen.
2. Rest von Meilenstein 11 (Lackierung, Replays, Fotomodus, Siegerehrung, Rückspiegel, Fahrschule, Abzeichen), danach 12 nach `PLAN.md`.
