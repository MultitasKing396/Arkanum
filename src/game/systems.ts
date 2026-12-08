export const SKILLS = [
  { id: "blade", name: "Klingenführung", description: "Sicherer Umgang mit Schwertern und Nahkampfwaffen." },
  { id: "sneaking", name: "Schleichen", description: "Leise Bewegung, Verbergen und unauffälliges Vorgehen." },
  { id: "survival", name: "Wildnisleben", description: "Spuren lesen, Nahrung finden und im Gelände bestehen." },
  { id: "lore", name: "Geschichte und Runenkunde", description: "Alte Zeichen, Relikte und verborgene Zusammenhänge verstehen." },
  { id: "medicine", name: "Heilkunde", description: "Verletzungen versorgen und Verbündete stabilisieren." },
  { id: "persuasion", name: "Überreden", description: "Gespräche führen, verhandeln und Vertrauen gewinnen." },
  { id: "arcana", name: "Arkanes Wissen", description: "Magische Muster, Zauber und Artefakte erkennen." },
  { id: "trapfinding", name: "Fallen erkennen", description: "Mechanismen aufspüren und Gefahren entschärfen." },
] as const;

export const TALENTS = [
  { id: "combat-training", name: "Kampftraining", description: "Deine Angriffe erhalten dauerhaft +1 auf den Angriffswurf.", skill: "blade", rank: 2, level: 2, cost: 30 },
  { id: "field-medic", name: "Feldsanitäter", description: "Heiltränke stellen zusätzlich 2 Lebenspunkte wieder her.", skill: "medicine", rank: 2, level: 2, cost: 30 },
  { id: "arcane-focus", name: "Arkaner Fokus", description: "Arkane Zauber sind konzentrierter; dein maximales Mana steigt um 5.", skill: "arcana", rank: 2, level: 2, cost: 30 },
] as const;

export const FACTIONS = [
  { id: "adventurers", name: "Abenteurergilde", locationId: "aurelion-gildenviertel", fee: 0, description: "Aufträge, Kontakte und Schutz für Reisende, Schatzsucher und freie Helden.", benefit: "Zugang zu Gildenaufträgen und Ansehen unter Abenteurern." },
  { id: "merchants", name: "Händlergilde", locationId: "aurelion-grossmarkt", fee: 20, description: "Einflussreiches Netzwerk aus Kaufleuten, Fuhrleuten und Kontoren.", benefit: "Bessere Handelsbedingungen bei wachsendem Ruf." },
  { id: "academy", name: "Akademie der Sieben Künste", locationId: "aurelion-akademie", fee: 10, description: "Magister und Gelehrte erforschen die bekannten Schulen der Magie.", benefit: "Zugang zu arkaner Ausbildung und Runenwissen." },
  { id: "watch", name: "Stadtwache von Aurelion", locationId: "aurelion-rathaus", fee: 0, description: "Die Wache schützt die Ringe der Stadt und ist der Stadtverwaltung verpflichtet.", benefit: "Offizielle Aufträge und Vertrauen der Stadtbevölkerung." },
  { id: "temple", name: "Orden des Lichts", locationId: "aurelion-tempel", fee: 0, description: "Ein lockerer Zusammenschluss von Heilern und Hütern der Tempel.", benefit: "Zugang zu Heilwissen und Unterstützung in Notlagen." },
] as const;

export const RECIPES = [
  {
    id: "healing-potion", name: "Heiltrank", profession: "alchemy", professionName: "Alchemie",
    requiredRank: 0, fee: 3, materials: [{ id: "herbs", quantity: 2 }],
    output: { id: "crafted-potion", name: "Selbstgebrauter Heiltrank", description: "Ein klarer, grün schimmernder Trank. Stellt 10 Lebenspunkte wieder her.", type: "consumable" as const, quantity: 1, weight: 0.5, value: 12, heal: 10 },
  },
  {
    id: "iron-dagger", name: "Eisendolch", profession: "smithing", professionName: "Schmiedekunst",
    requiredRank: 0, fee: 5, materials: [{ id: "iron-ore", quantity: 2 }, { id: "wood", quantity: 1 }],
    output: { id: "crafted-iron-dagger", name: "Eisendolch", description: "Eine handliche, sauber geschmiedete Klinge. Angriff +2.", type: "weapon" as const, quantity: 1, weight: 1, value: 24, attackBonus: 2 },
  },
  {
    id: "leather-armor", name: "Verstärkter Lederharnisch", profession: "leatherwork", professionName: "Lederarbeit",
    requiredRank: 0, fee: 4, materials: [{ id: "leather", quantity: 2 }, { id: "wood", quantity: 1 }],
    output: { id: "crafted-leather-armor", name: "Verstärkter Lederharnisch", description: "Sorgfältig vernähte Lederschichten. Verteidigung +2.", type: "armor" as const, quantity: 1, weight: 3.5, value: 28, defenseBonus: 2 },
  },
  { id: "greater-healing-potion", name: "Starker Heiltrank", profession: "alchemy", professionName: "Alchemie", requiredRank: 2, fee: 8, materials: [{ id: "herbs", quantity: 3 }, { id: "runensplitter", quantity: 1 }], output: { id: "greater-potion", name: "Starker Heiltrank", description: "Ein konzentrierter Trank. Stellt 20 Lebenspunkte wieder her.", type: "consumable" as const, quantity: 1, weight: 0.5, value: 28, heal: 20 } },
  { id: "runic-sword", name: "Runenklinge", profession: "smithing", professionName: "Schmiedekunst", requiredRank: 2, fee: 12, materials: [{ id: "iron-ore", quantity: 3 }, { id: "runensplitter", quantity: 1 }, { id: "wood", quantity: 1 }], output: { id: "runic-sword", name: "Runenklinge", description: "Eine mit alten Zeichen versehene Klinge. Angriff +4.", type: "weapon" as const, quantity: 1, weight: 2.4, value: 90, attackBonus: 4, rarity: "rare" as const } },
] as const;

export const COMPANION_PROFILE = {
  id: "liva", name: "Liva Dorn", role: "Waldläuferin · Kundschafterin", level: 1,
  hp: 16, maxHp: 16, attackBonus: 2, armorClass: 13,
  goal: "Die Wahrheit über das Verschwinden ihres Bruders herausfinden.",
  firstMemory: "Du hast mir in der Schenke zugehört, statt mich einfach abzufertigen.",
} as const;
