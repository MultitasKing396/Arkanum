# Spieltest-Leitfaden – Arkanum 0.8

## In wenigen Minuten losspielen

1. Starte ein neues Abenteuer, gib einen Namen ein und wähle Volk und Klasse.
2. Für den alternativen Schleichweg empfiehlt sich ein Schurke mit hohem Geschick. Für den Kampf ist ein Krieger gut geeignet.
3. Du beginnst am Großmarkt. Reise zum Gildenviertel und sprich mit Mara oder sieh dir direkt das Auftragsbrett an.
4. Nimm „Die verschwundene Lieferung“ an.
5. Kehre zum Großmarkt zurück, gehe zum Osttor und betrete den Waldpfad.
6. Untersuche die Spuren und folge ihnen zum Banditenlager.
7. Entscheide dich:
   - **Schleichen:** Geschickprobe gegen SG 15. Bei Erfolg nimmst du die Kiste ohne Kampf.
   - **Kämpfen:** Besiege den Wegelagerer. Du kannst angreifen, verteidigen, Heiltränke nutzen oder fliehen. Magier und Kleriker besitzen zusätzlich eigene Zauber.
8. Bringe die Kiste zu Mara zurück. Du erhältst Münzen und Erfahrung.
9. Prüfe Charakterblatt, Inventar, Karte und Chronik. Exportiere unter Einstellungen eine Sicherungsdatei.

## Was du ausprobieren kannst

- Alle vier Völker und sechs Klassen.
- Die Attributsverteilung mit 27 Punkten.
- Heiltränke und Reisebrot beim Händler.
- Gerüchte in der Schenke.
- Erkundungsproben am Waldpfad.
- Schleichweg und Kampf als alternative Questlösungen.
- Magier-Arkanzauber und Kleriker-Heilzauber.
- Automatisches Speichern, Export und Import.

## iPhone

Die App wird über HTTPS bereitgestellt. Öffne sie in Safari und nutze **Teilen → Zum Home-Bildschirm**, um Arkanum wie eine Web-App zu starten. Beim ersten Laden ist eine Internetverbindung erforderlich. Nach dem Laden versucht der Service Worker, die Startseite und die benötigten statischen Dateien offline verfügbar zu halten. Der Spielstand wird lokal in Safari gespeichert.

## Zusätzliche Tests in 0.8

- Liva und Kael zu unterschiedlichen Tageszeiten antreffen und rekrutieren.
- Beide Begleiter gleichzeitig aktivieren; den Höchstwert von zwei prüfen.
- Waffen und Rüstungen aus dem Rucksack übertragen und wieder ablegen.
- Präzisionsschuss (Liva) und Schildstoß (Kael) im Kampf auslösen.
- Beziehungen und Erinnerungen durch Gespräche sowie persönliche Quests verändern.
- Markttag, Nacht und NPC-Aufenthaltszeiten vergleichen.
- Freie Eingaben testen und prüfen, dass nur verfügbare Engine-Aktionen ausgeführt werden.
- Alte Spielstände importieren und Begleiter-Migration kontrollieren.

## Bekannte Grenzen

Der Intent-Interpreter arbeitet lokal und regelbasiert. Ein externes generatives Sprachmodell ist nicht angeschlossen. NPC-Zeitpläne, Marktpreise und Ereignisse sind deterministische Regeln; es gibt noch keine autonome Hintergrundsimulation. Cloud-Speicherung und geräteübergreifende Synchronisierung sind nicht aktiv.
