import type { GameState, LocationId } from "./types";

const SAVE_KEY = "arkanum-save-v1";
const LOCATIONS: LocationId[] = ["aurelion-grossmarkt", "aurelion-gildenviertel", "aurelion-schenke", "aurelion-stadttor", "aurelion-akademie", "aurelion-werkstatt", "aurelion-rathaus", "aurelion-tempel", "waldpfad", "banditenlager", "ruinenpforte", "ruinenhalle", "kryptakammer"];
const RACES = ["Mensch", "Elf", "Zwerg", "Ork"];
const CLASSES = ["Krieger", "Schurke", "Magier", "Waldläufer", "Kleriker", "Barde"];
const LOG_KINDS = ["story", "check", "combat", "quest", "system"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isGameSave(value: unknown): value is GameState {
  if (!isRecord(value) || value.version !== 1 || !LOCATIONS.includes(value.locationId as LocationId)) return false;
  if (value.difficulty !== undefined && !["easy", "normal", "hard", "legendary"].includes(String(value.difficulty))) return false;
  if (!isFiniteNumber(value.day) || !isFiniteNumber(value.hour) || !isFiniteNumber(value.minute)) return false;
  if (value.day < 1 || value.hour < 0 || value.hour > 23 || value.minute < 0 || value.minute > 59) return false;
  if (!Array.isArray(value.flags) || !value.flags.every((flag) => typeof flag === "string")) return false;
  if (!["not-started", "active", "complete"].includes(String(value.questStatus))) return false;
  if (!Array.isArray(value.logs) || !value.logs.every((entry) => isRecord(entry) &&
    typeof entry.id === "string" && typeof entry.text === "string" &&
    isFiniteNumber(entry.day) && isFiniteNumber(entry.hour) && isFiniteNumber(entry.minute) &&
    LOG_KINDS.includes(String(entry.kind)))) return false;
  if (!isRecord(value.player)) return false;
  const player = value.player;
  if (typeof player.name !== "string" || player.name.trim().length === 0) return false;
  if (!RACES.includes(String(player.race)) || !CLASSES.includes(String(player.classOrigin))) return false;
  for (const key of ["level", "xp", "hp", "maxHp", "mana", "maxMana", "coins"]) if (!isFiniteNumber(player[key])) return false;
  if (!isRecord(player.attributes)) return false;
  for (const key of ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]) {
    if (!isFiniteNumber(player.attributes[key])) return false;
  }
  if (!Array.isArray(player.inventory) || !player.inventory.every((item) => isRecord(item) &&
    typeof item.id === "string" && typeof item.name === "string" && isFiniteNumber(item.quantity) &&
    isFiniteNumber(item.weight) && ["weapon", "armor", "consumable", "quest", "misc"].includes(String(item.type)))) return false;
  if (value.companions !== undefined && (!Array.isArray(value.companions) || !value.companions.every((c) => isRecord(c) && typeof c.id === "string" && typeof c.name === "string" && isFiniteNumber(c.level) && isFiniteNumber(c.hp) && isFiniteNumber(c.maxHp) && isFiniteNumber(c.attackBonus) && isFiniteNumber(c.armorClass) && isFiniteNumber(c.trust) && isFiniteNumber(c.bond) && isFiniteNumber(c.loyalty) && typeof c.active === "boolean" && typeof c.goal === "string" && Array.isArray(c.memories) && c.memories.every((m) => typeof m === "string") && Array.isArray(c.equipment) && c.equipment.every((e) => typeof e === "string") && (c.equippedItems === undefined || (Array.isArray(c.equippedItems) && c.equippedItems.every((item) => isRecord(item) && typeof item.id === "string" && ["weapon", "armor"].includes(String(item.type)) && isFiniteNumber(item.quantity) && isFiniteNumber(item.weight)))) && (c.abilities === undefined || (Array.isArray(c.abilities) && c.abilities.every((a) => ["precision-shot", "shield-bash"].includes(String(a))))) && (c.condition === undefined || ["ready", "wounded", "downed"].includes(String(c.condition)))))) return false;
  if (value.combat !== null && (!isRecord(value.combat) ||
    typeof value.combat.enemyId !== "string" || typeof value.combat.enemyName !== "string" ||
    !isFiniteNumber(value.combat.hp) || !isFiniteNumber(value.combat.maxHp) ||
    !isFiniteNumber(value.combat.armorClass) || !isFiniteNumber(value.combat.attackBonus) ||
    !isFiniteNumber(value.combat.damageMin) || !isFiniteNumber(value.combat.damageMax) ||
    !isFiniteNumber(value.combat.round))) return false;
  return true;
}

/** Validiert fremde JSON-Dateien, bevor sie als Spielstand übernommen werden. */
export function parseGameSave(raw: string): GameState {
  const parsed: unknown = JSON.parse(raw);
  if (!isGameSave(parsed)) throw new Error("Die Datei enthält keinen gültigen Arkanum-Spielstand.");
  const game = parsed as GameState;
  const discoveredLocations: LocationId[] = game.discoveredLocations ?? [
    "aurelion-grossmarkt", "aurelion-gildenviertel", "aurelion-schenke", "aurelion-stadttor",
    "aurelion-akademie", "aurelion-werkstatt", "aurelion-rathaus", "aurelion-tempel",
    "waldpfad", "banditenlager",
    ...(game.flags.includes("ruins-discovered") ? ["ruinenpforte", "ruinenhalle", "kryptakammer"] as LocationId[] : []),
  ];
  return {
    ...game,
    difficulty: game.difficulty ?? "normal",
    companions: Array.isArray(game.companions) ? game.companions.map((c) => ({ ...c, equippedItems: Array.isArray(c.equippedItems) ? c.equippedItems : [], abilities: Array.isArray(c.abilities) ? c.abilities : c.id === "liva" ? ["precision-shot"] : c.id === "kael" ? ["shield-bash"] : [], condition: c.condition ?? (c.hp <= 0 ? "downed" : c.hp < c.maxHp ? "wounded" : "ready") })) : [],
    activeCompanionId: game.activeCompanionId ?? null,
    activeCompanionIds: Array.isArray(game.activeCompanionIds) ? game.activeCompanionIds.filter((id) => typeof id === "string").slice(0, 2) : game.activeCompanionId ? [game.activeCompanionId] : [],
    skills: game.skills && typeof game.skills === "object" ? game.skills : {},
    talents: Array.isArray(game.talents) ? game.talents : [],
    factionReputation: game.factionReputation && typeof game.factionReputation === "object" ? game.factionReputation : {},
    joinedFactions: Array.isArray(game.joinedFactions) ? game.joinedFactions : [],
    professions: game.professions && typeof game.professions === "object" ? game.professions : { smithing: 0, alchemy: 0, leatherwork: 0 },
    discoveredLocations,
    sideQuests: game.sideQuests && typeof game.sideQuests === "object" ? game.sideQuests : {},
    npcRelations: game.npcRelations && typeof game.npcRelations === "object" ? game.npcRelations : {},
    npcMemories: game.npcMemories && typeof game.npcMemories === "object" ? game.npcMemories : {},
    player: { ...game.player, inventory: game.player.inventory.map((item) => (item.type === "weapon" || item.type === "armor") ? { ...item, durability: item.durability ?? 100, maxDurability: item.maxDurability ?? 100 } : item) },
  };
}

export function loadGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return parseGameSave(raw);
  } catch {
    return null;
  }
}
export function saveGame(state: GameState): void {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be disabled or full. */ }
}
export function deleteSave(): void {
  try { window.localStorage.removeItem(SAVE_KEY); } catch { /* Ignore unavailable storage. */ }
}


const DEVELOPER_SAVE_KEY = "arkanum-developer-save-v1";

export function loadDeveloperGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(DEVELOPER_SAVE_KEY);
    if (!raw) return null;
    return parseGameSave(raw);
  } catch {
    return null;
  }
}
export function saveDeveloperGame(state: GameState): void {
  try { window.localStorage.setItem(DEVELOPER_SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be disabled or full. */ }
}
export function deleteDeveloperSave(): void {
  try { window.localStorage.removeItem(DEVELOPER_SAVE_KEY); } catch { /* Ignore unavailable storage. */ }
}


/** Three separate manual save slots. The automatic save and developer save remain independent. */
const MANUAL_SLOTS_KEY = "arkanum-manual-slots-v1";
export interface SaveSlotSummary {
  slot: number;
  playerName: string;
  level: number;
  locationId: LocationId;
  day: number;
  savedAt: number;
}
const SLOT_NUMBERS = [1, 2, 3] as const;

function readManualSlotData(): Record<string, unknown> {
  const raw = window.localStorage.getItem(MANUAL_SLOTS_KEY);
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  return isRecord(parsed) ? parsed : {};
}

export function listSaveSlots(): (SaveSlotSummary | null)[] {
  try {
    const data = readManualSlotData();
    return SLOT_NUMBERS.map((slot) => {
      const entry = data[String(slot)];
      if (!isRecord(entry) || !isFiniteNumber(entry.savedAt) || !isGameSave(entry.game)) return null;
      const game = parseGameSave(JSON.stringify(entry.game));
      return {
        slot,
        playerName: game.player.name,
        level: game.player.level,
        locationId: game.locationId,
        day: game.day,
        savedAt: entry.savedAt,
      };
    });
  } catch {
    return SLOT_NUMBERS.map(() => null);
  }
}

export function saveGameToSlot(slot: number, game: GameState): void {
  if (!SLOT_NUMBERS.includes(slot as 1 | 2 | 3)) throw new Error("Ungültiger Speicherplatz.");
  const data = readManualSlotData();
  data[String(slot)] = { savedAt: Date.now(), game };
  window.localStorage.setItem(MANUAL_SLOTS_KEY, JSON.stringify(data));
}

export function loadGameFromSlot(slot: number): GameState | null {
  if (!SLOT_NUMBERS.includes(slot as 1 | 2 | 3)) return null;
  try {
    const entry = readManualSlotData()[String(slot)];
    if (!isRecord(entry) || !isGameSave(entry.game)) return null;
    return parseGameSave(JSON.stringify(entry.game));
  } catch {
    return null;
  }
}

export function deleteGameSlot(slot: number): void {
  if (!SLOT_NUMBERS.includes(slot as 1 | 2 | 3)) return;
  try {
    const data = readManualSlotData();
    delete data[String(slot)];
    window.localStorage.setItem(MANUAL_SLOTS_KEY, JSON.stringify(data));
  } catch {
    // Storage can be disabled or full; leaving the existing slot untouched is safer.
  }
}
