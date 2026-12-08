# Regel-Engine

Die erste Spielstrecke verwendet D20-Proben, Attributsmodifikatoren, Punktkauf, Klassen- und Volksboni sowie einen rundenbasierten Kampf. Der Kern liegt in `src/game/engine.ts`.

Stand 0.8: Die Engine verwaltet Spieleraktionen, Begleitergruppen, Begleiter-Ausrüstung, Spezialangriffe, NPC-Beziehungen und Weltzeit. Die Client-Version bleibt ein Singleplayer-Prototyp mit lokalem Speicher. Vor Multiplayer oder vertrauenswürdigen Online-Spielständen muss die Engine serverseitig ausgeführt und jede Aktion serverseitig validiert werden.
