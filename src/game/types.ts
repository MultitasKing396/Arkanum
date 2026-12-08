export type Race = "Mensch" | "Elf" | "Zwerg" | "Ork";
export type ClassOrigin = "Krieger" | "Schurke" | "Magier" | "Waldläufer" | "Kleriker" | "Barde";
export type AttributeKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
export type LocationId =
  | "aurelion-grossmarkt" | "aurelion-gildenviertel" | "aurelion-schenke" | "aurelion-stadttor"
  | "aurelion-akademie" | "aurelion-werkstatt" | "aurelion-rathaus" | "aurelion-tempel"
  | "waldpfad" | "banditenlager" | "ruinenpforte" | "ruinenhalle" | "kryptakammer";
export type QuestStatus = "not-started" | "active" | "complete";
export type Difficulty = "easy" | "normal" | "hard" | "legendary";

export interface Attributes {
  strength: number; dexterity: number; constitution: number;
  intelligence: number; wisdom: number; charisma: number;
}
export interface InventoryItem {
  id: string; name: string; description: string;
  type: "weapon" | "armor" | "consumable" | "quest" | "misc";
  quantity: number; weight: number; value?: number; heal?: number;
  attackBonus?: number; defenseBonus?: number; equipped?: boolean;
  durability?: number; maxDurability?: number; rarity?: "common" | "uncommon" | "rare" | "epic" | "legendary"; enchanted?: boolean;
}
export interface CompanionState {
  id: string; name: string; role: string; level: number;
  hp: number; maxHp: number; attackBonus: number; armorClass: number;
  trust: number; bond: number; loyalty: number; active: boolean; experience?: number;
  goal: string; memories: string[]; equipment: string[];
  equippedItems?: InventoryItem[];
  abilities?: string[];
  condition?: "ready" | "wounded" | "downed";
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
  effects?: { id: string; name: string; turns: number; damagePerTurn: number }[];
}
export interface GameLogEntry {
  id: string; day: number; hour: number; minute: number; text: string;
  kind: "story" | "check" | "combat" | "quest" | "system";
}
export interface GameState {
  version: 1; player: PlayerCharacter; locationId: LocationId;
  day: number; hour: number; minute: number; flags: string[];
  questStatus: QuestStatus; combat: CombatState | null; logs: GameLogEntry[];
  /** Absent in older saves; storage migration defaults it to normal. */
  difficulty?: Difficulty;
  companions?: CompanionState[]; activeCompanionId?: string | null; activeCompanionIds?: string[];
  skills?: Record<string, number>; talents?: string[];
  factionReputation?: Record<string, number>; joinedFactions?: string[];
  professions?: Record<string, number>; discoveredLocations?: LocationId[];
  sideQuests?: Record<string, QuestStatus>;
  /** NPC-gebundene Handelssitzung. */
  tradeSessionNpcId?: string | null;
  npcRelations?: Record<string, number>;
  npcMemories?: Record<string, string[]>;
}
export interface GameAction {
  id: string; label: string; description?: string; command: string;
  variant?: "primary" | "secondary" | "danger"; disabled?: boolean;
}
