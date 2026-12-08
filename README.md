# Arkanum

## Aktuelle Version: 1.4.0

Das visuelle Redesign übernimmt die freigegebenen cineastischen Vorlagen: Vollbild-Startmenü, Obsidian-/Antikgold-Oberflächen, klare Regionssymbole und eine unverzerrte Charakterdarstellung. Spiel- und Speicherlogik bleiben erhalten.

Ein responsives, webbasiertes Fantasy-Rollenspiel im Königreich Artemis. Das erste Abenteuer beginnt in Aurelion.

## Arkanum 0.8 – erweiterter spielbarer Prototyp

Der erste vertikale Spielabschnitt enthält:

- Charaktererstellung mit vier Völkern, sechs Klassen und 27-Punkte-Attributkauf
- Volks- und Klassenmodifikatoren, Startausrüstung und Ressourcen
- Aurelion mit Großmarkt, Gildenhaus, Schenke und Osttor
- Reise zum Waldpfad und einem Banditenlager
- D20-Erkundungsproben und kontextabhängige Aktionen
- Quest „Die verschwundene Lieferung“ mit Spurensuche, Schleichweg oder Kampf, Fund und Abgabe
- Rundenbasierten Kampf mit Angriff, Verteidigung, Heiltrank und Flucht
- Klassenspezifische Kampfzauber für Magier und Kleriker mit Mana-Kosten
- Charakterblatt, Inventar, Auftragsbuch, Karte und Chronik
- Automatisches Speichern im Browser (localStorage)
- Export und Import von Spielständen als validierte JSON-Sicherung

## Lokal starten

Voraussetzung: Node.js 20.9 oder neuer.

```bash
npm install
npm run dev
```

Danach http://localhost:3000 öffnen. Die veröffentlichte Testversion ist nach erfolgreichem Deployment unter https://multitasking396.github.io/Arkanum/ erreichbar. Die veröffentlichte Testversion wird nach erfolgreichem GitHub-Pages-Build unter https://multitasking396.github.io/Arkanum/ erreichbar sein.

Prüfungen: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`. Der Ablauf für einen ersten Durchgang steht in `docs/PLAYTEST.md`.

## Architektur

- `src/app`: Next.js-Oberfläche und responsive Gestaltung
- `src/game`: Charakterbau, Spielzustand, Aktionen und lokale Speicherung
- `src/engine`: Regelmodule für Würfel und Kampf
- `src/ai`: Offline-Intent-Interpreter; generativer KI-Spielleiter mit Backend folgt
- `prisma`: geplantes persistentes Datenmodell
- `docs`: Welt-, Regel- und Entwicklungsdokumentation

## Veröffentlichung der Testversion

Der Workflow `Test and deploy Arkanum` baut die App und veröffentlicht sie über GitHub Pages. Beim ersten Einsatz muss unter **Repository → Settings → Pages → Build and deployment → Source** einmalig **GitHub Actions** ausgewählt sein. Falls ein Commit keinen automatischen Lauf auslöst, kann der Workflow unter [GitHub Actions](https://github.com/MultitasKing396/Arkanum/actions/workflows/arkanum.yml) über **Run workflow** auf dem Branch `main` gestartet werden.

## Aktueller Umfang und Grenzen (0.8)

- Zwei rekrutierbare Begleiter mit Gruppenverwaltung, Erinnerungen, Beziehungen, Erfahrung, Training, eigener Ausrüstung und individuellen Kampffähigkeiten.
- Regelbasierte NPC-Tagesroutinen, Erinnerungen und beziehungsabhängige Gesprächsreaktionen.
- Tagesereignisse, Markttage und dynamische Preise; die Welt wird ereignisorientiert ausgewertet.
- Ein lokaler Intent-Interpreter ordnet freie Eingaben bekannten Engine-Aktionen zu.
- Das Spiel bleibt ein clientseitiges Singleplayer-Spiel mit localStorage und statischem GitHub-Pages-Deployment.

**Noch nicht verbunden:** Ein externes generatives Sprachmodell, autonome NPC-Entscheidungen im Hintergrund, Cloud-Speicherung, Datenbanksynchronisierung und serverseitige Aktionsvalidierung. Dafür ist wegen des statischen Exports ein vertrauenswürdiger Backend-Dienst nötig. Es wird kein API-Schlüssel im Browser hinterlegt.

KI-Vorschläge dürfen niemals direkt den kanonischen Spielstand ändern. Würfe, Kampf, Inventar, Belohnungen und dauerhafte Zustandsänderungen bleiben Aufgabe der Regel-Engine.
