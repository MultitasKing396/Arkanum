import type { GameAction, GameLogEntry, GameState, LocationId, CombatState, InventoryItem } from "./types";
import { ACTIONS, LOCATIONS, NPCS } from "./content";
import { attributeModifier } from "./character";
import { COMPANION_PROFILE, FACTIONS, RECIPES, SKILLS, TALENTS } from "./systems";
import { getNpcLocation, getMarketPrice } from "./world-systems";
import { interpretPlayerIntent } from "./intent";

const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const roll = (sides = 20) => Math.floor(Math.random() * sides) + 1;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createNewGame(player: GameState["player"]): GameState {
  const preparedPlayer = { ...player, inventory: player.inventory.map((item) => (item.type === "weapon" || item.type === "armor") ? { ...item, durability: item.durability ?? 100, maxDurability: item.maxDurability ?? 100 } : item) };
  return {
    version: 1, player: preparedPlayer, locationId: "aurelion-grossmarkt", day: 1, hour: 8, minute: 0,
    flags: [], questStatus: "not-started", combat: null, difficulty: "normal",
    companions: [], activeCompanionId: null, activeCompanionIds: [], skills: Object.fromEntries(SKILLS.map((skill) => [skill.id, 0])), talents: [], npcRelations: {}, npcMemories: {},
    factionReputation: Object.fromEntries(FACTIONS.map((faction) => [faction.id, 0])), joinedFactions: [],
    professions: { smithing: 0, alchemy: 0, leatherwork: 0 }, discoveredLocations: ["aurelion-grossmarkt", "aurelion-gildenviertel", "aurelion-schenke", "aurelion-stadttor", "aurelion-akademie", "aurelion-werkstatt", "aurelion-rathaus", "aurelion-tempel"], sideQuests: {},
    logs: [{ id: makeId(), day: 1, hour: 8, minute: 0, text: "Dein Weg beginnt in Aurelion. Die Stadt ist voller Möglichkeiten, doch du bist noch niemandem etwas schuldig.", kind: "story" }],
  };
}

function getActiveCompanionIds(state: GameState): string[] {
  return [...new Set([...(state.activeCompanionIds ?? []), ...(state.activeCompanionId ? [state.activeCompanionId] : [])])].slice(0, 2);
}

function addLog(state: GameState, text: string, kind: GameLogEntry["kind"] = "story"): GameState {
  const entry: GameLogEntry = { id: makeId(), day: state.day, hour: state.hour, minute: state.minute, text, kind };
  return { ...state, logs: [...state.logs, entry].slice(-100) };
}
function advanceTime(state: GameState, minutes: number): GameState {
  const total = state.hour * 60 + state.minute + minutes;
  const dayOffset = Math.floor(total / 1440);
  const withinDay = total % 1440;
  return { ...state, day: state.day + dayOffset, hour: Math.floor(withinDay / 60), minute: withinDay % 60 };
}
function withLogAndTime(state: GameState, text: string, kind: GameLogEntry["kind"], minutes = 5): GameState {
  return addLog(advanceTime(state, minutes), text, kind);
}
function grantExperience(input: GameState, amount: number): GameState {
  let player = { ...input.player, xp: input.player.xp + amount };
  const companions = (input.companions ?? []).map((companion) => {
    let experience = (companion.experience ?? 0) + Math.floor(amount * (companion.active ? 1 : 0.5));
    let level = companion.level;
    while (experience >= level * 100) { experience -= level * 100; level += 1; }
    const gained = level - companion.level;
    return { ...companion, experience, level, maxHp: companion.maxHp + gained * 3, hp: Math.min(companion.maxHp + gained * 3, companion.hp + gained * 3), attackBonus: companion.attackBonus + (gained > 0 ? 1 : 0) };
  });
  let next = addLog({ ...input, player, companions }, `Du erhältst ${amount} Erfahrungspunkte. Deine Begleiter sammeln ebenfalls Erfahrung.`, "system");
  while (player.xp >= player.level * 100) {
    player = { ...player, level: player.level + 1, maxHp: player.maxHp + 4, hp: player.maxHp + 4, maxMana: player.maxMana + 2, mana: player.maxMana + 2 };
    next = addLog({ ...next, player }, `Stufenaufstieg! Du erreichst Stufe ${player.level}. Deine maximalen Lebenspunkte steigen um 4 und dein maximales Mana um 2.`, "system");
  }
  return { ...next, player };
}

function enemyTurn(state: GameState, defended = false): GameState {
  const initialCombat = state.combat;
  if (!initialCombat) return state;
  let nextState = state;
  const effects = initialCombat.effects ?? [];
  if (effects.length) {
    const damage = effects.reduce((sum, effect) => sum + effect.damagePerTurn, 0);
    const hp = Math.max(0, initialCombat.hp - damage);
    const remaining = effects.map((effect) => ({ ...effect, turns: effect.turns - 1 })).filter((effect) => effect.turns > 0);
    nextState = addLog({ ...state, combat: { ...initialCombat, hp, effects: remaining } }, `${effects.map((effect) => effect.name).join(" und ")} verursacht ${damage} Schaden.`, "combat");
    if (hp <= 0) return initialCombat.enemyId === "crypt-guardian" ? guardianVictory(nextState) : victory(nextState);
  }
  const combat = nextState.combat!;
  const armorItem = nextState.player.inventory.find((item) => item.equipped && item.type === "armor");
  const armorBonus = (armorItem?.defenseBonus ?? 0) * ((armorItem?.durability ?? 100) < 20 ? 0.5 : 1);
  const armor = 10 + attributeModifier(nextState.player.attributes.dexterity) + armorBonus;
  const difficulty = nextState.difficulty ?? "normal";
  const tuning = {
    easy: { attack: -2, damage: -2 },
    normal: { attack: 0, damage: 0 },
    hard: { attack: 1, damage: 1 },
    legendary: { attack: 3, damage: 2 },
  }[difficulty];
  const die = roll();
  if (die === 20 || (die !== 1 && die + combat.attackBonus + tuning.attack >= armor)) {
    const baseDamage = roll(combat.damageMax - combat.damageMin + 1) + combat.damageMin - 1;
    const damage = Math.max(1, baseDamage + tuning.damage - (defended ? 2 : 0));
    const hp = Math.max(0, nextState.player.hp - damage);
    const inventory = armorItem ? nextState.player.inventory.map((item) => item.id === armorItem.id ? { ...item, durability: Math.max(0, (item.durability ?? 100) - 1) } : item) : nextState.player.inventory;
    let next = addLog({ ...nextState, player: { ...nextState.player, hp, inventory } }, `${combat.enemyName} trifft${defended ? " trotz deiner Deckung" : ""} dich und verursacht ${damage} Schaden.`, "combat");
    if (hp <= 0) {
      next = { ...next, player: { ...next.player, hp: 1 }, combat: null, locationId: "aurelion-stadttor" };
      next = addLog(next, "Deine Kräfte schwinden. Eine Patrouille findet dich später bewusstlos am Weg. Du kommst mit dem Schrecken davon und erwachst am Osttor mit 1 LP.", "system");
    }
    return next;
  }
  return addLog(nextState, `${combat.enemyName} verfehlt dich knapp.`, "combat");
}

function victory(state: GameState): GameState {
  const foundGoods: InventoryItem = { id: "missing-goods", name: "Versiegelte Lieferkiste", description: "Die Kiste trägt das Zeichen der Aurelioner Händlergilde.", type: "quest", quantity: 1, weight: 4 };
  const inventory = [...state.player.inventory];
  if (!inventory.some((item) => item.id === foundGoods.id)) inventory.push(foundGoods);
  let next: GameState = {
    ...state,
    player: { ...state.player, coins: state.player.coins + 12, inventory },
    combat: null,
    flags: [...new Set([...state.flags, "bandit-defeated", "goods-found"])],
    locationId: "banditenlager",
  };
  next = addLog(next, "Der Wegelagerer gibt auf und flieht zwischen die Felsen. In einer Kiste findest du die vermisste Lieferung. Du erhältst 12 Münzen.", "combat");
  return grantExperience(next, 60);
}

function guardianVictory(state: GameState): GameState {
  const hasLiva = getActiveCompanionIds(state).includes("liva");
  const livaMemory = "In der Krypta habt ihr ein Bruchstück des Anhängers ihres Bruders gefunden. Es beweist, dass er die Ruinen lebend erreicht hat.";
  let next = addStackItem({ ...state, combat: null, flags: [...new Set([...state.flags, "crypt-guardian-defeated", ...(hasLiva ? ["liva-brother-clue"] : [])])],
    sideQuests: hasLiva ? { ...(state.sideQuests ?? {}), "liva-brother": "active" } : state.sideQuests,
    companions: hasLiva ? (state.companions ?? []).map((companion) => companion.id === "liva" ? {
      ...companion, trust: Math.min(100, companion.trust + 12), bond: Math.min(100, companion.bond + 8),
      loyalty: Math.min(100, companion.loyalty + 8), memories: [...companion.memories, livaMemory].slice(-12),
    } : companion) : state.companions,
  }, { id: "heart-of-the-ruins", name: "Herz der Ruinen", description: "Ein uraltes Artefakt, dessen Runen im Rhythmus deines Pulses leuchten.", type: "quest", quantity: 1, weight: 0.4, value: 120 });
  next = addStackItem(next, { id: "brother-pendant-fragment", name: "Bruchstück eines Anhängers", description: "Ein Teil eines persönlichen Anhängers. Liva erkennt das Zeichen ihres verschwundenen Bruders.", type: "quest", quantity: 1, weight: 0.1, value: 0 });
  next = addLog(next, hasLiva
    ? "Der Wächter zerfällt zu Staub. Zwischen den Steinen findest du das Herz der Ruinen und ein Bruchstück eines Anhängers. Liva erkennt das Zeichen sofort: Ihr Bruder hat die Krypta lebend erreicht. Die Spur endet hier – aber ihre Hoffnung ist zurück."
    : "Der Wächter zerfällt zu Staub. In seiner Brustkammer findest du das Herz der Ruinen und ein Bruchstück eines alten Anhängers.", "quest");
  return grantExperience(next, 90);
}

function playerAttack(state: GameState): GameState {
  if (!state.combat) return state;
  const { player, combat } = state;
  const attribute = player.classOrigin === "Magier" ? "intelligence" :
    player.classOrigin === "Schurke" || player.classOrigin === "Waldläufer" ? "dexterity" : "strength";
  const weapon = player.inventory.find((item) => item.equipped && item.type === "weapon");
  const weaponBonus = (weapon?.attackBonus ?? 0) * ((weapon?.durability ?? 100) < 20 ? 0.5 : 1);
  const modifier = attributeModifier(player.attributes[attribute]) + 2 + weaponBonus + (state.skills?.blade ?? 0) + (state.talents?.includes("combat-training") ? 1 : 0);
  const die = roll();
  const total = die + modifier;
  if (die === 1 || (die !== 20 && total < combat.armorClass)) {
    const worn = weapon ? { ...state, player: { ...player, inventory: player.inventory.map((item) => item.id === weapon.id ? { ...item, durability: Math.max(0, (item.durability ?? 100) - 1) } : item) } } : state;
    const next = addLog({ ...worn, combat: { ...combat, round: combat.round + 1 } }, `Dein Angriff verfehlt (Wurf ${die} + ${modifier} = ${total} gegen RK ${combat.armorClass}).`, "combat");
    return enemyTurn(next);
  }
  const weaponDamage = 4 + Math.max(0, attributeModifier(player.attributes[attribute]));
  const damage = roll(weaponDamage) + (die === 20 ? roll(weaponDamage) : 0);
  const hp = Math.max(0, combat.hp - damage);
  const worn = weapon ? { ...state, player: { ...player, inventory: player.inventory.map((item) => item.id === weapon.id ? { ...item, durability: Math.max(0, (item.durability ?? 100) - 1) } : item) } } : state;
  let next = addLog({ ...worn, combat: { ...combat, hp } }, `${die === 20 ? "Kritischer Treffer! " : "Treffer! "}Du verursachst ${damage} Schaden.`, "combat");
  if (hp <= 0) return combat.enemyId === "crypt-guardian" ? guardianVictory(next) : victory(next);
  next = { ...next, combat: { ...next.combat!, round: combat.round + 1 } };
  return enemyTurn(next);
}

function equipItem(state: GameState, itemId: string): GameState {
  if (state.combat) return addLog(state, "Während eines Kampfes kannst du deine Ausrüstung nicht wechseln.", "system");
  const item = state.player.inventory.find((entry) => entry.id === itemId && entry.quantity > 0);
  if (!item || (item.type !== "weapon" && item.type !== "armor")) return addLog(state, "Diesen Gegenstand kannst du nicht ausrüsten.", "system");
  const wasEquipped = !!item.equipped;
  const inventory = state.player.inventory.map((entry) => {
    if (entry.id === itemId) return { ...entry, equipped: !wasEquipped };
    if (entry.type === item.type) return { ...entry, equipped: false };
    return entry;
  });
  return addLog({ ...state, player: { ...state.player, inventory } }, wasEquipped ? `${item.name} abgelegt.` : `${item.name} ausgerüstet.`, "system");
}

function sellItem(state: GameState, itemId: string): GameState {
  if (state.combat) return addLog(state, "Während eines Kampfes kannst du nichts verkaufen.", "system");
  const item = state.player.inventory.find((entry) => entry.id === itemId && entry.quantity > 0);
  if (!item || item.type === "quest" || item.equipped) return addLog(state, "Diesen Gegenstand kannst du hier nicht verkaufen. Questgegenstände und ausgerüstete Dinge bleiben bei dir.", "system");
  if (state.tradeSessionNpcId!=="orin" || state.locationId!=="aurelion-grossmarkt" || getNpcLocation("orin",state.hour)!==state.locationId) return addLog({...state,tradeSessionNpcId:null},"Verkaufen kannst du nur während eines geöffneten Handelsgesprächs mit Orin.","system");
  const unitValue = Math.max(1, Math.floor(getMarketPrice(state, item.id, item.value ?? 4) / 2));
  const inventory = item.quantity > 1
    ? state.player.inventory.map((entry) => entry.id === itemId ? { ...entry, quantity: entry.quantity - 1 } : entry)
    : state.player.inventory.filter((entry) => entry.id !== itemId);
  return withLogAndTime({ ...state, player: { ...state.player, inventory, coins: state.player.coins + unitValue } }, `Du verkaufst ${item.name} für ${unitValue} Münzen.`, "system", 2);
}

function consumeItem(state: GameState, itemId: string): GameState {
  const item = state.player.inventory.find((entry) => entry.id === itemId && entry.type === "consumable" && entry.quantity > 0);
  if (!item || !item.heal) return addLog(state, "Diesen Gegenstand kannst du gerade nicht verwenden.", "system");
  if (state.player.hp >= state.player.maxHp) return addLog(state, "Deine Lebenspunkte sind bereits vollständig.", "system");
  const inventory = state.player.inventory.map((entry) => entry.id === itemId ? { ...entry, quantity: entry.quantity - 1 } : entry).filter((entry) => entry.quantity > 0);
  const healAmount = item.heal + (state.talents?.includes("field-medic") ? 2 : 0);
  const hp = clamp(state.player.hp + healAmount, 0, state.player.maxHp);
  return addLog({ ...state, player: { ...state.player, hp, inventory } }, `Du verwendest ${item.name} und stellst ${hp - state.player.hp} LP wieder her.`, "system");
}
function drinkPotionInCombat(state: GameState): GameState {
  const item = state.player.inventory.find((entry) => entry.type === "consumable" && entry.heal && entry.quantity > 0 && entry.heal >= 8);
  if (!item) return addLog(state, "Du hast keinen Heiltrank mehr.", "system");
  let next = consumeItem(state, item.id);
  if (next.combat) next = enemyTurn(next);
  return next;
}

function handleTalk(state: GameState, npcId: string): GameState {
  const npc = NPCS.find((entry) => entry.id === npcId);
  if (!npc || getNpcLocation(npcId, state.hour) !== state.locationId) return addLog(state, "Diese Person ist gerade nicht hier. Ihre Tagesroutine führt sie momentan an einen anderen Ort.", "system");
  const relation = Math.min(100, (state.npcRelations?.[npcId] ?? 0) + 1);
  const memory = `${npc.name} hat dich an Tag ${state.day} in ${state.locationId} getroffen.`;
  const socialState = { ...state, npcRelations: { ...(state.npcRelations ?? {}), [npcId]: relation }, npcMemories: { ...(state.npcMemories ?? {}), [npcId]: [...(state.npcMemories?.[npcId] ?? []), memory].slice(-10) } };
  let greeting = npc.greeting;
  if (npcId === "mara" && state.flags.includes("delivery-kept")) greeting = "Du hast die Lieferung damals verschwinden lassen. Ich vergesse so etwas nicht.";
  if (npcId === "orin" && (state.factionReputation?.merchants ?? 0) >= 5) greeting = "Für einen verlässlichen Freund der Händlergilde habe ich immer einen guten Preis.";
  if (npcId === "liva" && state.flags.includes("liva-brother-clue")) greeting = "Seit wir die Spur meines Bruders gefunden haben, sehe ich wieder Hoffnung.";
  if (npcId === "elian" && state.flags.includes("academy-echo-complete")) greeting = "Die Akademie erinnert sich an deine Hilfe bei der Entschlüsselung des Echos.";
  let next = withLogAndTime(socialState, `${npc.name}: „${greeting}“${relation >= 3 ? " Sie scheint dich inzwischen wiederzuerkennen." : ""}`, "story", 3);
  if (npcId === "mara") {
    if (next.flags.includes("goods-found") && next.questStatus === "active") {
      next = addLog(next, "Mara erkennt das Siegel. „Du hast die Lieferung gefunden. Wie wir damit umgehen, liegt nun bei dir.“ Du kannst die Kiste ehrlich zurückgeben oder sie anderweitig verwerten.", "quest");
    } else if (next.questStatus === "not-started") {
      next = addLog(next, "Mara erzählt von einer Händlerlieferung, die auf dem Ostweg verschwunden ist. Sie bietet dir 40 Münzen für die Rückkehr der versiegelten Kiste. Sie rät dir, zuerst am Osttor nachzufragen.", "quest");
    } else if (next.questStatus === "active") {
      next = addLog(next, "Mara wartet auf Neuigkeiten. Der Ostweg und der alte Steinbruch könnten Hinweise bergen.", "quest");
    }
  }
  if (npcId === "kael") {
    next = { ...next, flags: [...new Set([...next.flags, "kael-met"])] };
    next = addLog(next, "Kael erzählt, dass er früher für eine Karawane gearbeitet hat. „Ich suche keine Befehle. Ich suche Menschen, auf die ich mich verlassen kann.“ Wenn du Platz in deiner Gruppe hast, kannst du ihn fragen, ob er mitkommt.", "story");
  }
  if (npcId === "liva") {
    next = { ...next, flags: [...new Set([...next.flags, "heard-road-rumor", "liva-met"])] };
    next = addLog(next, "Liva senkt die Stimme: „Am alten Steinbruch treiben sich Bewaffnete herum. Ich sah Rauch zwischen den Felsen. Und auf dem Weg lagen zerbrochene Kisten.“", "quest");
  }
  if (npcId === "kael") {
    next = { ...next, flags: [...new Set([...next.flags, "kael-met"])] };
    next = addLog(next, "Kael erzählt, dass er früher für eine Karawane gearbeitet hat. „Ich suche keine Befehle. Ich suche Menschen, auf die ich mich verlassen kann.“ Wenn du Platz in deiner Gruppe hast, kannst du ihn fragen, ob er mitkommt.", "story");
  }
  if (npcId === "seren") next = addLog(next, "Seren berichtet, dass in den letzten Tagen mehrere Karren verspätet ankamen. Frische Spuren führen vom Waldweg in Richtung eines verlassenen Steinbruchs.", "story");
  if (npcId === "elian" && next.player.inventory.some((item) => item.id === "runensplitter" && item.quantity > 0) && !next.flags.includes("academy-echo-offered")) {
    next = { ...next, flags: [...new Set([...next.flags, "academy-echo-offered"])], sideQuests: { ...(next.sideQuests ?? {}), "academy-echo": "active" } };
    next = addLog(next, "Elian betrachtet den Runensplitter aufmerksam. „Das ist kein gewöhnlicher Bruch. In seinem Inneren steckt eine Erinnerung aus der Zeit vor Aurelion. Wenn du möchtest, können wir das Echo gemeinsam entschlüsseln.“ Eine verborgene Aufgabe wurde freigeschaltet.", "quest");
  }
  if (npcId === "orin") {
    next = { ...next, flags: [...new Set([...next.flags, "orin-spoken"])] };
    next = addLog(next, "Orin mustert dich kurz und nickt. „Gut, dass wir uns erst einmal vorgestellt haben. Wenn du etwas brauchst oder überschüssige Ware loswerden willst, sieh dir mein Angebot an.“", "story");
  }
  return next;
}

export function getReachableLocations(state: GameState): LocationId[] {
  if (state.combat) return [];
  return availableActions(state)
    .map((action) => action.command)
    .filter((command) => command.startsWith("travel:"))
    .map((command) => command.slice(7) as LocationId);
}

export function availableActions(state: GameState): GameAction[] {
  if (state.combat) {
    const actions: GameAction[] = [
      { id: "attack", label: "Angreifen", description: "Führe einen Waffenangriff aus.", command: "attack", variant: "primary" },
      { id: "defend", label: "Verteidigen", description: "Verringere den Schaden des nächsten Treffers.", command: "defend" },
      { id: "potion", label: "Heiltrank trinken", description: "Stellt Lebenspunkte wieder her.", command: "potion", disabled: !state.player.inventory.some((item) => item.heal && item.quantity > 0) },
      { id: "bleeding-strike", label: "Verwundender Schlag · 2 Mana", description: "Ein gezielter Treffer verursacht zusätzlich Blutungsschaden über zwei Runden.", command: "combat:bleeding-strike", disabled: state.player.mana < 2 },
      { id: "flee", label: "Fliehen", description: "Versuche, dich aus dem Kampf zu lösen.", command: "flee", variant: "danger" },
    ];
    if (state.player.classOrigin === "Magier") actions.splice(1, 0, { id: "arcane-bolt", label: "Arkane Geschosse · 3 Mana", description: "Wirke einen magischen Angriff aus der Distanz.", command: "spell:arcane-bolt", disabled: state.player.mana < 3 });
    if (state.player.classOrigin === "Kleriker") actions.splice(1, 0, { id: "healing-light", label: "Heilendes Licht · 4 Mana", description: "Stelle Lebenspunkte wieder her.", command: "spell:healing-light", disabled: state.player.mana < 4 || state.player.hp === state.player.maxHp });
    for (const companion of (state.companions ?? []).filter((entry) => entry.active && entry.hp > 0)) if ((companion.abilities ?? []).length) actions.push({ id: `companion-strike-${companion.id}`, label: `${companion.name}: Spezialangriff`, description: "Persönliche Kampffähigkeit einsetzen.", command: `companion:ability:${companion.id}:strike` });
    return actions;
  }
  let actions = [...ACTIONS[state.locationId]];
  if (state.locationId === "aurelion-akademie" && state.sideQuests?.["academy-echo"] === "active") actions.push({ id: "decode-echo", label: "Das Runenecho entschlüsseln", description: "Untersuche den Runensplitter gemeinsam mit Elian.", command: "quest:academy:decode", variant: "primary" });
  if (state.locationId === "aurelion-schenke" && getNpcLocation("kael", state.hour) === state.locationId && state.flags.includes("kael-met") && !(state.companions ?? []).some((companion) => companion.id === "kael")) actions.push({ id: "recruit-kael", label: "Kael als Begleiter gewinnen", description: "Biete dem Söldner einen Platz in deiner Gruppe an.", command: "recruit:kael", variant: "primary" });
  if (state.locationId === "aurelion-gildenviertel" && state.questStatus === "active" && getNpcLocation("mara", state.hour) === state.locationId) {
    if (state.flags.includes("goods-found")) actions.push(
      { id: "delivery-return", label: "Lieferung ehrlich zurückgeben", description: "Erhalte die volle Belohnung und verbessere deinen Ruf.", command: "quest:delivery:return", variant: "primary" },
      { id: "delivery-keep", label: "Lieferung heimlich verkaufen", description: "Erhalte eine kleinere Sofortzahlung, riskierst aber deinen Ruf.", command: "quest:delivery:keep", variant: "danger" },
    );
    else actions.push({ id: "delivery-confess", label: "Auftrag bei Mara abbrechen", description: "Gestehe, dass du die Lieferung nicht finden konntest.", command: "quest:delivery:confess", variant: "secondary" });
  }
  if (state.locationId === "banditenlager" && state.flags.includes("goods-found")) {
    actions = [
      { id: "return", label: "Mit der Lieferung nach Aurelion zurückkehren", description: "Bringe die versiegelte Kiste zu Mara.", command: "travel:aurelion-gildenviertel", variant: "primary" },
      { id: "camp-leave", label: "Zurück zum Waldpfad", command: "travel:waldpfad" },
    ];
  }
  if (state.locationId === "aurelion-schenke" && getNpcLocation("liva", state.hour) === state.locationId && state.flags.includes("liva-met") && !(state.companions ?? []).some((companion) => companion.id === "liva")) {
    actions.push({ id: "recruit-liva", label: "Liva als Begleiterin gewinnen", description: "Frag sie, ob ihr gemeinsam dem Geheimnis im Osten nachgeht.", command: "recruit:liva", variant: "primary" });
  }
  if (state.locationId === "ruinenhalle" && state.flags.includes("ruins-trap-disarmed") && !state.flags.includes("ruins-looted")) {
    actions.push({ id: "ruins-loot-alt", label: "Die Halle durchsuchen", command: "ruins:loot", variant: "primary" });
  }
  if (state.locationId === "waldpfad" && state.flags.includes("ruins-discovered")) {
    actions.push({ id: "ruins-entry", label: "Zur versunkenen Pforte", command: "travel:ruinenpforte" });
  }
  if (state.locationId === "ruinenpforte" && state.flags.includes("ruins-glyph-read") && state.flags.includes("ruins-trap-disarmed")) {
    actions.push({ id: "ruins-hall-entry", label: "Die Halle der Echos betreten", command: "travel:ruinenhalle", variant: "primary" });
  }
  if (state.locationId === "ruinenhalle" && state.flags.includes("ruins-looted")) {
    actions.push({ id: "ruins-down-alt", label: "Zur versiegelten Krypta hinabsteigen", command: "travel:kryptakammer" });
  }
  return actions;
}

function performBaseAction(input: GameState, command: string): GameState {
  if (input.combat) {
    if (command.startsWith("companion:ability:")) {
      const [, , companionId, requestedAbility] = command.split(":"); const companion = (input.companions ?? []).find((entry) => entry.id === companionId && entry.active && entry.hp > 0);
      const ability = requestedAbility === "strike" ? (companion?.abilities ?? []).find((entry) => ["precision-shot", "shield-bash"].includes(entry)) : requestedAbility;
      if (!companion || !ability || !["precision-shot", "shield-bash"].includes(ability) || !(companion.abilities ?? []).includes(ability)) return addLog(input, "Diese Begleiterfähigkeit ist nicht verfügbar.", "system");
      const weaponBonus = (companion.equippedItems ?? []).filter((item) => item.type === "weapon").reduce((sum, item) => sum + (item.attackBonus ?? 0), 0);
      const die = roll(); const modifier = companion.attackBonus + weaponBonus + (ability === "precision-shot" ? 2 : 0);
      if (die === 1 || (die !== 20 && die + modifier < input.combat.armorClass)) return enemyTurn(addLog({ ...input, combat: { ...input.combat, round: input.combat.round + 1 } }, `${companion.name}s Spezialangriff verfehlt.`, "combat"));
      const damage = roll(ability === "shield-bash" ? 8 : 6) + modifier; const hp = Math.max(0, input.combat.hp - damage);
      const next = addLog({ ...input, combat: { ...input.combat, hp, round: input.combat.round + 1 } }, `${companion.name} setzt ${ability === "shield-bash" ? "Schildstoß" : "Präzisionsschuss"} ein und verursacht ${damage} Schaden.`, "combat");
      if (hp <= 0) return input.combat.enemyId === "crypt-guardian" ? guardianVictory(next) : victory(next); return enemyTurn(next);
    }
    if (command === "combat:bleeding-strike") {
      if (input.player.mana < 2) return addLog(input, "Dir fehlt das Mana für diesen gezielten Angriff.", "system");
      const attribute = input.player.classOrigin === "Magier" ? "intelligence" : input.player.classOrigin === "Schurke" || input.player.classOrigin === "Waldläufer" ? "dexterity" : "strength";
      const weapon = input.player.inventory.find((item) => item.equipped && item.type === "weapon");
      const modifier = attributeModifier(input.player.attributes[attribute]) + 2 + (weapon?.attackBonus ?? 0) + (input.skills?.blade ?? 0);
      const die = roll();
      const paid = { ...input, player: { ...input.player, mana: input.player.mana - 2 } };
      if (die === 1 || (die !== 20 && die + modifier < input.combat.armorClass)) return enemyTurn(addLog({ ...paid, combat: { ...input.combat, round: input.combat.round + 1 } }, `Der verwundende Schlag verfehlt (Wurf ${die} + ${modifier}).`, "combat"));
      const damage = roll(6) + Math.max(0, attributeModifier(input.player.attributes[attribute]));
      const effects = [...(input.combat.effects ?? []).filter((effect) => effect.id !== "bleed"), { id: "bleed", name: "Blutung", turns: 2, damagePerTurn: 2 }];
      const hp = Math.max(0, input.combat.hp - damage);
      const next = addLog({ ...paid, combat: { ...input.combat, hp, effects, round: input.combat.round + 1 } }, `Dein verwundender Schlag trifft für ${damage} Schaden. Der Gegner beginnt zu bluten.`, "combat");
      if (hp <= 0) return input.combat.enemyId === "crypt-guardian" ? guardianVictory(next) : victory(next);
      return enemyTurn(next);
    }
    if (command === "attack") return playerAttack(input);
    if (command === "spell:arcane-bolt" && input.player.classOrigin === "Magier") {
      if (input.player.mana < 3) return addLog(input, "Dein Mana reicht für diesen Zauber nicht aus.", "system");
      const mana = input.player.mana - 3;
      const die = roll();
      const modifier = attributeModifier(input.player.attributes.intelligence) + 2 + (input.skills?.arcana ?? 0);
      const total = die + modifier;
      const nextState = { ...input, player: { ...input.player, mana } };
      if (die === 1 || (die !== 20 && total < input.combat.armorClass)) {
        return enemyTurn(addLog(nextState, `Deine arkanen Geschosse verfehlen (Wurf ${die} + ${modifier} = ${total}).`, "combat"));
      }
      const damage = roll(8) + (die === 20 ? roll(8) : 0);
      const hp = Math.max(0, input.combat.hp - damage);
      const next = addLog({ ...nextState, combat: { ...input.combat, hp } }, `${die === 20 ? "Kritischer Zauber! " : "Treffer! "}Deine arkanen Geschosse verursachen ${damage} Schaden.`, "combat");
      if (hp <= 0) return input.combat.enemyId === "crypt-guardian" ? guardianVictory(next) : victory(next);
      return enemyTurn({ ...next, combat: { ...next.combat!, round: input.combat.round + 1 } });
    }
    if (command === "spell:healing-light" && input.player.classOrigin === "Kleriker") {
      if (input.player.mana < 4) return addLog(input, "Dein Mana reicht für diesen Zauber nicht aus.", "system");
      if (input.player.hp === input.player.maxHp) return addLog(input, "Du bist bereits vollständig geheilt.", "system");
      const restored = Math.min(10 + (input.skills?.medicine ?? 0) * 2, input.player.maxHp - input.player.hp);
      const nextState = { ...input, player: { ...input.player, mana: input.player.mana - 4, hp: input.player.hp + restored } };
      return enemyTurn(addLog(nextState, `Heilendes Licht umgibt dich. Du stellst ${restored} LP wieder her.`, "combat"));
    }
    if (command === "potion") return drinkPotionInCombat(input);
    if (command === "defend") {
      const next = addLog(input, "Du gehst in Deckung und hältst den Gegner im Blick.", "combat");
      return enemyTurn({ ...next, combat: { ...input.combat, round: input.combat.round + 1 } }, true);
    }
    if (command === "flee") {
      const die = roll() + attributeModifier(input.player.attributes.dexterity);
      if (die >= 12) return addLog({ ...input, combat: null, locationId: "waldpfad" }, `Du findest eine Lücke und entkommst (Fluchtprobe ${die} gegen SG 12).`, "combat");
      return enemyTurn(addLog(input, `Du findest keinen Fluchtweg (Fluchtprobe ${die} gegen SG 12).`, "combat"));
    }
    return resolveFreeText(input, command);
  }
  if (command.startsWith("travel:")) {
    const destination = command.slice(7) as LocationId;
    if (!(destination in LOCATIONS)) return addLog(input, "Dorthin führt von hier kein bekannter Weg.", "system");
    if (!availableActions(input).some((action) => action.command === `travel:${destination}`)) {
      return addLog(input, "Von hier führt kein direkter Weg dorthin. Reise zunächst zu einem angrenzenden Ort.", "system");
    }
    if (destination === "banditenlager" && input.questStatus !== "active" && !input.flags.includes("heard-road-rumor")) {
      return addLog(input, "Du kennst den Weg zum Steinbruch noch nicht. Sprich mit Reisenden oder nimm einen Auftrag der Gilde an.", "system");
    }
    const minutes = destination === "waldpfad" || destination === "banditenlager" ? 25 : 8;
    return withLogAndTime({ ...input, locationId: destination, tradeSessionNpcId: null }, `Du begibst dich zu ${LOCATIONS[destination].name}.`, "story", minutes);
  }
  if (command.startsWith("talk:")) return handleTalk(input, command.slice(5));
  if (command==="trade:orin") {
    if (input.locationId!=="aurelion-grossmarkt" || getNpcLocation("orin",input.hour)!==input.locationId) return addLog(input,"Orin ist gerade nicht an seinem Stand. Du kannst nur handeln, wenn er tatsächlich anwesend ist.","system");
    if (!input.flags.includes("orin-spoken")) return addLog(input,"Orin möchte dich erst kennenlernen, bevor er seine Waren auslegt. Beginne ein Gespräch mit ihm.","system");
    return {...input,tradeSessionNpcId:"orin"};
  }
  if (command==="trade:close") return {...input,tradeSessionNpcId:null};
  if (command.startsWith("buy:")) {
    if (input.tradeSessionNpcId!=="orin" || input.locationId!=="aurelion-grossmarkt" || getNpcLocation("orin",input.hour)!==input.locationId) return addLog({...input,tradeSessionNpcId:null},"Der Handel ist nicht geöffnet. Sprich mit Orin und wähle anschließend „Mit Orin handeln“.","system");
    const stock = {
      potion: { price: 12, item: { id: "healing-potion", name: "Heiltrank", description: "Stellt 8 Lebenspunkte wieder her.", type: "consumable" as const, weight: 0.5, value: 8, heal: 8 }, quantity: 1 },
      bread: { price: 3, item: { id: "bread", name: "Reisebrot", description: "Ein einfaches Brot. Stellt 2 LP wieder her.", type: "consumable" as const, weight: 0.3, value: 2, heal: 2 }, quantity: 2 },
      "iron-sword": { price: 36, item: { id: "iron-sword", name: "Stahlschwert", description: "Eine gut ausbalancierte Klinge. Angriff +3.", type: "weapon" as const, weight: 2.2, value: 36, attackBonus: 3 }, quantity: 1 },
      "leather-armor": { price: 30, item: { id: "leather-armor", name: "Lederharnisch", description: "Gehärtetes Leder. Verteidigung +2.", type: "armor" as const, weight: 4, value: 30, defenseBonus: 2 }, quantity: 1 },
    } as const;
    const offer = stock[command.slice(4) as keyof typeof stock];
    if (!offer) return addLog(input, "Diese Ware ist nicht verfügbar.", "system");
    const price = getMarketPrice(input, offer.item.id, offer.price);
    if (input.player.coins < price) return addLog(input, `Du hast nicht genug Münzen. Die Ware kostet ${price} M.`, "system");
    const existing = input.player.inventory.find((entry) => entry.id === offer.item.id);
    const inventory = existing
      ? input.player.inventory.map((entry) => entry.id === offer.item.id ? { ...entry, quantity: entry.quantity + offer.quantity } : entry)
      : [...input.player.inventory, { ...offer.item, quantity: offer.quantity }];
    return withLogAndTime({ ...input, player: { ...input.player, coins: input.player.coins - price, inventory } }, `Du kaufst ${offer.quantity > 1 ? "zwei Stück Reisebrot" : offer.item.name} für ${price} Münzen.`, "system", 2);
  }
  if (command.startsWith("equip:")) return equipItem(input, command.slice(6));
  if (command.startsWith("sell:")) return sellItem(input, command.slice(5));
  if (command.startsWith("use-item:")) return consumeItem(input, command.slice(9));
  if (command === "quest-board") {
    if (input.locationId !== "aurelion-gildenviertel") return addLog(input, "Das Auftragsbrett befindet sich im Gildenhaus.", "system");
    if (input.questStatus === "not-started") {
      return withLogAndTime({ ...input, questStatus: "active", flags: [...new Set([...input.flags, "quest-delivery-active"])], factionReputation: { ...(input.factionReputation ?? {}), adventurers: (input.factionReputation?.adventurers ?? 0) + 1 } }, "Quest angenommen: Die verschwundene Lieferung. Finde heraus, was mit dem Händlerkarren auf dem Ostweg geschehen ist, und bringe die versiegelte Kiste zu Mara zurück.", "quest", 4);
    }
    return addLog(input, input.questStatus === "complete" ? "Am Brett hängen neue Aufträge." : "Du hast den Auftrag zur verschwundenen Lieferung bereits angenommen.", "quest");
  }
  if (command === "tracks") {
    if (input.locationId !== "waldpfad") return addLog(input, "Hier findest du keine verwertbaren Spuren des Händlerkarrens.", "system");
    const die = roll() + attributeModifier(input.player.attributes.wisdom) + (input.skills?.survival ?? 0);
    const success = die >= 12;
    let next = withLogAndTime(input, success ? `Du erkennst Schleifspuren und mehrere Stiefelabdrücke (Wahrnehmungsprobe ${die} gegen SG 12). Sie führen zum alten Steinbruch.` : `Du findest einige undeutliche Abdrücke, aber der Regen hat die meisten Spuren verwischt (Probe ${die} gegen SG 12).`, "check", 12);
    if (success) next = { ...next, flags: [...new Set([...next.flags, "found-tracks"])] };
    return next;
  }
  if (command === "stealth" && input.locationId === "banditenlager") {
    if (input.questStatus !== "active") return addLog(input, "Ohne einen Auftrag der Gilde hast du keinen Grund, dich an die Vorräte heranzuschleichen.", "system");
    const die = roll() + attributeModifier(input.player.attributes.dexterity) + (input.skills?.sneaking ?? 0);
    if (die >= 15) {
      const crate: InventoryItem = { id: "missing-goods", name: "Versiegelte Lieferkiste", description: "Die Kiste trägt das Zeichen der Aurelioner Händlergilde.", type: "quest", quantity: 1, weight: 4 };
      const inventory = input.player.inventory.some((item) => item.id === crate.id) ? input.player.inventory : [...input.player.inventory, crate];
      const next: GameState = { ...input, player: { ...input.player, inventory }, flags: [...new Set([...input.flags, "goods-found", "stealth-success"])] };
      return grantExperience(addLog(next, `Du wartest einen günstigen Moment ab und schlüpfst hinter die Plane. Die Kiste ist unbewacht. Deine Geschickprobe gelingt (${die} gegen SG 15).`, "check"), 30);
    }
    const next = addLog(input, `Ein loser Stein rutscht unter deinem Stiefel weg. Der Wachposten wird aufmerksam (Geschickprobe ${die} gegen SG 15).`, "check");
    const enemy: CombatState = { enemyId: "road-bandit", enemyName: "Wegelagerer", description: "Der Wachposten hat dich entdeckt und stürmt mit gezogenem Säbel auf dich zu.", hp: 18, maxHp: 18, armorClass: 12, attackBonus: 3, damageMin: 2, damageMax: 6, round: 1 };
    return addLog({ ...next, combat: enemy }, "Der Bandit greift an!", "combat");
  }
  if (command === "start-combat") {
    if (input.locationId !== "banditenlager") return addLog(input, "Hier ist gerade kein Gegner, den du herausfordern könntest.", "system");
    const enemy: CombatState = { enemyId: "road-bandit", enemyName: "Wegelagerer", description: "Ein nervöser Bandit mit rostigem Säbel versperrt dir den Weg.", hp: 18, maxHp: 18, armorClass: 12, attackBonus: 3, damageMin: 2, damageMax: 6, round: 1 };
    return withLogAndTime({ ...input, combat: enemy }, "Ein Wegelagerer tritt aus dem Schatten. „Hier endet dein Spaziergang!“ Er hebt seinen Säbel.", "combat", 1);
  }
  if (command === "market") {
    if (input.locationId !== "aurelion-grossmarkt") return addLog(input, "Hier gibt es keine Marktstände zu erkunden.", "system");
    const die = roll() + attributeModifier(input.player.attributes.wisdom) + (input.skills?.survival ?? 0);
    const success = die >= 12;
    let next = withLogAndTime(input, success ? `Zwischen Gewürzen und Werkzeugen hörst du zwei Händler über eine verschwundene Kiste sprechen (Probe ${die} gegen SG 12).` : `Der Markt ist laut und unübersichtlich. Du entdeckst heute nichts Besonderes (Probe ${die} gegen SG 12).`, "check", 10);
    if (success) next = { ...next, flags: [...new Set([...next.flags, "market-rumor"])] };
    return next;
  }
  if (command === "rumor") {
    if (input.locationId !== "aurelion-schenke") return addLog(input, "Im Moment gibt es hier keine Reisenden, denen du Gerüchte entlocken könntest.", "system");
    return withLogAndTime({ ...input, flags: [...new Set([...input.flags, "heard-road-rumor"])] }, "Du hörst von einem verlassenen Steinbruch östlich der Stadt. Seit dort Rauch aufsteigt, meiden Fuhrleute den Weg.", "story", 15);
  }
  return resolveFreeText(input, command);
}

type ExtendedActionResult = GameState | null;

function addStackItem(state: GameState, item: GameState["player"]["inventory"][number], quantity = item.quantity): GameState {
  const existing = state.player.inventory.find((entry) => entry.id === item.id);
  const inventory = existing
    ? state.player.inventory.map((entry) => entry.id === item.id ? { ...entry, quantity: entry.quantity + quantity } : entry)
    : [...state.player.inventory, { ...item, quantity }];
  return { ...state, player: { ...state.player, inventory } };
}

function consumeMaterials(state: GameState, materials: readonly { id: string; quantity: number }[]): GameState | null {
  for (const material of materials) {
    if ((state.player.inventory.find((item) => item.id === material.id)?.quantity ?? 0) < material.quantity) return null;
  }
  const inventory = state.player.inventory
    .map((item) => {
      const used = materials.find((material) => material.id === item.id)?.quantity ?? 0;
      return used ? { ...item, quantity: item.quantity - used } : item;
    })
    .filter((item) => item.quantity > 0);
  return { ...state, player: { ...state.player, inventory } };
}

function extendedAction(input: GameState, command: string): ExtendedActionResult {
  const skills = input.skills ?? Object.fromEntries(SKILLS.map((skill) => [skill.id, 0]));
  const talents = input.talents ?? [];
  const companions = input.companions ?? [];
  const requiresCalm = command.startsWith("recruit:") || (command.startsWith("companion:") && !command.startsWith("companion:ability:")) ||
    command.startsWith("train:") || command.startsWith("learn:") || command.startsWith("join-faction:") || command.startsWith("quest:") || command.startsWith("repair:") || command.startsWith("enchant:") ||
    command.startsWith("gather:") || command.startsWith("craft:") || command.startsWith("explore:") ||
    command.startsWith("ruins:") || command === "start-combat";
  if (input.combat && requiresCalm) return addLog(input, "Während eines Kampfes ist dafür keine Zeit.", "system");
  if (command === "quest:academy:decode") {
    if (input.locationId !== "aurelion-akademie" || input.sideQuests?.["academy-echo"] !== "active") return addLog(input, "Elian kann dir mit diesem Runenecho nur in der Akademie helfen.", "system");
    if ((input.player.inventory.find((item) => item.id === "runensplitter")?.quantity ?? 0) < 1) return addLog(input, "Du brauchst einen Runensplitter, um das Echo zu entschlüsseln.", "system");
    const result = roll() + attributeModifier(input.player.attributes.intelligence) + (skills.lore ?? 0) + (skills.arcana ?? 0);
    if (result < 14) return withLogAndTime(input, `Die Erinnerung bleibt fragmentiert (Runenkunde ${result} gegen SG 14). Elian bittet dich, es später erneut zu versuchen.`, "check", 10);
    const used = consumeMaterials(input, [{ id: "runensplitter", quantity: 1 }])!;
    const reward = addStackItem(used, { id: "echo-crystal", name: "Kristallisiertes Echo", description: "Eine gespeicherte Erinnerung aus der Frühzeit Aurelions. Die Akademie zahlt für solche Funde.", type: "misc", quantity: 1, weight: 0.2, value: 65, rarity: "rare" });
    const next = { ...reward, sideQuests: { ...(reward.sideQuests ?? {}), "academy-echo": "complete" as const }, flags: [...new Set([...reward.flags, "academy-echo-complete"])], factionReputation: { ...(reward.factionReputation ?? {}), academy: (reward.factionReputation?.academy ?? 0) + 3 } };
    return grantExperience(addLog(next, `Das Echo fügt sich zu einer klaren Erinnerung (Probe ${result} gegen SG 14). Elian überreicht dir einen kristallisierten Erinnerungsrest. Die Akademie wird dich dafür in Ehren halten.`, "quest"), 50);
  }
  if (command === "quest:delivery:return" || command === "quest:delivery:keep") {
    if (input.locationId !== "aurelion-gildenviertel" || getNpcLocation("mara", input.hour) !== input.locationId || input.questStatus !== "active" || !input.flags.includes("goods-found")) return addLog(input, "Die gefundene Lieferung kannst du nur während Maras Dienstzeit bei ihr im Gildenhaus übergeben oder verwerten.", "system");
    const keep = command.endsWith(":keep");
    const inventory = input.player.inventory.filter((item) => item.id !== "missing-goods");
    const next = { ...input, questStatus: "complete" as const, player: { ...input.player, inventory, coins: input.player.coins + (keep ? 18 : 40) }, flags: [...new Set([...input.flags, keep ? "delivery-kept" : "delivery-returned"])], factionReputation: { ...(input.factionReputation ?? {}), adventurers: (input.factionReputation?.adventurers ?? 0) + (keep ? -3 : 2), merchants: (input.factionReputation?.merchants ?? 0) + (keep ? -5 : 2) } };
    const resolved = addLog(next, keep ? "Du lässt die Kiste verschwinden und erhältst 18 Münzen. Die Händlergilde erfährt davon: Dein Ruf bei den Händlern und Abenteurern sinkt." : "Du übergibst Mara die unversehrte Lieferung. Sie zahlt dir 40 Münzen und dein Ruf bei Händler- und Abenteurergilde steigt. Quest abgeschlossen.", "quest");
    return grantExperience(resolved, keep ? 35 : 80);
  }
  if (command === "quest:delivery:confess") {
    if (input.locationId !== "aurelion-gildenviertel" || getNpcLocation("mara", input.hour) !== input.locationId || input.questStatus !== "active" || input.flags.includes("goods-found")) return addLog(input, "Mara nimmt den Auftrag nur während ihrer Dienstzeit im Gildenhaus zurück.", "system");
    return addLog({ ...input, questStatus: "complete", flags: [...new Set([...input.flags, "delivery-confessed"])], factionReputation: { ...(input.factionReputation ?? {}), adventurers: (input.factionReputation?.adventurers ?? 0) - 1 } }, "Du gestehst Mara, dass du die Lieferung nicht finden konntest. Sie nimmt den Auftrag zurück, wird dir aber vorerst weniger vertrauen.", "quest");
  }
  if (command.startsWith("companion:equip:")) {
    const [, , companionId, itemId] = command.split(":"); const companion = companions.find((entry) => entry.id === companionId);
    const item = input.player.inventory.find((entry) => entry.id === itemId && (entry.type === "weapon" || entry.type === "armor"));
    if (!companion || !item) return addLog(input, "Begleiter oder Ausrüstung wurde nicht gefunden.", "system");
    const equipped = [...(companion.equippedItems ?? [])]; const previous = equipped.filter((entry) => entry.type === item.type);
    const inventory = input.player.inventory.filter((entry) => entry.id !== item.id);
    if (item.quantity > 1) inventory.push({ ...item, quantity: item.quantity - 1 });
    for (const old of previous) { const existing = inventory.find((entry) => entry.id === old.id); if (existing) existing.quantity += old.quantity; else inventory.push({ ...old, equipped: false }); }
    const nextItem = { ...item, quantity: 1, equipped: true };
    const updated = { ...companion, equippedItems: [...equipped.filter((entry) => entry.type !== item.type), nextItem], equipment: [...(companion.equipment ?? []).filter((name) => !previous.some((entry) => entry.name === name)), nextItem.name] };
    return addLog({ ...input, player: { ...input.player, inventory }, companions: companions.map((entry) => entry.id === companionId ? updated : entry) }, `${nextItem.name} wurde ${companion.name} angelegt.`, "system");
  }
  if (command.startsWith("companion:unequip:")) {
    const [, , companionId, itemId] = command.split(":"); const companion = companions.find((entry) => entry.id === companionId); const item = companion?.equippedItems?.find((entry) => entry.id === itemId);
    if (!companion || !item) return addLog(input, "Dieser Gegenstand ist nicht ausgerüstet.", "system");
    const inventory = [...input.player.inventory]; const existing = inventory.find((entry) => entry.id === item.id); if (existing) existing.quantity += item.quantity; else inventory.push({ ...item, equipped: false });
    const updated = { ...companion, equippedItems: (companion.equippedItems ?? []).filter((entry) => entry.id !== itemId), equipment: (companion.equipment ?? []).filter((name) => name !== item.name) };
    return addLog({ ...input, player: { ...input.player, inventory }, companions: companions.map((entry) => entry.id === companionId ? updated : entry) }, `${item.name} wurde abgelegt.`, "system");
  }
  if (command.startsWith("companion:train:")) {
    const id = command.slice("companion:train:".length);
    const current = companions.find((entry) => entry.id === id);
    if (!current || input.locationId !== "aurelion-gildenviertel" || input.player.coins < 30) return addLog(input, "Begleiter können im Gildenhaus trainieren. Die gemeinsame Ausbildung kostet 30 Münzen.", "system");
    return addLog({ ...input, player: { ...input.player, coins: input.player.coins - 30 }, companions: companions.map((entry) => entry.id === id ? { ...entry, level: entry.level + 1, maxHp: entry.maxHp + 3, hp: Math.min(entry.maxHp + 3, entry.hp + 3), attackBonus: entry.attackBonus + 1, loyalty: Math.min(entry.loyalty + 3, 100), memories: [...entry.memories, "Ihr habt gemeinsam im Gildenhaus trainiert."].slice(-12) } : entry) }, `${current.name} trainiert mit dir. Kampffähigkeiten und Loyalität wachsen.`, "system");
  }
  if (command.startsWith("repair:")) {
    if (input.locationId !== "aurelion-werkstatt") return addLog(input, "Ausrüstung kann nur in den Werkhöfen der Zünfte repariert werden.", "system");
    const item = input.player.inventory.find((entry) => entry.id === command.slice(7) && (entry.type === "weapon" || entry.type === "armor"));
    if (!item) return addLog(input, "Diesen Ausrüstungsgegenstand gibt es nicht.", "system");
    const max = item.maxDurability ?? 100; const current = item.durability ?? 100; const fee = Math.max(1, Math.ceil((max - current) / 5));
    if (current >= max) return addLog(input, "Dieser Gegenstand ist bereits vollständig instand.", "system");
    if (input.player.coins < fee) return addLog(input, `Die Reparatur kostet ${fee} Münzen.`, "system");
    return addLog({ ...input, player: { ...input.player, coins: input.player.coins - fee, inventory: input.player.inventory.map((entry) => entry.id === item.id ? { ...entry, durability: max } : entry) } }, `${item.name} wurde für ${fee} Münzen vollständig repariert.`, "system");
  }
  if (command.startsWith("enchant:")) {
    if (input.locationId !== "aurelion-akademie") return addLog(input, "Verzauberungen kann nur die Akademie der Sieben Künste durchführen.", "system");
    const item = input.player.inventory.find((entry) => entry.id === command.slice(8) && (entry.type === "weapon" || entry.type === "armor"));
    if (!item || item.enchanted) return addLog(input, "Dieser Gegenstand kann nicht weiter verzaubert werden.", "system");
    if (input.player.coins < 30 || (input.player.inventory.find((entry) => entry.id === "runensplitter")?.quantity ?? 0) < 1) return addLog(input, "Eine Verzauberung benötigt 30 Münzen und einen Runensplitter.", "system");
    const used = consumeMaterials(input, [{ id: "runensplitter", quantity: 1 }])!;
    const inventory = used.player.inventory.map((entry) => entry.id === item.id ? { ...entry, enchanted: true, rarity: "rare" as const, attackBonus: entry.type === "weapon" ? (entry.attackBonus ?? 0) + 1 : entry.attackBonus, defenseBonus: entry.type === "armor" ? (entry.defenseBonus ?? 0) + 1 : entry.defenseBonus } : entry);
    return addLog({ ...used, player: { ...used.player, coins: used.player.coins - 30, inventory } }, `${item.name} wurde mit einem Runensplitter verzaubert. Seine Werte verbessern sich dauerhaft.`, "system");
  }
  if (command === "recruit:liva") {
    if (input.locationId !== "aurelion-schenke" || getNpcLocation("liva", input.hour) !== input.locationId || !input.flags.includes("liva-met")) return addLog(input, "Liva ist gerade nicht in der Schenke. Triff sie während ihrer dortigen Aufenthaltszeiten.", "system");
    if (companions.length >= 2) return addLog(input, "Deine Gruppe ist bereits voll. Du kannst höchstens zwei Begleiter mitnehmen.", "system");
    const companion = { ...COMPANION_PROFILE, trust: 1, bond: 1, loyalty: 1, active: true, experience: 0, memories: [COMPANION_PROFILE.firstMemory], equipment: ["Kurzbogen", "Reisemantel"], equippedItems: [], abilities: ["precision-shot"], condition: "ready" as const };
    if (companions.some((companion) => companion.id === "liva")) return addLog(input, "Liva gehört bereits zu deiner Gruppe.", "system");
    const activeIds = [...new Set([...getActiveCompanionIds(input), "liva"])].slice(0, 2);
    return addLog({ ...input, companions: [...companions, companion], activeCompanionId: activeIds[0] ?? null, activeCompanionIds: activeIds, sideQuests: { ...(input.sideQuests ?? {}), "liva-brother": "active" }, flags: [...new Set([...input.flags, "liva-recruited"])] }, "Liva nickt langsam. „Allein finde ich meinen Bruder nicht. Vielleicht führt uns derselbe Weg weiter.“ Liva schließt sich deiner Gruppe an.", "story");
  }
  if (command === "recruit:kael") {
    if (input.locationId !== "aurelion-schenke" || getNpcLocation("kael", input.hour) !== input.locationId || !input.flags.includes("kael-met")) return addLog(input, "Kael ist gerade nicht im Kupfernen Fuchs. Triff ihn während seiner abendlichen Aufenthaltszeit.", "system");
    if (companions.length >= 2) return addLog(input, "Deine Gruppe ist bereits voll. Du kannst höchstens zwei Begleiter mitnehmen.", "system");
    if (companions.some((companion) => companion.id === "kael")) return addLog(input, "Kael gehört bereits zu deiner Gruppe.", "system");
    const companion = { id: "kael", name: "Kael Varr", role: "Söldner · Frontkämpfer", level: 1, hp: 22, maxHp: 22, attackBonus: 3, armorClass: 14, trust: 1, bond: 1, loyalty: 1, active: true, experience: 0, goal: "Seinen alten Karawanenbund finden und herausfinden, wer ihn verraten hat.", memories: ["Du hast Kael nicht nach seiner Vergangenheit beurteilt, sondern ihm einen Platz angeboten."], equipment: ["Breitschwert", "Kettenweste"], equippedItems: [], abilities: ["shield-bash"], condition: "ready" as const };
    const activeIds = [...new Set([...getActiveCompanionIds(input), "kael"])].slice(0, 2);
    return addLog({ ...input, companions: [...companions, companion], activeCompanionId: activeIds[0] ?? null, activeCompanionIds: activeIds, flags: [...new Set([...input.flags, "kael-recruited"])] }, "Kael prüft dein Gesicht, dann nickt er. „Gut. Ich halte dir den Rücken frei, solange wir einander nicht verraten.“ Kael schließt sich deiner Gruppe an.", "story");
  }
  if (command.startsWith("companion:toggle:")) {
    const id = command.slice("companion:toggle:".length);
    if (!companions.some((companion) => companion.id === id)) return addLog(input, "Diese Begleitperson gehört nicht zu deiner Gruppe.", "system");
    const currentIds = getActiveCompanionIds(input);
    const nextIds = currentIds.includes(id) ? currentIds.filter((entry) => entry !== id) : currentIds.length >= 2 ? currentIds : [...currentIds, id];
    if (!currentIds.includes(id) && currentIds.length >= 2) return addLog(input, "Du kannst höchstens zwei aktive Begleiter gleichzeitig mitnehmen.", "system");
    return addLog({ ...input, activeCompanionIds: nextIds, activeCompanionId: nextIds[0] ?? null, companions: companions.map((companion) => ({ ...companion, active: nextIds.includes(companion.id) })) }, nextIds.includes(id) ? `${companions.find((companion) => companion.id === id)?.name} begleitet dich wieder.` : `${companions.find((companion) => companion.id === id)?.name} bleibt in Aurelion zurück.`, "system");
  }
  if (command.startsWith("companion:bond:")) {
    const id = command.slice("companion:bond:".length);
    const currentIds = getActiveCompanionIds(input);
    const current = companions.find((companion) => companion.id === id);
    if (!current || !currentIds.includes(id)) return addLog(input, "Nur eine aktive Begleitperson kann dich auf diesem Weg begleiten.", "system");
    const updated = companions.map((companion) => companion.id === id ? { ...companion, bond: Math.min(100, companion.bond + 2), trust: Math.min(100, companion.trust + 1 + (skills.persuasion ?? 0)), loyalty: Math.min(100, companion.loyalty + 1), memories: [...companion.memories, `Ihr habt euch an Tag ${input.day} Zeit genommen, eure Ziele und Sorgen zu teilen.`].slice(-12) } : companion);
    return withLogAndTime({ ...input, companions: updated }, `Du nimmst dir Zeit für ein Gespräch mit ${current.name}. Vertrauen wächst nicht durch große Versprechen, sondern durch Zuhören.`, "story", 15);
  }
  if (command.startsWith("companion:train:")) {
    const id = command.slice("companion:train:".length);
    const current = companions.find((companion) => companion.id === id);
    if (!current || input.locationId !== "aurelion-gildenviertel" || input.player.coins < 30) return addLog(input, "Begleiter können im Gildenhaus trainieren. Die gemeinsame Ausbildung kostet 30 Münzen.", "system");
    return addLog({ ...input, player: { ...input.player, coins: input.player.coins - 30 }, companions: companions.map((entry) => entry.id === id ? { ...entry, level: entry.level + 1, maxHp: entry.maxHp + 3, hp: Math.min(entry.maxHp + 3, entry.hp + 3), attackBonus: entry.attackBonus + 1, loyalty: Math.min(entry.loyalty + 3, 100), memories: [...entry.memories, "Ihr habt gemeinsam im Gildenhaus trainiert."].slice(-12) } : entry) }, `${current.name} trainiert mit dir. Kampffähigkeiten und Loyalität wachsen.`, "system");
  }
  if (command.startsWith("train:")) {
    if (input.combat) return addLog(input, "Während eines Kampfes kannst du nicht trainieren.", "system");
    if (input.locationId !== "aurelion-gildenviertel" && input.locationId !== "aurelion-akademie") return addLog(input, "Für gezieltes Training brauchst du die Gilde oder die Akademie.", "system");
    const id = command.slice(6);
    if (!SKILLS.some((skill) => skill.id === id)) return addLog(input, "Diese Fertigkeit ist nicht bekannt.", "system");
    const rank = skills[id] ?? 0;
    const cost = 15 + rank * 10;
    if (rank >= 5) return addLog(input, "Diese Fertigkeit ist bereits auf Meisterrang.", "system");
    if (input.player.coins < cost) return addLog(input, "Du hast nicht genug Münzen für die Ausbildung.", "system");
    const nextSkills = { ...skills, [id]: rank + 1 };
    return withLogAndTime({ ...input, player: { ...input.player, coins: input.player.coins - cost }, skills: nextSkills }, `Du trainierst ${SKILLS.find((skill) => skill.id === id)?.name}. Dein Rang steigt auf ${rank + 1}. Ausbildungskosten: ${cost} M.`, "system", 60);
  }
  if (command.startsWith("learn:")) {
    const id = command.slice(6);
    const talent = TALENTS.find((entry) => entry.id === id);
    if (!talent) return addLog(input, "Dieses Talent ist unbekannt.", "system");
    if (talents.includes(id)) return addLog(input, "Dieses Talent hast du bereits erlernt.", "system");
    if (input.player.level < talent.level || (skills[talent.skill] ?? 0) < talent.rank) return addLog(input, "Dir fehlen noch Stufe oder Fertigkeitsrang für dieses Talent.", "system");
    if (input.player.coins < talent.cost) return addLog(input, `Du benötigst ${talent.cost} M für diese Ausbildung.`, "system");
    const player = { ...input.player, coins: input.player.coins - talent.cost, ...(id === "arcane-focus" ? { maxMana: input.player.maxMana + 5, mana: input.player.mana + 5 } : {}) };
    return addLog({ ...input, player, talents: [...talents, id] }, `Talent erlernt: ${talent.name}. ${talent.description}`, "system");
  }
  if (command.startsWith("join-faction:")) {
    const id = command.slice(13);
    const faction = FACTIONS.find((entry) => entry.id === id);
    if (!faction || input.locationId !== faction.locationId) return addLog(input, "Der Beitritt ist nur am jeweiligen Sitz der Fraktion möglich.", "system");
    if ((input.joinedFactions ?? []).includes(id)) return addLog(input, "Du gehörst dieser Fraktion bereits an.", "system");
    if (input.player.coins < faction.fee) return addLog(input, `Der Beitritt kostet ${faction.fee} M. Dafür fehlen dir Münzen.`, "system");
    if (id === "academy" && input.player.classOrigin !== "Magier" && (skills.arcana ?? 0) < 1) return addLog(input, "Die Akademie verlangt magische Begabung oder Grundlagenwissen im Arkanen.", "system");
    return addLog({ ...input, player: { ...input.player, coins: input.player.coins - faction.fee }, joinedFactions: [...(input.joinedFactions ?? []), id], factionReputation: { ...(input.factionReputation ?? {}), [id]: (input.factionReputation?.[id] ?? 0) + 5 } }, `Du wirst in die Reihen von ${faction.name} aufgenommen. ${faction.benefit}`, "story");
  }
  if (command.startsWith("gather:")) {
    if (input.combat) return addLog(input, "Während eines Kampfes kannst du keine Materialien sammeln.", "system");
    const id = command.slice(7);
    const resources: Record<string, { item: { id: string; name: string; description: string; type: "misc"; quantity: number; weight: number; value: number }; locations: string[] }> = {
      herbs: { item: { id: "herbs", name: "Heilkräuter", description: "Frische Kräuter für einfache Tränke.", type: "misc", quantity: 1, weight: 0.2, value: 2 }, locations: ["waldpfad"] },
      wood: { item: { id: "wood", name: "Trockenes Hartholz", description: "Geeignet für Griffe, Bögen und einfache Werkstücke.", type: "misc", quantity: 1, weight: 0.7, value: 2 }, locations: ["waldpfad"] },
      ore: { item: { id: "iron-ore", name: "Eisenerz", description: "Rohes Erz aus den alten Gesteinsschichten.", type: "misc", quantity: 1, weight: 1.2, value: 4 }, locations: ["ruinenhalle"] },
      leather: { item: { id: "leather", name: "Rohleder", description: "Brauchbares Leder aus dem verlassenen Lager.", type: "misc", quantity: 1, weight: 0.5, value: 3 }, locations: ["banditenlager"] },
    };
    const resource = resources[id];
    if (!resource || !resource.locations.includes(input.locationId)) return addLog(input, "An diesem Ort findest du dieses Material nicht.", "system");
    if (id === "leather" && !input.flags.includes("bandit-defeated") && !input.flags.includes("goods-found")) return addLog(input, "Das Lager ist noch zu gefährlich. Erst muss der Wachposten ausgeschaltet sein.", "system");
    return withLogAndTime(addStackItem(input, resource.item), `Du sammelst ${resource.item.name} und verstaust es im Rucksack.`, "system", 10);
  }
  if (command.startsWith("craft:")) {
    if (input.locationId !== "aurelion-werkstatt") return addLog(input, "Zum Herstellen brauchst du die Werkhöfe der Zünfte.", "system");
    const recipe = RECIPES.find((entry) => entry.id === command.slice(6));
    if (!recipe) return addLog(input, "Dieses Rezept ist nicht bekannt.", "system");
    const rank = input.professions?.[recipe.profession] ?? 0;
    if (rank < recipe.requiredRank) return addLog(input, `Du brauchst Rang ${recipe.requiredRank} in ${recipe.professionName}. Sammle Materialien und übe dein Handwerk.`, "system");
    if (input.player.coins < recipe.fee) return addLog(input, "Du hast nicht genug Münzen für Brennstoff und Werkstattkosten.", "system");
    const used = consumeMaterials(input, recipe.materials);
    if (!used) return addLog(input, "Dir fehlen die benötigten Materialien.", "system");
    const reward = addStackItem(used, recipe.output);
    const professions = { ...(used.professions ?? { smithing: 0, alchemy: 0, leatherwork: 0 }), [recipe.profession]: Math.min(5, rank + 1) };
    return withLogAndTime({ ...reward, player: { ...reward.player, coins: reward.player.coins - recipe.fee }, professions }, `Herstellung erfolgreich: ${recipe.name}. Deine Fertigkeit in ${recipe.professionName} verbessert sich.`, "system", 45);
  }
  if (command === "explore:ruins") {
    if (input.locationId !== "waldpfad") return addLog(input, "Von hier führt kein Seitenpfad zu den Ruinen.", "system");
    if (input.flags.includes("ruins-discovered")) return addLog(input, "Du kennst den überwucherten Zugang bereits.", "system");
    return withLogAndTime({ ...input, flags: [...new Set([...input.flags, "ruins-discovered"])], discoveredLocations: [...new Set([...(input.discoveredLocations ?? []), "ruinenpforte" as const])] }, "Hinter dichtem Farn entdeckst du eine versunkene Toranlage. Alte Runen leuchten kurz auf, als du dich näherst. Ein schmaler Zugang führt hinein.", "story", 20);
  }
  if (command === "ruins:inspect") {
    if (input.locationId !== "ruinenpforte") return addLog(input, "Hier findest du keine Runentafel.", "system");
    const rollResult = Math.floor(Math.random() * 20) + 1 + Math.floor((input.player.attributes.intelligence - 10) / 2) + (skills.lore ?? 0) + (skills.arcana ?? 0);
    if (rollResult < 12) return withLogAndTime(input, `Die Zeichen bleiben zunächst rätselhaft (Runenkunde ${rollResult} gegen SG 12). Du brauchst mehr Wissen oder einen weiteren Versuch.`, "check", 8);
    return withLogAndTime({ ...input, flags: [...new Set([...input.flags, "ruins-glyph-read", "ruins-seal-open"])], discoveredLocations: [...new Set([...(input.discoveredLocations ?? []), "ruinenhalle" as const])] }, `Du erkennst die Reihenfolge der drei Zeichen: Wandel, Leben, Stärke (Runenkunde ${rollResult} gegen SG 12). Die Runen antworten auf deine Berührung. Ein Mechanismus löst sich im Inneren der Pforte.`, "check", 8);
  }
  if (command === "ruins:disarm") {
    if (input.locationId !== "ruinenpforte" || !input.flags.includes("ruins-glyph-read")) return addLog(input, "Untersuche zuerst die Runen, bevor du den Mechanismus berührst.", "system");
    if (input.flags.includes("ruins-trap-disarmed")) return addLog(input, "Die Falle ist bereits entschärft.", "system");
    const result = Math.floor(Math.random() * 20) + 1 + Math.floor((input.player.attributes.dexterity - 10) / 2) + (skills.trapfinding ?? 0);
    if (result >= 12) return withLogAndTime({ ...input, flags: [...new Set([...input.flags, "ruins-trap-disarmed"])], discoveredLocations: [...new Set([...(input.discoveredLocations ?? []), "ruinenhalle" as const])] }, `Du findest den Druckpunkt und blockierst die Falle (Probe ${result} gegen SG 12). Der Weg in die Halle ist sicher.`, "check", 12);
    const hp = Math.max(1, input.player.hp - 4);
    return withLogAndTime({ ...input, player: { ...input.player, hp } }, `Ein versteckter Bolzen schießt aus der Wand. Du weichst teilweise aus, verlierst aber 4 LP (Probe ${result} gegen SG 12).`, "check", 5);
  }
  if (command === "ruins:loot") {
    if (input.locationId !== "ruinenhalle" || !input.flags.includes("ruins-trap-disarmed")) return addLog(input, "Ohne gesicherte Pforte solltest du nicht tiefer in die Ruinen eindringen.", "system");
    if (input.flags.includes("ruins-looted")) return addLog(input, "Die wertvollen Nischen hast du bereits durchsucht.", "system");
    let next = addStackItem(input, { id: "iron-ore", name: "Eisenerz", description: "Rohes Erz aus den alten Gesteinsschichten.", type: "misc", quantity: 2, weight: 1.2, value: 4 });
    if (getActiveCompanionIds(input).includes("liva") && input.sideQuests?.["liva-brother"] === "active") {
      const updatedCompanions = (next.companions ?? []).map((companion) => companion.id === "liva" ? {
        ...companion, trust: Math.min(100, companion.trust + 5), bond: Math.min(100, companion.bond + 3),
        memories: [...companion.memories, "In der Halle habt ihr eine Inschrift gefunden, die den Namen ihres Bruders erwähnt."].slice(-12),
      } : companion);
      next = { ...next, companions: updatedCompanions, flags: [...new Set([...next.flags, "liva-brother-inscription"])] };
      next = addLog(next, "Liva hält vor einer Inschrift inne. Der Name ihres Bruders ist in die Steintafel geritzt. „Er war hier. Ich bin auf dem richtigen Weg.“", "quest");
    }
    next = addStackItem(next, { id: "runensplitter", name: "Runensplitter", description: "Ein Bruchstück eines alten Siegels. Die Akademie könnte sich dafür interessieren.", type: "misc", quantity: 1, weight: 0.1, value: 35 });
    next = { ...next, flags: [...new Set([...next.flags, "ruins-looted"])], discoveredLocations: [...new Set([...(next.discoveredLocations ?? []), "kryptakammer" as const])] };
    return grantExperience(addLog(next, "Zwischen den Säulen findest du zwei Erzstücke und einen pulsierenden Runensplitter. Die Krypta darunter bleibt jedoch versiegelt.", "story"), 25);
  }
  if (command === "start-combat" && input.locationId === "kryptakammer") {
    if (input.flags.includes("crypt-guardian-defeated")) return addLog(input, "Der steinerne Wächter ist zerfallen. Die Kammer ist still.", "system");
    const enemy = { enemyId: "crypt-guardian", enemyName: "Runenwächter", description: "Der uralte Wächter erhebt sich. Runen glimmen auf seiner steinernen Brust.", hp: 34, maxHp: 34, armorClass: 14, attackBonus: 4, damageMin: 3, damageMax: 7, round: 1 };
    return withLogAndTime({ ...input, combat: enemy }, "Der Boden erbebt. Der Runenwächter erwacht und stellt sich zwischen dich und das Relikt.", "combat", 1);
  }
  if (command === "join-faction:watch" && input.locationId === "aurelion-rathaus") {
    // The generic faction handler below resolves this command.
  }
  return null;
}

function companionAssist(state: GameState): GameState {
  if (!state.combat) return state;
  const activeIds = getActiveCompanionIds(state);
  let next = state;
  for (const id of activeIds) {
    if (!next.combat) break;
    const companion = (next.companions ?? []).find((entry) => entry.id === id && entry.active && entry.hp > 0);
    if (!companion) continue;
    const enemy = next.combat;
    const weaponBonus = (companion.equippedItems ?? []).filter((item) => item.type === "weapon").reduce((sum, item) => sum + (item.attackBonus ?? 0), 0);
    const damage = Math.max(1, Math.floor(Math.random() * 4) + 1 + companion.attackBonus + weaponBonus + Math.floor(companion.loyalty / 50));
    const hp = Math.max(0, enemy.hp - damage);
    next = addLog({ ...next, combat: { ...enemy, hp } }, `${companion.name} greift ein und verursacht ${damage} Schaden.`, "combat");
    if (hp <= 0) {
      if (enemy.enemyId === "road-bandit") return victory(next);
      if (enemy.enemyId === "crypt-guardian") return guardianVictory(next);
      return addLog({ ...next, combat: null }, `${enemy.enemyName} wird durch eure Gruppe besiegt.`, "combat");
    }
  }
  return next;
}

export function performAction(input: GameState, command: string): GameState {
  const extended = extendedAction(input, command);
  let result = extended ?? performBaseAction(input, command);
  if (input.combat && result.combat && result.combat.round > input.combat.round && !command.startsWith("companion:ability:")) {
    result = companionAssist(result);
  }
  return result;
}

export function resolveFreeText(input: GameState, rawText: string): GameState {
  const text = rawText.trim();
  const lower = text.toLocaleLowerCase("de-DE");
  if (!text) return input;
  if (/hilfe|was kann ich|möglichkeiten/.test(lower)) {
    return addLog(input, `Hier möglich: ${availableActions(input).map((a) => a.label).join(" · ")}. Beschreibe auch eigene Ideen; die aktuelle Version versteht bereits Reisen, Gespräche, Suchen, Ausruhen und einfache Erkundungsaktionen.`, "system");
  }
  if (/ruhe|ausruhen|rast|schlafen/.test(lower)) {
    if (input.combat) return addLog(input, "Mitten im Kampf kannst du nicht rasten.", "system");
    return withLogAndTime({ ...input, player: { ...input.player, hp: input.player.maxHp, mana: input.player.maxMana } }, "Du findest einen sicheren Platz und ruhst dich eine Weile aus. Deine Lebenspunkte und dein Mana sind wiederhergestellt.", "system", 60);
  }
  if (/mara|gildenmeisterin/.test(lower)) return handleTalk(input, "mara");
  if (/orin|händler|haendler/.test(lower)) return handleTalk(input, "orin");
  if (/liva|reisende/.test(lower)) return handleTalk(input, "liva");
  if (/wache|seren/.test(lower)) return handleTalk(input, "seren");
  if (/wald|ostweg|osttor/.test(lower) && input.locationId === "aurelion-grossmarkt") return performAction(input, "travel:aurelion-stadttor");
  if (/gilde|auftrag/.test(lower) && input.locationId === "aurelion-grossmarkt") return performAction(input, "travel:aurelion-gildenviertel");
  if (/schenke|taverne|kupfernen fuchs/.test(lower) && input.locationId === "aurelion-grossmarkt") return performAction(input, "travel:aurelion-schenke");
  if (/spur|abdruck|untersuchen|suchen/.test(lower) && input.locationId === "waldpfad") return performAction(input, "tracks");
  if (/angreifen|attack/.test(lower) && input.combat) return performAction(input, "attack");
  if (/verteidigen|deckung/.test(lower) && input.combat) return performAction(input, "defend");
  if (/fliehen|wegrennen/.test(lower) && input.combat) return performAction(input, "flee");
  const intent = interpretPlayerIntent(text, input, availableActions(input));
  if (intent.command) return performAction(input, intent.command);
  return addLog(input, intent.message ?? `Der lokale Spielleiter kann „${text}“ keiner verfügbaren Aktion sicher zuordnen.`, "system");
}

export function getLocationActions(state: GameState): GameAction[] {
  return availableActions(state);
}
