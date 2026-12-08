# Arkanum

Ein responsives, webbasiertes Fantasy-Rollenspiel im Königreich Artemis. Das erste Abenteuer beginnt in Aurelion.

## Arkanum 0.1 – spielbarer Prototyp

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

Danach http://localhost:3000 öffnen. Die veröffentlichte Testversion wird nach erfolgreichem GitHub-Pages-Build unter https://multitasking396.github.io/Arkanum/ erreichbar sein.

Prüfungen: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Architektur

- `src/app`: Next.js-Oberfläche und responsive Gestaltung
- `src/game`: Charakterbau, Spielzustand, Aktionen und lokale Speicherung
- `src/engine`: Regelmodule für Würfel und Kampf
- `src/ai`: Schnittstelle für den späteren KI-Spielleiter
- `prisma`: geplantes persistentes Datenmodell
- `docs`: Welt-, Regel- und Entwicklungsdokumentation

## Grenzen von 0.1

Der Prototyp ist ein lokales Singleplayer-Spiel. Spielstände liegen im Browser des jeweiligen Geräts und werden nicht synchronisiert. Die Engine läuft in dieser Version clientseitig und ist noch nicht serverseitig abgesichert. Freie Texteingaben werden über einfache Muster interpretiert. Ein externer KI-Spielleiter, KI-Bilder, Datenbankanbindung, Begleiter und umfangreiche Simulationen sind noch nicht aktiv.

KI darf später Erzählung und Vorschläge liefern. Würfe, Kampf, Inventar, Belohnungen und dauerhafte Zustandsänderungen müssen weiterhin von der Regel-Engine geprüft werden.
