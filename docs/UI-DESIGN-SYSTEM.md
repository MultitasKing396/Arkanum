# Arkanum – UI-Designsystem und Umbauplan

Stand: 2026-12-08  
Ziel: Mobile-first Redesign für iPhone mit Desktop-Anpassung.

## Verbindliche Designentscheidungen

- Dark Fantasy trifft modernes Konsolen-RPG.
- Farben: Obsidian/Schwarz (#111112), dunkles Metall (#29251F), Antikgold (#B89552), Elfenbein (#E8DFC9); Dunkelrot für Gefahr, Waldgrün für Erfolg/Heilung.
- Typografie: elegante Serifenschrift für Titel, moderne Systemschrift für Lesetexte und Zahlen.
- Bildsprache: realistisch und cineastisch; individuelle Orts-Artworks, Charakterportraits und Gegenstandssymbole.
- Informationsfelder: dunkle Flächen mit feinen goldenen Rahmen.
- Navigation: fünf feste Bereiche – Welt, Abenteuer, Held, Inventar, Gemeinschaft. Einstellungen über das Zahnrad im Kopfbereich.
- Unterbereiche:
  - Welt: Weltkarte, Erkundung
  - Abenteuer: Abenteuer-Dashboard, Quests, Chronik
  - Held: Charakter, Talente
  - Inventar: Rucksack, Handel, Handwerk
  - Gemeinschaft: Begleiter, Fraktionen
- Startbildschirm im Spiel: Abenteuer-Dashboard mit aktuellem Ort, aktiver Quest, Charakterstatus, Ereignissen und kontextuellen Aktionen.
- Charakter: 3D-/Charakterdarstellung und Portraits; Inventar mit Raster und Detailansicht.
- Weltkarte: Welt-, Regional- und Ortsansichten; Landschaft grundsätzlich sichtbar, Geheimnisse und wichtige Informationen werden entdeckt.
- Kampf: taktische Oberfläche; normale Aktionen zurückhaltend, kritische Treffer und Spezialfähigkeiten stärker inszeniert.
- Begleiter: Portrait, Hintergrund, Vertrauen, Bindung, Loyalität, Erinnerungen und persönliche Quests.
- NPC-Dialoge: klassisches Portrait- und Antwortfenster.
- Handel/Handwerk: einheitliche Designsprache, aber getrennte Funktionslayouts.
- Talente: drei große Pfade mit freischaltbaren Fähigkeiten.
- Quests: Haupt-, Neben-, Begleiter-, Fraktions- und dynamische Weltquests mit langfristigen Konsequenzen.
- Musik: dynamisch nach Stadt, Wildnis, Dungeon, Kampf und Bosskampf; getrennte Lautstärkeregler.
- Niederlagen: erzählerische Folgen wie Bewusstlosigkeit, Gefangennahme oder alternative Ereignisse nur, wenn Engine und Questlogik sie unterstützen.
- Speicher: automatische und manuelle Speicherung, mehrere Slots; Export/Import beibehalten.
- Schwierigkeit: Einfach, Normal, Schwer, Legendär; während des Spiels veränderbar.
- Mobile: natürliche Inhalts-Scrollbereiche, feste untere Navigation, sichere Touchflächen und Safe-Area-Unterstützung.

## Technische Leitplanken

1. Spiel-Engine bleibt Quelle der Wahrheit für alle Spielregeln und Zustandsänderungen.
2. UI-Redesign darf weder Spielmechaniken noch Save-Datenformate ohne explizite Notwendigkeit verändern.
3. Bestehende Spielstände, Import/Export und separater Entwicklerspielstand müssen erhalten bleiben.
4. Jeder Hauptbereich wird einzeln umgebaut und getestet.
5. Keine Platzhalter-Aktionen: Jeder sichtbare Button muss eine echte Funktion auslösen.
6. Erst iPhone-Layout, anschließend Tablet/Desktop.
7. Keine PRs; Änderungen direkt auf main, mit CI-Prüfung vor Veröffentlichung.

## Phasen

1. Bestandsaufnahme, Design-Tokens und Navigation/Dashboard.
2. Charakter, Talente, Ausrüstung und Inventar.
3. Weltkarte, Ortsansichten und Erkundung.
4. Quests, Chronik und NPC-Dialoge.
5. Begleiter, Fraktionen, Handel und Handwerk.
6. Kampfoberfläche, Animationen und Sound.
7. Einstellungen, Schwierigkeitsgrade und mehrere Speicherplätze.
8. Mobile QA, Regressionstests und Veröffentlichung.

## Umsetzungsstatus

- Phase 1 gestartet: Design-Tokens, feste Fünf-Punkte-Navigation, Unterbereiche, minimaler Ortskopf, dynamische Statuskarten und drei originale SVG-Ortsillustrationen.
- Noch offen: vollständige Bildschirm-Redesigns, Portraits, Gegenstandsgrafiken, Musik-/Sound-Assets, Schwierigkeitsgrad- und Mehrfach-Speicherlogik.
