import type { GameAction, LocationId } from "./types";

export const LOCATIONS: Record<LocationId, { name: string; district: string; description: string; mood: string }> = {
  "aurelion-grossmarkt": {
    name: "Aurelions Großmarkt", district: "Mittlerer Ring · Großmarktviertel",
    description: "Das Herz des mittleren Rings pulsiert im Takt der Stadt. Zwischen bunten Marktständen, Karren und steinernen Arkaden handeln Menschen, Elfen, Zwerge und Orks Seite an Seite. Der Duft von frisch gebackenem Brot mischt sich mit Gewürzen und dem Rauch kleiner Kohlebecken.",
    mood: "Ein geschäftiger Morgen liegt über dem Platz.",
  },
  "aurelion-gildenviertel": {
    name: "Das Gildenhaus", district: "Mittlerer Ring · Gildenviertel",
    description: "Über dem Eingang des massiven Fachwerkhauses hängt ein Schild mit gekreuztem Schwert und Wanderstab. Drinnen riecht es nach Leder, Pergament und altem Holz. Abenteurer vergleichen Karten, während am Brett neue Aufträge befestigt werden.",
    mood: "Stimmengewirr und das Klirren von Ausrüstung erfüllen den Raum.",
  },
  "aurelion-schenke": {
    name: "Zum Kupfernen Fuchs", district: "Äußerer Ring · Schankviertel",
    description: "Die Schenke ist warm und gut besucht. Reisende sitzen an schweren Holztischen, ein Kamin knistert und hinter dem Tresen poliert die Wirtin Gläser. Hier werden Neuigkeiten oft schneller verbreitet als auf dem Markt.",
    mood: "Ein guter Ort, um zuzuhören.",
  },
  "aurelion-stadttor": {
    name: "Osttor von Aurelion", district: "Äußerer Ring · Reisendenviertel",
    description: "Das Osttor wird von zwei breiten Wachtürmen flankiert. Händlerkarren warten auf die Kontrolle, während jenseits der Mauern Felder und bewaldete Hügel liegen. Ein ausgefahrener Weg führt nach Osten in den Wald.",
    mood: "Die Wachen wirken aufmerksam, aber nicht unfreundlich.",
  },
  "aurelion-akademie": {
    name: "Akademie der Sieben Künste", district: "Mittlerer Ring · Akademieviertel",
    description: "Hinter einem schmiedeeisernen Tor erhebt sich ein Komplex aus hellen Steinhäusern und hohen Fenstern. In den Innenhöfen üben Schüler mit Runenkreisen, während aus den Türmen leise magische Resonanzen dringen.",
    mood: "Wissen und Ehrgeiz liegen spürbar in der Luft.",
  },
  "aurelion-werkstatt": {
    name: "Werkhöfe der Zünfte", district: "Äußerer Ring · Handwerkerviertel",
    description: "Schmiedefeuer glimmen hinter offenen Toren. Hämmer schlagen auf Ambosse, Gerber spannen Häute und Schreiner lassen Hobelspäne zu Boden tanzen. Die Zünfte teilen sich den Hof und beobachten Fremde zunächst skeptisch.",
    mood: "Ein geschäftiger Rhythmus aus Feuer, Holz und Metall.",
  },
  "aurelion-rathaus": {
    name: "Haus der Stadtverwaltung", district: "Innerer Ring · Verwaltungsviertel",
    description: "Ein breites Treppenhaus führt zu einer Halle mit den Wappen der drei Ringe. Schreiber führen Listen, Boten warten mit versiegelten Briefen und Ratsmitglieder beraten über die Versorgung der Stadt.",
    mood: "Ordnung, Einfluss und leise politische Spannung.",
  },
  "aurelion-tempel": {
    name: "Tempelbezirk", district: "Innerer Ring · Tempelbezirk",
    description: "Zwischen alten Linden liegen mehrere kleine Heiligtümer. Das größte ist Aureon geweiht; daneben stehen Schreine für Velara und Drakhare. Heiler versorgen Bedürftige, während Priester über Recht, Wandel und Stärke diskutieren.",
    mood: "Räucherwerk liegt in der stillen Morgenluft.",
  },
  waldpfad: {
    name: "Der alte Waldpfad", district: "Außerhalb Aurelions · Östlicher Wald",
    description: "Der gepflasterte Weg geht in einen schmalen Pfad über. Hohe Buchen filtern das Morgenlicht, feuchtes Laub bedeckt den Boden. Zwischen den Stämmen zeichnen sich Spuren ab, die vor kurzem vom Weg abgekommen sind.",
    mood: "Der Wald ist ruhig. Beinahe zu ruhig.",
  },
  banditenlager: {
    name: "Banditenlager", district: "Östlicher Wald · Verlassener Steinbruch",
    description: "Zwischen alten Felswänden stehen hastig errichtete Unterstände. Ein kleines Feuer glimmt, Kisten und Säcke liegen unter einer Plane. Mindestens ein Bewaffneter hält Wache.",
    mood: "Hier solltet ihr nicht unvorbereitet auftreten.",
  },
  ruinenpforte: {
    name: "Die versunkene Pforte", district: "Östlicher Wald · Vergessene Ruinen",
    description: "Moos überwuchert eine halb im Erdreich versunkene Toranlage. In den Steinen sind drei ineinander verschlungene Zeichen zu erkennen. Kühle Luft steigt aus den Spalten darunter empor.",
    mood: "Die Ruinen scheinen älter zu sein als Aurelions Mauern.",
  },
  ruinenhalle: {
    name: "Die Halle der Echos", district: "Vergessene Ruinen · Oberes Gewölbe",
    description: "Säulen aus schwarzem Stein tragen ein Gewölbe voller verwitterter Sternenkarten. Schmale Lichtadern verlaufen durch den Boden, und jeder Schritt kehrt als leises Flüstern zurück.",
    mood: "Etwas in der Tiefe reagiert auf deine Anwesenheit.",
  },
  kryptakammer: {
    name: "Die versiegelte Krypta", district: "Vergessene Ruinen · Tiefenkammer",
    description: "Ein kreisrunder Raum liegt hinter einer schweren Steintür. In seiner Mitte ruht ein steinerner Wächter, dessen Augen wie matte Glut schimmern. Das Siegel auf seiner Brust pulsiert schwach.",
    mood: "Die Luft ist schwer. Der Wächter ist nicht wirklich tot.",
  },
};

export const NPCS = [
  { id: "mara", name: "Mara Eisenblatt", role: "Gildenmeisterin", locationId: "aurelion-gildenviertel" as LocationId, initials: "ME", description: "Ruhig, erfahren und schwer zu beeindrucken.", greeting: "Du bist neu hier. Wenn du Arbeit suchst, habe ich vielleicht etwas für dich." },
  { id: "orin", name: "Orin Kupferhand", role: "Händler", locationId: "aurelion-grossmarkt" as LocationId, initials: "OK", description: "Ein wortgewandter Händler mit wachem Blick.", greeting: "Sieh dich ruhig um. Gute Ware findet immer ein gutes Zuhause." },
  { id: "seren", name: "Seren Vahl", role: "Stadtwache", locationId: "aurelion-stadttor" as LocationId, initials: "SV", description: "Eine aufmerksame Torwache.", greeting: "Der Weg nach Osten ist frei. Im Wald gab es zuletzt allerdings Ärger." },
  { id: "liva", name: "Liva Dorn", role: "Reisende", locationId: "aurelion-schenke" as LocationId, initials: "LD", description: "Eine erschöpfte Reisende mit staubigem Mantel. Sie kennt die Wege im Osten.", greeting: "Ich kam über den Ostweg. Dort draußen stimmt etwas nicht. Mein Bruder ist vor Wochen dort verschwunden." },
  { id: "kael", name: "Kael Varr", role: "Freischaffender Söldner", locationId: "aurelion-schenke" as LocationId, initials: "KV", description: "Ein erfahrener Söldner mit ruhiger Stimme und einem abgewetzten Breitschwert. Er sucht nach einer Gruppe, die mehr als Münzen zu bieten hat.", greeting: "Ich habe lange allein gekämpft. Vielleicht ist es Zeit, wieder jemandem den Rücken freizuhalten." },
  { id: "bruna", name: "Bruna Glutfinger", role: "Zwergische Schmiedemeisterin", locationId: "aurelion-werkstatt" as LocationId, initials: "BG", description: "Eine direkte Handwerkerin, die gute Arbeit höher schätzt als große Worte.", greeting: "Zeig mir Material und ich sage dir, was daraus werden kann." },
  { id: "elian", name: "Magister Elian Voss", role: "Runenkundiger", locationId: "aurelion-akademie" as LocationId, initials: "EV", description: "Ein geduldiger Gelehrter mit einer Vorliebe für alte Inschriften.", greeting: "Die Ruinen im Osten sind keine gewöhnlichen Grabstätten. Ihre Zeichen stammen aus einer älteren Ordnung." },
  { id: "celene", name: "Celene Arvath", role: "Ratssekretärin", locationId: "aurelion-rathaus" as LocationId, initials: "CA", description: "Aufmerksam, sachlich und politisch besser vernetzt, als sie zugibt.", greeting: "Aurelion lebt von Absprachen. Wer Einfluss sucht, sollte zuerst verstehen, wer Verantwortung trägt." },
  { id: "ava", name: "Schwester Ava", role: "Heilerin des Aureon-Tempels", locationId: "aurelion-tempel" as LocationId, initials: "SA", description: "Eine besonnene Heilerin, die niemanden nach Herkunft beurteilt.", greeting: "Kraft allein hält einen Menschen nicht auf den Beinen. Manchmal braucht es Fürsorge." },
];

export const ACTIONS: Record<LocationId, GameAction[]> = {
  "aurelion-grossmarkt": [
    { id: "market-search", label: "Marktstände erkunden", description: "Halte Ausschau nach nützlichen Dingen und Neuigkeiten.", command: "market" },
    { id: "market-trade", label: "Mit Orin handeln", description: "Sprich mit dem Händler über seine Waren.", command: "talk:orin" },
    { id: "market-potion", label: "Heiltrank kaufen · 12 M", description: "Ein kleiner Vorrat für gefährliche Wege.", command: "buy:potion" },
    { id: "market-sword", label: "Stahlschwert kaufen · 36 M", description: "Eine zuverlässige Klinge mit verbessertem Angriffswert.", command: "buy:iron-sword" },
    { id: "market-armor", label: "Lederharnisch kaufen · 30 M", description: "Leichter Schutz, der deine Rüstungsklasse erhöht.", command: "buy:leather-armor" },
    { id: "market-bread", label: "Proviant kaufen · 3 M", description: "Zwei Stück Reisebrot für unterwegs.", command: "buy:bread" },
    { id: "market-guild", label: "Zum Gildenviertel", description: "Das Gildenhaus liegt nur wenige Straßen entfernt.", command: "travel:aurelion-gildenviertel", variant: "primary" },
    { id: "market-inn", label: "Zur Schenke", description: "Im Kupfernen Fuchs sammeln sich Reisende.", command: "travel:aurelion-schenke" },
    { id: "market-gate", label: "Zum Osttor", description: "Am Tor beginnt die Straße aus der Stadt.", command: "travel:aurelion-stadttor" },
    { id: "market-workshop", label: "Zu den Werkhöfen", command: "travel:aurelion-werkstatt" },
    { id: "market-admin", label: "Zum Rathaus", command: "travel:aurelion-rathaus" },
    { id: "market-academy", label: "Zur Akademie", command: "travel:aurelion-akademie" },
  ],
  "aurelion-gildenviertel": [
    { id: "guild-board", label: "Auftragsbrett ansehen", description: "Prüfe, welche Arbeit die Gilde anbietet.", command: "quest-board", variant: "primary" },
    { id: "guild-mara", label: "Mit Mara sprechen", description: "Die Gildenmeisterin scheint dich zu erwarten.", command: "talk:mara" },
    { id: "guild-market", label: "Zurück zum Großmarkt", command: "travel:aurelion-grossmarkt" },
    { id: "guild-academy", label: "Zur Akademie", command: "travel:aurelion-akademie" },
    { id: "guild-admin", label: "Zum Rathaus", command: "travel:aurelion-rathaus" },
  ],
  "aurelion-schenke": [
    { id: "inn-liva", label: "Mit Liva sprechen", description: "Die Reisende scheint etwas auf dem Herzen zu haben.", command: "talk:liva", variant: "primary" },
    { id: "inn-rumor", label: "Den Gesprächen lauschen", description: "Versuche, interessante Gerüchte aufzuschnappen.", command: "rumor" },
    { id: "inn-market", label: "Zum Großmarkt", command: "travel:aurelion-grossmarkt" },
  ],
  "aurelion-stadttor": [
    { id: "gate-seren", label: "Mit der Wache sprechen", command: "talk:seren" },
    { id: "gate-forest", label: "Den Waldpfad betreten", description: "Der Ostweg führt in den Wald.", command: "travel:waldpfad", variant: "primary" },
    { id: "gate-market", label: "Zurück zum Großmarkt", command: "travel:aurelion-grossmarkt" },
  ],
  "aurelion-akademie": [
    { id: "academy-elian", label: "Mit Magister Elian sprechen", command: "talk:elian" },
    { id: "academy-temple", label: "Zum Tempelbezirk", command: "travel:aurelion-tempel" },
    { id: "academy-guild", label: "Zum Gildenviertel", command: "travel:aurelion-gildenviertel" },
  ],
  "aurelion-werkstatt": [
    { id: "workshop-bruna", label: "Mit Bruna sprechen", command: "talk:bruna" },
    { id: "workshop-market", label: "Zum Großmarkt", command: "travel:aurelion-grossmarkt" },
  ],
  "aurelion-rathaus": [
    { id: "hall-celene", label: "Mit Celene sprechen", command: "talk:celene" },
    { id: "hall-watch", label: "Der Stadtwache beitreten", command: "join-faction:watch" },
    { id: "hall-guild", label: "Zum Gildenviertel", command: "travel:aurelion-gildenviertel" },
    { id: "hall-temple", label: "Zum Tempelbezirk", command: "travel:aurelion-tempel" },
  ],
  "aurelion-tempel": [
    { id: "temple-ava", label: "Mit Schwester Ava sprechen", command: "talk:ava" },
    { id: "temple-join", label: "Dem Orden beitreten", command: "join-faction:temple" },
    { id: "temple-academy", label: "Zur Akademie", command: "travel:aurelion-akademie" },
    { id: "temple-hall", label: "Zum Rathaus", command: "travel:aurelion-rathaus" },
  ],
  waldpfad: [
    { id: "forest-tracks", label: "Spuren untersuchen", description: "Untersuche die Abdrücke im feuchten Boden.", command: "tracks", variant: "primary" },
    { id: "forest-ruins", label: "Die überwucherten Ruinen suchen", description: "Ein kaum sichtbarer Seitenpfad führt tiefer in den Wald.", command: "explore:ruins" },
    { id: "forest-gather-herbs", label: "Heilkräuter sammeln", command: "gather:herbs" },
    { id: "forest-gather-wood", label: "Brauchbares Holz sammeln", command: "gather:wood" },
    { id: "forest-camp", label: "Zum Steinbruch schleichen", description: "Ein schmaler Pfad führt zu einem Lager.", command: "travel:banditenlager" },
    { id: "forest-return", label: "Zurück zum Osttor", command: "travel:aurelion-stadttor" },
  ],
  banditenlager: [
    { id: "camp-sneak", label: "Ungesehen zur Kiste schleichen", description: "Nutze Geschick und Geduld, um den Wachposten zu umgehen.", command: "stealth", variant: "primary" },
    { id: "camp-fight", label: "Den Wachposten stellen", description: "Fordere den Banditen heraus und kämpfe um die Lieferung.", command: "start-combat", variant: "danger" },
    { id: "camp-leather", label: "Zurückgelassenes Leder bergen", command: "gather:leather" },
    { id: "camp-leave", label: "Dich vorsichtig zurückziehen", command: "travel:waldpfad" },
  ],
  ruinenpforte: [
    { id: "ruins-inspect", label: "Die drei Runen untersuchen", description: "Die Symbole scheinen in einer bestimmten Reihenfolge zu leuchten.", command: "ruins:inspect", variant: "primary" },
    { id: "ruins-disarm", label: "Den Fallenmechanismus entschärfen", command: "ruins:disarm" },
    { id: "ruins-back", label: "Zum Waldpfad zurückkehren", command: "travel:waldpfad" },
  ],
  ruinenhalle: [
    { id: "ruins-loot", label: "Die Halle durchsuchen", description: "Untersuche die Nischen zwischen den Säulen.", command: "ruins:loot", variant: "primary" },
    { id: "ruins-up", label: "Zur Pforte zurückkehren", command: "travel:ruinenpforte" },
  ],
  kryptakammer: [
    { id: "ruins-guardian", label: "Den steinernen Wächter erwecken", description: "Der Wächter scheint den Zugang zu einem alten Relikt zu schützen.", command: "start-combat", variant: "danger" },
    { id: "ruins-back", label: "Zur Halle zurückkehren", command: "travel:ruinenhalle" },
  ],
};
