import type { Attributes, ClassOrigin, Race, PlayerCharacter, InventoryItem } from "./types";

export const ATTRIBUTE_LABELS: Record<keyof Attributes, string> = {
  strength: "Stärke", dexterity: "Geschick", constitution: "Konstitution",
  intelligence: "Intelligenz", wisdom: "Weisheit", charisma: "Charisma",
};
export const ATTRIBUTE_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUDGET = 27;
export const BASE_ATTRIBUTES: Attributes = { strength: 8, dexterity: 8, constitution: 8, intelligence: 8, wisdom: 8, charisma: 8 };

export const RACE_DESCRIPTIONS: Record<Race, string> = {
  Mensch: "Anpassungsfähig und vielseitig. Menschen finden in fast jedem Umfeld ihren Platz.",
  Elf: "Aufmerksam und magiebegabt. Elfen bewegen sich leichtfüßig, sind aber weniger robust.",
  Zwerg: "Zäh und traditionsbewusst. Zwerge besitzen eine außergewöhnliche Widerstandskraft.",
  Ork: "Kraftvoll und willensstark. Orks begegnen Herausforderungen mit Entschlossenheit.",
};
export const CLASS_DESCRIPTIONS: Record<ClassOrigin, string> = {
  Krieger: "Standhaft im Nahkampf, geübt mit Waffen und Rüstung.",
  Schurke: "Beweglich, aufmerksam und geschickt im Umgang mit Schlössern und Schatten.",
  Magier: "Kennt die Grundlagen arkaner Magie und verfügt über einen größeren Manavorrat.",
  Waldläufer: "Ein kundiger Fährtenleser, der sich in der Wildnis sicher bewegt.",
  Kleriker: "Ein Beschützer, der Glauben, Heilkunst und Kampf verbindet.",
  Barde: "Wortgewandt, vielseitig und mit einem Gespür für Menschen.",
};

const RACE_MODIFIERS: Record<Race, Partial<Attributes>> = {
  Mensch: { strength: 1, charisma: 1 },
  Elf: { dexterity: 2, intelligence: 1, constitution: -1 },
  Zwerg: { constitution: 2, strength: 1, dexterity: -1 },
  Ork: { strength: 2, constitution: 1, intelligence: -1 },
};
const CLASS_BONUS: Record<ClassOrigin, Partial<Attributes>> = {
  Krieger: { strength: 1, constitution: 1 },
  Schurke: { dexterity: 2 },
  Magier: { intelligence: 2, wisdom: 1 },
  Waldläufer: { dexterity: 1, wisdom: 1 },
  Kleriker: { wisdom: 2, constitution: 1 },
  Barde: { charisma: 2, dexterity: 1 },
};

export function attributeModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}
export function pointBuyCost(attributes: Attributes): number {
  return Object.values(attributes).reduce((sum, score) => sum + (ATTRIBUTE_COST[score] ?? 100), 0);
}
export function adjustAttribute(attributes: Attributes, key: keyof Attributes, delta: -1 | 1): Attributes {
  const next = { ...attributes, [key]: attributes[key] + delta };
  if (next[key] < 8 || next[key] > 15 || pointBuyCost(next) > POINT_BUDGET) return attributes;
  return next;
}
export function createCharacter(name: string, race: Race, classOrigin: ClassOrigin, base: Attributes): PlayerCharacter {
  if (pointBuyCost(base) > POINT_BUDGET) throw new Error("Das Attributsbudget wurde überschritten.");
  const attributes = { ...base };
  for (const [key, value] of Object.entries(RACE_MODIFIERS[race])) attributes[key as keyof Attributes] += value ?? 0;
  for (const [key, value] of Object.entries(CLASS_BONUS[classOrigin])) attributes[key as keyof Attributes] += value ?? 0;
  const con = attributeModifier(attributes.constitution);
  const int = attributeModifier(attributes.intelligence);
  const wis = attributeModifier(attributes.wisdom);
  const classHp: Record<ClassOrigin, number> = { Krieger: 18, Schurke: 15, Magier: 12, Waldläufer: 16, Kleriker: 16, Barde: 14 };
  const maxHp = Math.max(8, classHp[classOrigin] + con * 2);
  const maxMana = Math.max(4, 10 + int * 3 + wis * 2 + (classOrigin === "Magier" ? 5 : 0));
  const weaponName: Record<ClassOrigin, string> = {
    Krieger: "Langschwert", Schurke: "Dolch", Magier: "Eschenstab",
    Waldläufer: "Jagdbogen", Kleriker: "Streitkolben", Barde: "Rapier",
  };
  const weapon: InventoryItem = {
    id: "starter-weapon", name: weaponName[classOrigin], description: "Deine verlässliche Startwaffe.",
    type: "weapon", quantity: 1, weight: 1.5, value: 18, attackBonus: classOrigin === "Krieger" ? 2 : 1, equipped: true,
  };
  const inventory: InventoryItem[] = [
    weapon,
    { id: "travel-clothes", name: "Reisekleidung", description: "Robuste Kleidung für den Weg.", type: "armor", quantity: 1, weight: 2, value: 10, defenseBonus: 1, equipped: true },
    { id: "bread", name: "Reisebrot", description: "Ein einfaches, sättigendes Brot. Stellt bei Verwendung 2 LP wieder her.", type: "consumable", quantity: 2, weight: 0.3, value: 2, heal: 2 },
    { id: "healing-potion", name: "Heiltrank", description: "Stellt 8 Lebenspunkte wieder her.", type: "consumable", quantity: 1, weight: 0.5, value: 8, heal: 8 },
  ];
  return {
    name: name.trim(), race, classOrigin, level: 1, xp: 0, attributes,
    hp: maxHp, maxHp, mana: maxMana, maxMana, coins: 25, inventory,
  };
}
