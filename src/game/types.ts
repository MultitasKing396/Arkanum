export type Race = "Mensch" | "Elf" | "Zwerg" | "Ork";
export type ClassOrigin = "Krieger" | "Schurke" | "Magier" | "Waldläufer" | "Kleriker" | "Barde";
export type AttributeKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
export type LocationId = "aurelion-grossmarkt" | "aurelion-gildenviertel" | "aurelion-schenke" | "aurelion-stadttor" | "waldpfad" | "banditenlager";
export type QuestStatus = "not-started" | "active" | "complete";

export interface Attributes {
  strength: number; dexterity: number; constitution: number;
  intelligence: number; wisdom: number; charisma: number;
}
export interface InventoryItem {
  id: string; name: string; description: string;
  type: "weapon" | "armor" | "consumable" | "quest" | "misc";
  quantity: number; weight: number; value?: number; heal?: number;
  attackBonus?: number; defenseBonus?: number; equipped?: boolean;
}
export interface PlayerCharacter {
  name: string; race: Race; classOrigin: ClassOrigin; level: number; xp: number;
  attributes: Attributes; hp: number; maxHp: number; mana: number; maxMana: number;
  coins: number; inventory: InventoryItem[];
}
export interface CombatState {
  enemyId: string; enemyName: string; description: string;
  hp: number; maxHp: number; armorClass: number; attackBonus: number;
  damageMin: number; damageMax: number; round: number;
}
export interface GameLogEntry {
  id: string; day: number; hour: number; minute: number; text: string;
  kind: "story" | "check" | "combat" | "quest" | "system";
}
export interface GameState {
  version: 1; player: PlayerCharacter; locationId: LocationId;
  day: number; hour: number; minute: number; flags: string[];
  questStatus: QuestStatus; combat: CombatState | null; logs: GameLogEntry[];
}
export interface GameAction {
  id: string; label: string; description?: string; command: string;
  variant?: "primary" | "secondary" | "danger"; disabled?: boolean;
}
