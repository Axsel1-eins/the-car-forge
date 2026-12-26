# Plan für „The Car Forge“

Stand: 25.12.2026. Die Meilensteine 1 bis 6 sind gebaut, beim zweiten fehlt noch der Messwert vom Handy.

## 1. Was taugt vom vorhandenen Code?

Kurz: **Die Physik von Platsch taugt für dieses Spiel nicht, die Werkzeuge drumherum schon.** Nur ein kleiner Teil ist brauchbar, der Rest wird neu gebaut.

| Baustein | Urteil | Warum |
|---|---|---|
| Platsch-Engine (2D, `platsch-engine.js`) | nicht brauchbar | Sie rechnet nur in zwei Richtungen, von der Seite gesehen. Ihre „Autos“ haben kein Lenken, kein Reifenmodell und keine Luftkräfte. |
| 3D-Körper (`crew3.js`) | nicht fürs Auto | Gemacht für Kisten und Bälle: höchstens etwa 40 km/h, nur ebener Boden, keine Kreiselkräfte. Höchstens als Vorbild für umfallende Hütchen und Trümmer. |
| Wasser und Farbe (`tank.js`, `sea.js`) | nicht brauchbar | Schön, aber viel zu teuer für eine kilometerlange Strecke. Regen und Gischt brauchen andere Verfahren. |
| 3D-Zeichner (`raum.js`) | als Erfahrung ja, als Grundlage nein | Kann Schatten in drei Stufen, Lack, Regen und Leuchten. Es fehlen WebGPU, echte Spiegelungen, zeitliches Hochrechnen und Tag-Nacht-Wechsel. |
| Mein angefangenes Fahrmodell (`vorarbeit/wagen.js`) | verwerfen | Das Auto fährt darin flach auf der Ebene, Federung und Nicken sind nur Optik, Reifen haben keine Temperatur und keinen Verschleiß. Außerdem werden Gegner je nach Abstand heimlich schneller oder langsamer. Das passt nicht zu einer Simulation. |
| Streckengenerator (`vorarbeit/kurs.js`) | teilweise | Nützlich für Randsteine, Breiten und Bremspunkte. Die Strecken selbst sind zu simpel und werden neu entworfen. |
| Bauen, automatische Tests, Veröffentlichen, Offline-Betrieb, Browser-Testspieler | ja | Das ist erprobt und spart viel Zeit. |

## 2. Aufbau

- **Eigenes Projekt:** eigener Ordner, eigenes Repository, eigene Adresse. Platsch wird nicht angefasst. Die Seite „Flitz“ bleibt, bis Meilenstein 1 online ist.
- **Physik-Kern:** reines JavaScript ohne Bezug zur Grafik, fester Takt mit 500 Schritten je Sekunde, eigener Hintergrund-Faden. Derselbe Code läuft in den automatischen Tests.
- **Auf jedem Gerät gleich:** Browser rechnen Sinus, Arkustangens und Potenzen in den letzten Stellen verschieden. Darum bekommt der Kern eigene Rechenfunktionen. Nur so passen Ghosts, Replays und geteilte Bestzeiten überall zusammen.
- **Rechenaufwand, gemessen am PC:** Ein vereinfachter Kern für 22 Autos braucht 0,08 ms je Bild. Auch die zehnfache Last wäre verkraftbar. Auf dem Handy wird das in Meilenstein 1 gemessen.
- **Grafik:** three.js 0.188.0 (MIT-Lizenz) mit WebGPU, Ausweichen auf WebGL2. Bausteine für zeitliches Hochrechnen, Spiegelungen und Umgebungsschatten sind dort schon vorhanden.
- **Aerodynamik beim Konstruieren:** Wirbelgitterverfahren für Flügel mit Boden als Spiegelbild, dazu ein Kanalmodell für den Unterboden und Profilwerte für Reibung und Strömungsabriss. Das läuft im Hintergrund-Faden und liefert ein Kennfeld (Bodenabstand vorn und hinten, Gierwinkel, Flügelstellung). Beim Fahren wird nur dieses Kennfeld gelesen.
- **Teile:** Geometrie aus Stützpunkten (Profil, Verwindung, Dicke, Endplatten, Lagen des Materials). Daraus folgen Volumen, Masse, Schwerpunkt, Steifigkeit, Bruchlast und Ermüdung über Balken- und Schalenformeln.

```
Eingabe ─► Physik-Faden (500/s) ─► Momentaufnahmen ─► Grafik (WebGPU / WebGL2)
                 ▲      └────────► Telemetrie ─► Renningenieur, Funk, Ton
 Teile-Editor ─► Aero-Faden ─► Kennfeld, Masse, Festigkeit
```

## 3. Was im Browser nicht oder nur eingeschränkt geht

1. **Look von Forza Motorsport 6:** Am PC kommen wir bei Lack, Licht, Regen und Spiegelungen in die Nähe. Nicht erreichbar ist die Fülle an Details, denn dort haben viele Leute echte Autos und Strecken eingescannt. Hier entsteht alles aus Code. Auf dem Handy wird es deutlich einfacher aussehen.
2. **Force Feedback:** Die normale Controller-Schnittstelle des Browsers kann es nicht. Es geht nur über WebHID, also in Chrome und Edge am Computer, und jede Lenkradfamilie braucht einen eigenen Treiber. Realistisch ist zuerst Logitech G29/G923. Ohne echtes Lenkrad kann ich das nur gegen eine Nachbildung testen.
3. **Vibration:** in Chrome und Edge ja, in Firefox nein, auf iPhone und iPad laut Kompatibilitätsliste nicht verlässlich. Das Spiel prüft es zur Laufzeit.
4. **iPhone:** WebGPU erst ab iOS 26. Echtes Vollbild gibt es nach meinem Wissen nur, wenn das Spiel auf dem Home-Bildschirm liegt. Neigen braucht einmal deine Erlaubnis per Knopfdruck.
5. **Sprachausgabe:** Die Stimme kommt vom Gerät. Sie klingt überall anders, und der Browser lässt keinen Funkeffekt auf die Stimme selbst legen. Rauschen und Klicks drumherum gehen. Ohne Stimme bleiben die Untertitel.
6. **Echte Reifendaten** sind geheim. Ich passe das Modell an veröffentlichte Fahrwerte an. „So realistisch wie möglich“ heißt hier: nachvollziehbar und an Messwerten geprüft, nicht identisch mit einem echten Rennwagen.
7. **Aerodynamik:** Das Wirbelgitter kennt keine Verwirbelungen hinter Rädern und keine feinen Unterboden-Wirbel. Trends und Größenordnungen stimmen, Zehntelprozente nicht.
8. **Splitscreen** kostet fast doppelte Grafikleistung und bekommt darum niedrigere Stufen.
9. **Online-Multiplayer** geht nicht allein mit GitHub Pages. Er braucht einen Vermittlungsdienst (zum Beispiel Firebase oder Cloudflare) und für manche Heimnetze einen Weiterleitungsserver. Beides kann Geld kosten. Das kommt ganz zuletzt.

**Bewegungsunschärfe:** Du wolltest bisher keine unscharfen Bilder. Darum ist sie beim Fahren ab Werk aus und nur an drehenden Felgen und in Replays zu sehen. Ein Regler ändert das.

## 4. Reglement und Referenzwerte

Das Spiel bekommt ein eigenes Reglement, angelehnt an 2026. Es liegt als Datei vor, damit neue Saisonen nur neue Zahlen brauchen.

| Thema | Wert | Quelle |
|---|---|---|
| Mindestmasse, Radstand, Bodenbreite | 768 kg, 3,40 m, 1,90 m | [F1: Regeln 2026](https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-2026-regulations.6j0tS0hrHG2T01tpmK6XYz) |
| Leistung 2026 | rund 400 kW Verbrenner, 350 kW elektrisch | [F1: Änderungen 2027/28](https://www.formula1.com/en/latest/article/agreement-reached-on-proposed-f1-regulatory-changes-for-2027-and-2028.dlv3dZcWoXsXGbhw2WWyb) |
| Vorschlag für 2027 | 420 kW und 300 kW, beim Überholen 350 kW | gleiche Quelle; Stand Juni 2026 noch nicht endgültig beschlossen |
| Elektromotor regelt ab | voll bis 290 km/h, beim Überholen bis 337 km/h, null bei 345 oder 355 km/h | [F1 Chronicle](https://f1chronicle.com/mgu-k-rampdown-explained), [Motorsport](https://es.motorsport.com/all/news/2026-boost-modo-adelantamiento-similares-pero-impacto-diferente/10789264/); die Quellen widersprechen sich, das kläre ich vor dem Einbau am FIA-Text |
| Überholhilfe | höchstens 1 s Abstand am Messpunkt, 0,5 MJ extra in der nächsten Runde | [F1: 12 Regeländerungen](https://www.formula1.com/en/latest/article/from-smaller-cars-to-a-bigger-budget-cap-12-rule-changes-you-need-to-know-about-in.56uUTFhB0z5j3iZfhC0rGP) |
| Aktive Flügel | flach nur in markierten Zonen; bei wenig Haftung nur vorn und kürzer | gleiche Quelle |
| Motorteile je Saison | Verbrenner, Turbo, Abgas je 3, sonst 2, im Jahr 2026 je eines mehr; Strafe 10, danach 5 Plätze | [F1: Motorstrafen](https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-engine-and-gearbox-penalties.2TSy7BFgEvdNLojGLWS3F1) |
| Trockenreifen | 13 Sätze, am Sprint-Wochenende 12 | [Mercedes](https://www.mercedesamgf1.com/news/what-are-the-tyre-options-for-the-2026-australian-gp), [F1: Zandvoort](https://www.formula1.com/en/latest/article/what-tyres-will-the-teams-and-drivers-have-for-the-2026-dutch-grand-prix.402ufleb78rXrqaispof9U) |
| Verbindlicher Regeltext | Technik Ausgabe 17, Sport Ausgabe 07 | [FIA Technik](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_17_-_2026-04-28.pdf), [FIA Sport](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_b_sporting_-_iss_07_-_2026-06-25.pdf) |

**Prüfwerte für die automatischen Tests**

- **Fahrzeugdatensatz der TU München** (Rennwagen der vorigen Generation, [Quelle](https://raw.githubusercontent.com/TUMFTM/laptime-simulation/master/laptimesim/input/vehicles/F1_Shanghai.ini)): 733 kg, Schwerpunkt 0,335 m hoch, Widerstandsfläche 1,56 m², Abtriebsfläche 4,88 m², Reibwerte quer 1,85 vorn und 2,15 hinten bei 3000 N, sinkend mit der Last. Daraus folgen rechnerisch rund 13,9 kN Abtrieb bei 250 km/h, fast das Doppelte des Gewichts.
- **Fahrleistungen:** 0 auf 100 km/h in etwa 2,6 s, 0 auf 200 km/h je nach Quelle 4,5 bis 5,5 s ([Übersicht](https://motorsportexplained.com/f1-accelerate-decelerate/)). Beim Bremsen rund 5 g in der Spitze und 3 g im Mittel ([Autosport](https://www.autosport.com/f1/news/explaining-the-magic-of-f1-brakes-5112205/5112205/)). Die Bremsen werden bis etwa 1200 °C heiß ([F1](https://www.formula1.com/en/latest/article/watch-the-drivers-rely-heavily-on-their-brakes-at-high-speed-monza-so-how-do.3SBdVFYO9vIr1XM9nLVs1S)).
- **Formeln mit bekannter Lösung:** Energie- und Impulserhaltung, Kreisfahrt, Lastverlagerung, Eigenfrequenz der Federung, Auftrieb eines elliptischen Flügels, Durchbiegung eines Balkens.
- **Reifen, Wärme und Verschleiß:** Modell und Zahlen aus West und Limebeer, „Optimal tyre management for a high-performance race car“ ([Universität Pretoria](https://repository.up.ac.za/items/574ea0b5-6f6d-4b91-8859-a55942b1cf14)), dort an Messdaten eines Formel-1-Autos in Barcelona angepasst: Oberfläche 85 bis 155 °C, Karkasse um 127 °C, 5 mm Gummi, 2,9 bis 4,5 mm Abrieb in 15 Runden, volle Haftung zwischen 90 und 105 °C.
- **Reifendruck:** Mindestdruck 25 psi vorne und 24 psi hinten, höchstens 70 °C aus der Heizdecke, 0,133 und 0,127 psi je Grad ([FIA, Barcelona 2026](https://www.fia.com/system/files/decision-document/2026_barcelona-catalunya_grand_prix_-_competition_notes_-_pirelli_preview_v2.pdf), [FIA, Großbritannien 2026](https://www.fia.com/system/files/decision-document/2026_british_grand_prix_-_competition_notes_-_pirelli_preview.pdf)).
- **Mischungen:** Arbeitsbereiche nach [Pirelli 2019](https://press.pirelli.com/whats-new-with-pirellis-2019-formula-1-tyres/), Abstände 0,6 bis 1,0 s je Stufe nach [Autosport](https://www.autosport.com/f1/news/141684/pirelli-reveals-gap-between-2019-tyre-types).
- **Gummi auf der Linie:** bis zu 2 s je Runde zwischen grüner und eingefahrener Strecke ([Nextgen-Auto](https://amp.nextgen-auto.com/en/formula-1/Track-evolution-in-Formula-1,31611.html)), rund 10 % mehr Haftung auf der Linie ([Motorsport](https://www.motorsport.com/f1/news/what-is-really-going-on-with-miamis-formula-1-track-surface/10466554/)).
- **Aerodynamik, Rechenverfahren:** Flügel „Warren 12“ mit bekannter Lösung ([Mason, Virginia Tech, Kapitel 6](https://archive.aoe.vt.edu/mason/Mason_f/CAtxtChap6.pdf)); Frontflügelprofil Tyrrell 026 in acht Höhen über dem Boden, gemessen im Windkanal ([Universität Southampton](https://eprints.soton.ac.uk/21339/), [TU Delft](https://repository.tudelft.nl/file/File_ec8400ef-f0a8-48d5-9c67-f266aa15a07b)); Endplatten nach Hoerner, Bodennähe nach Wieselsberger, Kugel nach Formel.
- **Aerodynamik, ganzes Auto:** Hinterherfahren 2026: 80 % Abtrieb bei 10 m, 90 % bei 20 m Abstand ([The Race](https://www.the-race.com/formula-1/exclusive-new-data-f1-aero-losses-ruining-close-racing)). Räder tragen 25 bis 40 % des Widerstands ([Autosport](https://www.autosport.com/f1/news/149705/how-does-a-formula-1-car-work)), Unterboden rund die Hälfte des Abtriebs ([Mercedes](https://mercedesamgf1.com/news/feature-downforce-in-formula-one-explained)). Flügel stellen in höchstens 0,4 s um ([FIA](https://api.fia.com/news/f1s-new-era-everything-you-need-know-about-how-fia-making-formula-1-more-competitive-more), [F1](https://www.formula1.com/en/latest/article/2026-regulations-explained-all-you-need-to-know-about-f1s-new-aerodynamics.7IAt0auc32UkCEFE5ypkTB.7IAt0auc32UkCEFE5ypkTB), [The Race](https://www.the-race.com/formula-1/f1-2026-partial-aero-mode-explained/)).
- **Material:** Aluminium 7075-T6 71,7 GPa und 503 MPa, Titan Ti-6Al-4V 113 GPa und 880 MPa ([Embry-Riddle](https://eaglepubs.erau.edu/introductiontoaerospaceflightvehicles/?p=28250)), Kohlefaser je nach Lage 45 bis 138 GPa bei 1550 kg/m³ ([Auszug Taylor & Francis](https://structures.dhu.edu.cn/_upload/article/files/24/27/b1ad14cf4af4a2192cd35c35eeb4/b32af6e3-023b-4b35-b38c-e4e94ed92b30.pdf)). Preise und Ermüdung sind Annahmen.
- **Lenker und Druckstreben:** Druckstreben tragen 10 kN und mehr ([Mercedes](https://www.mercedesamgf1.com/news/the-suspension-of-a-formula-one-car)), Aufbau und Kräfte nach [Gary Anderson, The Race](https://www.the-race.com/formula-1/gary-anderson-key-design-dilemma-facing-every-f1-team). Räumliche Vergleichsrechnung mit fremden Anlenkpunkten: [pymycar](https://pymycar.readthedocs.io/en/latest/auto_examples/CarKinematics/plot_double_whisbone_base.html). Sturzgrenzen: [FIA, Großbritannien 2026](https://www.fia.com/system/files/decision-document/2026_british_grand_prix_-_competition_notes_-_pirelli_preview.pdf).
- **Biegetest Frontflügel:** 1000 N, höchstens 10 mm ([Autosport](https://www.autosport.com/f1/news/how-f1-teams-have-modified-front-wings-for-spanish-gp-flexi-wing-tests/10727905/)). Das Grundauto biegt sich 7,1 mm.
- **Rennwochenende:** alles nach [FIA Sport, Ausgabe 07](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_b_sporting_-_iss_07_-_2026-06-25.pdf): Qualifying 18, 15 und 13 Minuten (im Spiel gekürzt), bei 22 Autos scheiden je sechs aus; Boxengasse 80 km/h; fünf Lampen im Sekundentakt; Strafen 5 s, 10 s, Durchfahrt; 13 Trockensätze, am Sprint-Wochenende 12; im Rennen zwei verschiedene Mischungen. Parc fermé gilt vom ersten Ausfahren im Qualifying bis zum Rennstart, erlaubt ist nur die Klappe vorne. Punkte 25-18-15-12-10-8-6-4-2-1 und im Sprint 8 bis 1: übliche Tabelle, am FIA-Text noch nicht nachgelesen.
- **Wetter:** Ein Regenreifen schafft 85 Liter Wasser je Sekunde bei 300 km/h ([Pirelli](https://www.pirelli.com/global/en-ww/race/racingspot/formula-1/when-it-s-time-to-change-from-slick-to-wet-tyres-in-formula-1-52943/), [Motorsport](https://www.motorsport.com/f1/news/what-pirelli-wants-to-change-about-the-f1-tyre-nobody-ever-uses-/10735569/)), ein Intermediate 25 bis 40 ([Motorsport Magazine](https://www.motorsportmagazine.com/articles/single-seaters/f1/why-cant-f1-cars-race-in-heavy-rain-the-reasons-we-rarely-see-full-wet-tyres)). Vom Regenreifen auf Intermediates wechselt man bei etwa 118 % der trockenen Rundenzeit, gewünscht sind 115 bis 116 % (Motorsport). Im Spiel gemessen: Slick und Intermediate gleich schnell bei 109 %, Intermediate und Regenreifen bei 117 %. Wie tief das Wasser steht, folgt der Formel von Gallaway aus Regen, Neigung und Weg zum Rand ([National Academies](https://www.nap.edu/read/6357/chapter/5)). Der Wechsel bei etwa 112 % von Slick auf Intermediate und die Formel fürs Aufschwimmen sind eigenes Wissen, nicht nachgelesen.

## 5. Meilensteine

Jeder ist einzeln spielbar, wird getestet, hochgeladen und danach ehrlich beschrieben: was geht, was angenähert ist, was fehlt, was du ausprobieren sollst.

| Nr. | Inhalt | Fertig, wenn |
|---|---|---|
| **1** | **Ein Auto auf einer Teststrecke.** Starrkörper mit sechs Freiheitsgraden, Federung, Reifen (Grundform), Antrieb, Bremsen, einfacher Abtrieb. Tastatur, Controller, Lenkrad, Touch, Neigen. Telemetrie, Motorton, installierbar, „Fehler melden“ | Prüfwerte in den Tests erreicht, gleiche Eingaben ergeben in Chrome, Firefox und Safari-Kern exakt dieselbe Fahrt |
| **2** | **Grafik-Test.** Ein ausgearbeitetes Auto und ein Streckenabschnitt mit Tag, Nacht und nasser Straße, vier Grafikstufen mit automatischer Wahl | auf deinem PC 60 Bilder/s gemessen, auf deinem Handy ein Messwert von dir |
| 3 | Reifen: Temperatur in Schichten, Verschleiß, Mischungen, Druck, Gummi auf der Linie | Fahrstil und Setup verändern Rundenzeiten nachvollziehbar |
| 4 | Aerodynamik: Rechenkern, Windkanal, Windschatten, aktive Flügel | Wirbelgitter trifft bekannte Lösungen |
| 5 | Teile-Editor: Form, Material, Festigkeit, Prüfstand, Vergleich, Teilen per Link, Standardteile, Tutorial. **Echte Querlenker** statt der vereinfachten Federung: Anlenkpunkte selbst setzen, daraus folgen Sturz, Spur, Rollzentrum, Brems- und Beschleunigungsnicken und die Kräfte in den Lenkern | eigene Teile sind sichtbar, wiegen, brechen und wirken; die Radstellung beim Einfedern stimmt mit der geometrisch berechneten Lösung überein |
| 6 | Reglement, Budget, Setup-Menü und Renningenieur | unerlaubte Teile werden verständlich abgelehnt |
| 7 | Rennbetrieb: Training, Qualifying, Rennen, Sprint, Start, Boxenstopps, Flaggen, Safety Car, Strafen, Rückspulen, Zeitfahren mit Ghost | ein ganzes Wochenende ist spielbar |
| 8 | KI-Fahrer mit derselben Physik wie du, eigenem Stil und einstellbarer Stärke; Splitscreen | faire Rennen ohne versteckte Hilfen |
| 9 | Wetter und Szenarien (gebaut) | Umstieg auf Regenreifen lohnt sich zum richtigen Zeitpunkt |
| 10 (gebaut) | Boxenfunk Deutsch und Englisch, voller Sound | Meldungen passen zur Lage und wiederholen sich nicht ständig |
| 10b (gebaut) | Fünf neue Strecken mit eigener Landschaft, alle auch rückwärts, Auswahl im Startmenü | Jede Strecke schließt sich, Gegner fahren überall sauber durch |
| 11 | Karriere (gebaut), Lackierungs-Editor, Replays, Fotomodus | eine Saison ist durchspielbar |
| 12 | Story, Interviews, zuletzt Online | erst nach eigener Absprache |

**Meilenstein 1 in kleinen Schritten, je ein Commit:** 1) Rechenfunktionen und Starrkörper mit Tests · 2) Strecke als Fläche mit Höhe und Querneigung · 3) Räder, Federung, Reifen · 4) Motor, Hybrid, Getriebe, Differential, Bremsen · 5) einfache Grafik, Kamera, Anzeige · 6) alle Eingabearten mit Einstellungen · 7) Telemetrie, Ton, Offline, „Fehler melden“ · 8) prüfen aus Spielersicht, hochladen.

## 6. Risiken

| Risiko | Gegenmittel |
|---|---|
| Umfang: Das entspricht einem Spiel, an dem sonst ganze Studios arbeiten | feste Reihenfolge, jeder Meilenstein für sich spielbar, neue Ideen nur in `IDEEN.md` |
| Grafik aus Code wirkt künstlich | Meilenstein 2 kommt früh und entscheidet, wie weit wir gehen |
| Handy zu langsam | Physik bleibt gleich, nur die Grafik sinkt; Messung schon in Meilenstein 1 |
| Simulation unfahrbar mit Tastatur oder Touch | Fahrhilfen von Anfang an, Einstellung mit echten Runden geprüft |
| Aerodynamik-Editor lässt sich austricksen | Reglement prüft Maße, der Rechenkern warnt außerhalb seines gültigen Bereichs |
| Marken und Rechte | nur eigene Namen, Teams, Strecken und Logos, keine echten |

## 7. Freigaben

1. **Öffentliches Repository `the-car-forge`:** freigegeben. Spiel und Website darf man nur spielen, nur die Physik-Engine in `src/kern/` dürfen andere verwenden (PolyForm Noncommercial).
2. **Download von three.js 0.188.0** aus dem offiziellen npm-Verzeichnis: freigegeben am 24.12.2026, geladen und mit der Prüfsumme des Verzeichnisses verglichen. Im Spiel liegt nur der nötige Teil unter `lib/three/` (MIT-Lizenz).

**Für Meilenstein 2 brauche ich dich einmal:** Link am Handy öffnen und den Messwert zurückschicken, denn dein Handy kann ich nicht selbst bedienen.
