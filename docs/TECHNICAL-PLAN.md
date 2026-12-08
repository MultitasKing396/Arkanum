# Arkanum 0.8 – technischer Stand und weiterer Entwicklungsplan

## Produktziel
Ein erzählerisches, reaktives Fantasy-Rollenspiel als mobile-first Web-App. Die Spielwelt soll glaubwürdig auf Entscheidungen reagieren, ohne eine vollständige Welt in Echtzeit simulieren zu müssen.

## Verbindliche Architekturregeln
- Die Spiel-Engine besitzt den kanonischen Spielzustand.
- KI-Modelle dürfen Dialoge, Erzähltexte und Questvorschläge erstellen, aber nicht direkt Datenbankzustände verändern.
- Alle KI-Vorschläge werden strukturiert validiert, gegen Regeln geprüft und erst dann angewendet.
- NPCs und Fraktionen werden ereignisgesteuert simuliert; Hintergrundaktivität wird nicht für jede Figur sekündlich berechnet.
- Der Prototyp bleibt zunächst Singleplayer und browserbasiert.

## Bausteine

| Bereich | Verantwortung | Stand |
|---|---|---|
| Web-Client | Darstellung, Charakterbau, Eingabe, Journal | 0.8 vorhanden |
| Regel-Engine | Proben, Kampf, Ressourcen, Belohnungen | 0.8 erweitert |
| Spielzustand | Ort, Zeit, Flags, Queststatus, Inventar | 0.8 vorhanden |
| Save-System | lokale Persistenz im Browser | 0.8 mit Legacy-Migration |
| Intent-Interpreter | sichere Zuordnung freier Texte zu bekannten Aktionen | 0.8 regelbasierter Offline-Interpreter |
| KI-Spielleiter | generative Interpretation, Dialog, Erzählung | Adaptertyp vorhanden; kein Modell/Backend verbunden |
| Datenbank | Kampagnen, Charaktere, NPCs, Quests, Ereignisse | Prisma-Schema, noch nicht verbunden |
| Bildsystem | Szenen- und NPC-Bilder, Cache | später |

## Spielzug-Workflow
1. Spieler wählt eine vorgeschlagene Aktion oder gibt Text ein.
2. Die Eingabe wird in eine Aktion oder einen KI-Vorschlag übersetzt.
3. Die Engine prüft Voraussetzungen und Berechtigungen.
4. Würfel und Regeln werden ausgeführt.
5. Der kanonische Zustand wird aktualisiert.
6. Die Erzählung beschreibt das Ergebnis.
7. Der Spielstand wird gespeichert.

## Umgesetzter Stand 0.8
- Begleiter tragen eigene Waffen und Rüstungen; Ausrüstung kann aus dem Spielerinventar übertragen und zurückgegeben werden.
- Liva und Kael besitzen individuelle, engine-validierte Spezialangriffe.
- Begleiter-Spielstände werden tiefer validiert und Legacy-Daten erhalten Standardwerte.
- NPC-Tagesroutinen, Erinnerungen und Beziehungsreaktionen sind aktiv.
- Weltzeit, Markttage, Tagesereignisse und dynamische Händlerpreise sind regelbasiert.
- Freie Texteingaben werden lokal auf erlaubte Engine-Aktionen abgebildet; unbekannte Absichten verändern den Zustand nicht.
- Die UI zeigt Begleiter-Ausrüstung und Fähigkeiten.

## Grenzen und nächste Entwicklungsstufen
Ein echter generativer KI-Spielleiter und autonome NPC-Agenten benötigen einen vertrauenswürdigen Serverdienst. Das aktuelle Next.js-Projekt exportiert eine statische Website für GitHub Pages; Modellschlüssel dürfen nicht in den Client eingebaut werden. Vor einer Modellintegration ist ein separater API-Proxy mit Authentifizierung, Rate-Limits, Schema-Validierung und Kostenkontrolle bereitzustellen.

### 0.9 – servergestützter KI-Spielleiter
- Backend-Adapter für ein externes Sprachmodell, ohne Schlüssel im Browser
- strukturierte Vorschläge, Schema-Validierung und Allowlist vorhandener Engine-Aktionen
- Dialogkontext aus Queststatus, NPC-Beziehungen und jüngsten Erinnerungen
- Tests gegen Prompt-Injection, erfundene Items und unzulässige Zustandsänderungen

### 1.0 – persistente Welt und NPC-Agenten
- Ereigniswarteschlange und zeitversetzte NPC-Entscheidungen
- Fraktionsziele, Vorräte, Beziehungen und sichtbare Weltfolgen
- optionale Datenbankpersistenz und Synchronisierung

### 0.2 – stabiler Kern
- Engine in isolierte, unit-testbare Module teilen
- serverseitige Aktionsvalidierung und API
- robuste Save-Migrationen und mehrere Speicherstände
- vollständige Klassenfähigkeiten, Zustände und Ausrüstungsregeln

### 0.3 – KI-Spielleiter
- austauschbarer Modelladapter
- strukturierte Aktionsvorschläge mit Schema-Validierung
- NPC-Gedächtnis und kontextbezogene Dialoge
- Schutz vor erfundenen Items, Würfen und nicht autorisierten Zustandsänderungen

### 0.4 – Aurelion erweitern
- weitere Stadtviertel und Orte
- Händler, Preise, Ausrüstung und Training
- mehrere Questpfade und Konsequenzen
- Wachen, Gilden und wiederkehrende NPCs

### 0.5 – Persistenz und Medien
- PostgreSQL/Prisma anbinden
- mehrere Geräte und Kampagnen
- Bildgenerierung mit Asset-Cache
- verbesserte Karte und Ortsdarstellung
