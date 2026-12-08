# Manuelle QA-Checkliste für Arkanum 0.8

- [ ] Neue Figur mit gültigem Namen erstellen.
- [ ] Das 27-Punkte-Budget darf nicht überschritten werden.
- [ ] Volk und Klasse verändern die resultierenden Attribute.
- [ ] Spielstand nach Neuladen wiederherstellen.
- [ ] Zwischen Großmarkt, Gildenhaus, Schenke und Osttor reisen.
- [ ] Quest am Gildenbrett annehmen.
- [ ] Mit Mara, Orin, Seren und Liva sprechen.
- [ ] Ostweg betreten und Spuren untersuchen.
- [ ] Banditenlager erreichen und Kampf beginnen.
- [ ] Angriff, Verteidigung, Heiltrank und Flucht prüfen.
- [ ] Nach Sieg Lieferkiste finden und zu Mara bringen.
- [ ] Questabschluss, Münzen, Erfahrung und Stufenaufstieg überprüfen.
- [ ] Gegenstände beim Händler kaufen und im Inventar verwenden.
- [ ] Neues Abenteuer über Einstellungen zurücksetzen.
- [ ] Layout auf iPhone-Breite und Desktop prüfen.

- [ ] Spielstand als JSON exportieren.
- [ ] Exportdatei erneut importieren und Charakter/Inventar/Quest prüfen.
- [ ] Ungültige JSON-Datei wird abgewiesen, ohne aktuellen Stand zu überschreiben.
- [ ] Alte Begleiter-Spielstände ohne typed equipment/abilities/condition werden migriert.
- [ ] Ungültige Begleiterwerte und unbekannte Fähigkeiten werden beim Import abgewiesen.
- [ ] Waffen und Rüstungen können aus dem Rucksack an Begleiter übertragen werden.
- [ ] Ersetzte Begleiter-Ausrüstung kehrt in den Rucksack zurück.
- [ ] Begleiter-Ausrüstung kann abgelegt werden.
- [ ] Livas Präzisionsschuss und Kaels Schildstoß prüfen Trefferwurf und gegnerische RK.
- [ ] Begleiter mit 0 LP unterstützen den Kampf nicht.
- [ ] Freie Texteingaben lösen ausschließlich bekannte, verfügbare Engine-Aktionen aus.
- [ ] Unbekannte Texteingaben verändern keine Spielwerte.
- [ ] NPC-Tageszeiten, Markttag, Ratssitzung und Nachtzustand prüfen.
- [ ] iPhone: Ausrüstungs- und Fähigkeitsaktionen bleiben bedienbar.
- [ ] Regression: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.


## Immersives Redesign 0.9
- [ ] Die untere Navigation zeigt Welt, Inventar, Spielen, Gruppe und Charakter in dieser Reihenfolge.
- [ ] Spielen ist mittig und optisch hervorgehoben.
- [ ] Beim aktiven Spielen sind Kopfzeile und Unterbereichsnavigation ausgeblendet.
- [ ] Die aktuelle Szene zeigt ein großes Orts-Artwork, Ort, Stimmung, Tag und Uhrzeit.
- [ ] Der Erzähltext stellt die Umgebung in den Vordergrund und wiederholt nicht ständig den Charakternamen.
- [ ] Nur kontextbezogene Handlungen werden im Spielbildschirm angezeigt.
- [ ] Freie Texteingabe ist eingeklappt und weiterhin erreichbar.
- [ ] NPC-Liste, Auftragsübersicht und Weltgeschehen sind unter Welt → Umgebung erreichbar.
- [ ] Quests, Chronik, Karte und Erkundung sind über den Weltbereich erreichbar.
- [ ] Einstellungen sind außerhalb des aktiven Spielbildschirms über das Zahnrad erreichbar.
- [ ] Kampfansicht, Kampfaktionen und Lebenspunkte bleiben im Kampf sichtbar.
- [ ] Navigation bleibt auf iPhone-Breite bedienbar und berücksichtigt Safe Areas.
- [ ] Bestehende Spielstände, Charakteraktionen und Autosave funktionieren unverändert.


## Szenen- und Porträt-Upgrade 1.0
- [ ] Jeder Aurelioner Hauptort zeigt sein eigenes Szenenmotiv.
- [ ] Wald, Banditenlager und Ruinen behalten passende, getrennte Motive.
- [ ] Alle neun NPC-Porträts laden in Umgebung, Dialog und Begleiteransicht.
- [ ] Keine Porträt- oder Szenenressource liefert einen 404-Fehler.
- [ ] iPhone: Szenen bleiben im 16:9-Bildausschnitt gut lesbar und Motive werden nicht unvorteilhaft abgeschnitten.


## Visuelles Qualitäts-Upgrade 1.1
- [ ] Die neun NPC-Porträts stimmen mit Mara, Orin, Seren, Liva, Kael, Bruna, Elian, Celene und Ava überein.
- [ ] Kein Gesicht ist in NPC-Liste, Dialogfenster, Begleiterkarte oder Händlerfenster verzerrt.
- [ ] Dialog- und Begleiterporträts bleiben auf iPhone-Breite vollständig sichtbar.
- [ ] Alle Atlas-Ausschnitte sind richtig zugeordnet und zeigen keine Nachbarporträts.
- [ ] Szenenrahmen, Licht-/Kontrastbehandlung und Navigation sind auf Desktop und iPhone konsistent.
- [ ] Tastatur-Fokus ist bei Aktions- und Navigationsbuttons sichtbar.
- [ ] Der Build erzeugt die WebP-Datei aus den versionierten Atlas-Teilen und prüft den Dateikopf.
