# Regel-Engine

Die erste Spielstrecke verwendet D20-Proben, Attributsmodifikatoren, Punktkauf, Klassen- und Volksboni sowie einen rundenbasierten Kampf. Der Kern liegt in `src/game/engine.ts`.

Die aktuelle Client-Version ist ein Singleplayer-Prototyp mit lokalem Speicher. Vor Multiplayer oder vertrauenswürdigen Online-Spielständen muss die Engine serverseitig ausgeführt und jede Aktion serverseitig validiert werden.
