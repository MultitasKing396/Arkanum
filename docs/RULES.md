# Regelkern – Arkanum 0.8

## Proben
- Wurf: W20 + Attributsmodifikator + Fertigkeitsrang.
- Erfolg bei Erreichen oder Überschreiten des Schwierigkeitsgrads.
- Attributsmodifikator: `floor((Attribut - 10) / 2)`.
- Fertigkeitsränge: Ungeübt +0, Anfänger +1, Geübt +2, Fortgeschritten +3, Experte +4, Meister +5.
- Schwierigkeitsgrade: 5 sehr leicht, 10 leicht, 12 normal, 15 anspruchsvoll, 18 schwer, 22 sehr schwer, 25 extrem, 30 außergewöhnlich.
- Vorteil/Nachteil: zwei W20, höherer/niedrigerer Wert; neutralisiert sich gegenseitig und stapelt nicht.
- Natürliche 20: kritischer zusätzlicher Schadenswürfel bei Angriffen. Natürliche 1: automatischer Fehlschlag bei Angriffen. Bei Fertigkeitsproben zählt die Gesamtsumme.

## Charakter
Sechs Attribute: Stärke, Geschick, Konstitution, Intelligenz, Weisheit und Charisma. Alle beginnen bei 8. Charaktere erhalten 27 Punkte zum Kauf bis maximal 15 vor Volks- und Klassenboni.

## Kampf
Der aktuelle Regelkern nutzt rundenbasierten Kampf mit Angriff, Verteidigung, Heiltrank und Flucht. Im Banditenlager ist alternativ ein Schleichversuch möglich: W20 + GE-Modifikator gegen SG 15. Bei Erfolg wird die Lieferung ohne Kampf geborgen; bei einem Fehlschlag wird der Wachposten alarmiert. Magier können arkane Geschosse wirken (3 Mana, W20 + INT-Modifikator + Übungsbonus gegen RK); Kleriker können heilendes Licht einsetzen (4 Mana, bis zu 10 LP Heilung). Ein Angriff ist W20 + relevanter Attributsmodifikator + Übungsbonus + Waffenbonus gegen Rüstungsklasse. Rüstung erhöht die Verteidigung. Eine Niederlage führt im Prototyp nicht zum endgültigen Charaktertod.

## Ressourcen
Lebenspunkte und Mana. Die Erholung ist derzeit vereinfacht; eine Rast außerhalb von Kämpfen stellt beide Ressourcen vollständig wieder her.

## Begleiter
- Höchstens zwei Begleiter können gleichzeitig aktiv sein.
- Begleiter besitzen eigene LP, RK, Angriffswert, Erfahrung, Loyalität, Erinnerungen und Ausrüstung.
- Waffen und Rüstungen werden aus dem Spielerinventar übertragen; beim Ablegen gehen sie zurück in den Rucksack.
- Liva besitzt Präzisionsschuss, Kael Schildstoß. Beide Fähigkeiten verwenden einen W20-Angriffswurf gegen die gegnerische RK; eine natürliche 1 verfehlt, eine natürliche 20 trifft kritisch.
- Ausgerüstete Waffenboni werden zusätzlich zum persönlichen Angriffswert berücksichtigt.
- Begleiterdaten werden beim Import validiert; ältere Spielstände erhalten sichere Standardwerte.

## Weltzeit und Wirtschaft
Die Weltzeit läuft in Spielminuten. NPC-Aufenthaltsorte folgen Tagesroutinen. Markttage treten an jedem sechsten Spieltag zwischen 08:00 und 18:00 Uhr auf; Ereignisse und Händlerpreise werden aus Tag, Uhrzeit und Ruf berechnet. Die Simulation ist ereignisorientiert und nicht als permanente Echtzeit-Weltsimulation ausgeführt.
