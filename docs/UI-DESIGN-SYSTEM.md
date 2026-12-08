# Arkanum – UI-Designsystem und Umbauplan

Stand: 2026-12-08

## Verbindliche Designentscheidungen
- Dark Fantasy trifft modernes Konsolen-RPG.
- Farben: Obsidian/Schwarz (#111112), dunkles Metall (#29251F), Antikgold (#B89552), Elfenbein (#E8DFC9); Dunkelrot für Gefahr, Waldgrün für Erfolg/Heilung.
- Typografie: elegante Serifenschrift für Titel, moderne Systemschrift für Lesetexte und Zahlen.
- Bildsprache: eigens gestaltete cineastische SVG-Artworks und Charakterportraits; weitere hochwertige individuelle Grafiken werden pro Spielbereich ergänzt.
- Navigation: fünf feste Bereiche – Welt, Inventar, Spielen, Gruppe, Charakter. „Spielen“ sitzt optisch hervorgehoben in der Mitte. Die untere Navigation bleibt während des Spiels sichtbar.
- Unterbereiche: Welt (Karte, Umgebung, Erkundung, Aufträge, Chronik, Fraktionen); Inventar (Rucksack, Handel, Handwerk); Spielen (immersive Szene); Gruppe (Begleiter); Charakter (Attribute, Talente). Einstellungen bleiben außerhalb des aktiven Spielbildschirms über das Zahnrad erreichbar.
- Spielbildschirm: szenenzentrierte Darstellung mit großem Orts-Artwork, Ortsname, Stimmung, Tageszeit und Erzähltext. Keine dauerhaft eingeblendeten NPC-Listen, Questkarten, Chronik, Status-Dashboards oder Verwaltungsmenüs.
- Handlungen: kontextbezogene, dezente Auswahlflächen unter dem Erzähltext. Freie Texteingabe ist eingeklappt und bei Bedarf erreichbar.
- Umgebung: NPCs in der Nähe, aktueller Auftrag und Weltgeschehen sind in einen separaten Welt-Unterbereich ausgelagert.
- Bildsprache: Die Szene und der Aufenthaltsort stehen im Mittelpunkt, nicht die permanente Darstellung des Spielercharakters.
- Animation: ruhige Übergänge und subtile Bewegung im Normalfall; besondere Ereignisse und Kämpfe dürfen deutlich stärker inszeniert werden.
- Charakter: Heldenillustration, Attribute, Erfahrung, Werte und Ausrüstungsslots.
- Inventar: Raster, Kategorien, Gegenstandsdetails und Aktionen. Seltenheitsfarben sind vorbereitet; die vorhandenen Gegenstände haben aktuell keine Seltenheitsdaten und werden ehrlich als gewöhnlich dargestellt.
- Weltkarte: illustrierte Welt-, Regional- und Ortsansichten; unbekannte Geheimnisse werden nicht künstlich vorweggenommen.
- Kampf: taktische Oberfläche; normale Aktionen zurückhaltend, kritische Treffer und Spezialfähigkeiten stärker inszeniert.
- Begleiter: Portrait, Hintergrund, Vertrauen, Bindung, Loyalität, Erinnerungen und persönliche Quests.
- NPC-Dialoge: klassisches Portrait- und Gesprächsfenster; Dialogaktionen bleiben an die vorhandene Engine gebunden.
- Handel/Handwerk: einheitliche Designsprache mit getrennten Funktionslayouts.
- Talente: vorhandene Skill- und Talentdaten bilden die spielmechanische Grundlage; keine erfundenen Knoten.
- Quests: vorhandene Haupt- und Begleiterquestzustände mit Fortschrittsanzeige; neue Questtypen werden nicht vorgetäuscht.
- Sound: dynamische Musik nach Spielsituation ist konzeptionell festgelegt, benötigt aber noch Audioassets und Playerintegration.
- Niederlagen: erzählerische Folgen nur, wenn Engine und Questlogik sie unterstützen.
- Speicher: bestehende automatische Speicherung, Export/Import und getrennte normale/Entwickler-Spielstände bleiben erhalten. Mehrere vollwertige Slots erfordern eine separate Persistenzerweiterung.
- Schwierigkeit: Einfach, Normal, Schwer, Legendär; Regelwirkung benötigt Engine-Erweiterung und wird nicht als bereits aktiv ausgegeben.
- Mobile: natürliche Inhalts-Scrollbereiche, feste untere Navigation, Touchflächen und Safe-Area-Unterstützung.

## Phasenstatus
- Phase 1: Design-Tokens, Fünf-Punkte-Navigation, Unterbereiche, Ortskopf, Statuskarten und drei Ortsillustrationen veröffentlicht.
- Phase 2: Immersiver, szenenzentrierter Spielbildschirm veröffentlicht; Spielnavigation in der Mitte hervorgehoben; NPCs, Auftragsübersicht und Weltgeschehen aus dem aktiven Spielbildschirm in den Bereich „Welt → Umgebung“ ausgelagert.
- Weitere UI-Oberflächen: Charakter-/Ausrüstungsbildschirm, Inventarraster, Gegenstandsdetails, Questjournal, illustrierte Kartenhierarchie, NPC-Dialogfenster, Begleiterportraits und cineastisches Kampffeld.
- Weitere Aufgaben: echte 3D-Modelle, hochauflösende fotorealistische Artworks, detaillierte Karten für jede Region, Audioassets/Player, Mehrfach-Speicherplätze und Engine-gestützte Schwierigkeitsgrade.

## Technische Leitplanken
1. Die Engine bleibt Quelle der Wahrheit.
2. Keine Änderung der Spielfortschrittslogik im reinen UI-Redesign.
3. Bestehende Spielstände, Import/Export und Entwicklerspielstand bleiben kompatibel.
4. Jeder Bildschirm wird einzeln getestet.
5. Keine Platzhalter-Aktionen; sichtbare Buttons führen reale Aktionen aus.
6. iPhone zuerst, danach Tablet/Desktop.
7. Direkt auf main ohne Pull Requests; Regressionstests, Type-Check und Build vor Deployment.


## Speichersystem und Schwierigkeitsgrade – ergänzt
- Drei unabhängige manuelle Speicherplätze wurden neben dem bisherigen Autosave ergänzt.
- Der bestehende JSON-Export/Import und der separate Entwicklerspielstand bleiben erhalten.
- Schwierigkeitswahl: Einfach, Normal, Schwer und Legendär. Sie verändert gegnerische Trefferchance und Schaden. Legacy-Saves ohne Feld werden auf Normal migriert.
- Die dynamische Musik und ein vollständiger Sound-Player benötigen noch passende Audioassets; aktuell ist keine Musik-Wiedergabe integriert.


## Feinschliff
- Talentübersicht visuell in die drei gewählten Pfade Klinge, Heilkunst und Arkanes gegliedert; die vorhandenen drei Talente bleiben die einzigen freischaltbaren Talente.
- Soundrichtung und Szenenwechsel sind dokumentiert, aber keine Musik-/Audioassets oder Wiedergabe-Steuerung sind im Prototyp enthalten.
- iPhone-Detailansicht im Inventar folgt jetzt der aktiven Filterkategorie.


## Arkanum 1.0 — Cinematic world scenes
- Stadtorte erhalten eigene Szenenillustrationen statt eines einzigen wiederverwendeten Stadtmotivs.
- Marktplatz, Gildenhaus, Schenke, Stadttor, Akademie, Schmiede, Rathaus, Tempel und Banditenlager besitzen jeweils eine eigene Licht- und Architekturkomposition.
- Porträts und Szenen verwenden dieselbe gedämpfte, warme Fantasy-Farbwelt mit goldenen Lichtakzenten.


## Arkanum 1.1 — Hochwertige NPC-Porträts und visuelles Finish
- Neun individuelle, cineastisch-realistische Porträts werden als gemeinsamer, optimierter WebP-Atlas ausgeliefert.
- NPC-, Dialog-, Begleiter- und Händleransichten verwenden dieselbe Bildquelle und eine eindeutige Sprite-Zuordnung.
- Einheitliche 4:5-Bildrahmen verhindern verzerrte Gesichter; mobile Layouts behalten lesbare Porträtgrößen.
- Ortsillustrationen erhalten eine feinere Licht-/Kontrastbehandlung, eine dezente Innenrahmung und bessere Tiefenwirkung.
- Navigations- und Dialogflächen nutzen einen konsistenten Obsidian-/Bronze-Look sowie sichtbare Tastatur-Fokuszustände.
- Die Atlasdaten werden vor Dev-Start, Tests und Build validiert und zusammengesetzt; die Spiel- und Speicherlogik bleibt unangetastet.

- Startseite und Hauptnavigation verwenden die freigegebene Dark-Fantasy-/Antikgold-Gestaltung mit klarer Hierarchie und großen Touchflächen.
- Regionssymbole sind eigenständige SVG-Piktogramme statt Unicode-Zeichen.
