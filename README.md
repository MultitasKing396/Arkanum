# Arkanum

Ein responsives, webbasiertes Fantasy-Rollenspiel im Königreich Artemis.

## Entwicklungsstand

**Version:** 0.1 – technischer Grundstein

Das erste spielbare Kapitel beginnt in Aurelion. Die Spielwelt und ihre Regeln werden durch eine deterministische Spiel-Engine verwaltet. KI-Komponenten dürfen Vorschläge für Dialoge, Erzählung und Quests liefern, aber den kanonischen Spielzustand nicht direkt verändern.

## Geplante Architektur

- Next.js, React und TypeScript
- Tailwind CSS für die responsive Oberfläche
- PostgreSQL und Prisma für persistente Spielstände
- Regel-Engine für D20-Proben, Attribute, Kampf und Inventar
- austauschbarer Adapter für KI-Dienste

## Entwicklungsprinzipien

1. Die Engine validiert jede Zustandsänderung.
2. Würfe und Regelentscheidungen werden serverseitig berechnet.
3. NPCs, Quests und Spielstände erhalten persistente IDs.
4. Mobile Bedienbarkeit hat Priorität.
5. Die erste Version konzentriert sich auf eine kleine, vollständige Spielsituation in Aurelion.

## Status

Der technische Starter und die erste vertikale Spielstrecke werden schrittweise aufgebaut.