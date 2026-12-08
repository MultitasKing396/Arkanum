import type { GameAction, GameLogEntry, GameState, LocationId, CombatState, InventoryItem } from "./types";
import { ACTIONS, LOCATIONS, NPCS } from "./content";
import { attributeModifier } from "./character";

const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const roll = (sides = 20) => Math.floor(Math.random() * sides) + 1;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createNewGame(player: GameState["player"]): GameState {
  return {
    version: 1, player, locationId: "aurelion-grossmarkt", day: 1, hour: 8, minute: 0,
    flags: [], questStatus: "not-started", combat: null,
    logs: [{ id: makeId(), day: 1, hour: 8, minute: 0, text: "Dein Weg beginnt in Aurelion. Die Stadt ist voller Möglichkeiten, doch du bist noch niemandem etwas schuldig.", kind: "story" }],
  };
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
  let next = addLog({ ...input, player }, `Du erhältst ${amount} Erfahrungspunkte.`, "system");
  while (player.xp >= player.level * 100) {
    player = { ...player, level: player.level + 1, maxHp: player.maxHp + 4, hp: player.maxHp + 4, maxMana: player.maxMana + 2, mana: player.maxMana + 2 };
    next = addLog({ ...next, player }, `Stufenaufstieg! Du erreichst Stufe ${player.level}. Deine maximalen Lebenspunkte steigen um 4 und dein maximales Mana um 2.`, "system");
  }
  return { ...next, player };
}

function enemyTurn(state: GameState, defended = false): GameState {
  if (!state.combat) return state;
  const armor = 10 + attributeModifier(state.player.attributes.dexterity) +
    (state.player.inventory.find((i) => i.equipped && i.type === "armor")?.defenseBonus ?? 0);
  const die = roll();
  if (die === 20 || (die !== 1 && die + state.combat.attackBonus >= armor)) {
    const damage = Math.max(1, roll(state.combat.damageMax - state.combat.damageMin + 1) + state.combat.damageMin - 1 - (defended ? 2 : 0));
    const hp = Math.max(0, state.player.hp - damage);
    let next = addLog({ ...state, player: { ...state.player, hp } }, `Der Wegelagerer trifft${defended ? " trotz deiner Deckung" : ""} und verursacht ${damage} Schaden.`, "combat");
    if (hp <= 0) {
      next = { ...next, player: { ...next.player, hp: 1 }, combat: null, locationId: "aurelion-stadttor" };
      next = addLog(next, "Deine Kräfte schwinden. Eine Patrouille findet dich später bewusstlos am Weg. Du kommst mit dem Schrecken davon und erwachst am Osttor mit 1 LP.", "system");
    }
    return next;
  }
  return addLog(state, "Der Säbel des Wegelagerers verfehlt dich knapp.", "combat");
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

function playerAttack(state: GameState): GameState {
  if (!state.combat) return state;
  const { player, combat } = state;
  const attribute = player.classOrigin === "Magier" ? "intelligence" :
    player.classOrigin === "Schurke" || player.classOrigin === "Waldläufer" ? "dexterity" : "strength";
  const weaponBonus = player.inventory.find((item) => item.equipped && item.type === "weapon")?.attackBonus ?? 0;
  const modifier = attributeModifier(player.attributes[attribute]) + 2 + weaponBonus;
  const die = roll();
  const total = die + modifier;
  if (die === 1 || (die !== 20 && total < combat.armorClass)) {
    const next = addLog({ ...state, combat: { ...combat, round: combat.round + 1 } }, `Dein Angriff verfehlt (Wurf ${die} + ${modifier} = ${total} gegen RK ${combat.armorClass}).`, "combat");
    return enemyTurn(next);
  }
  const weaponDamage = 4 + Math.max(0, attributeModifier(player.attributes[attribute]));
  const damage = roll(weaponDamage) + (die === 20 ? roll(weaponDamage) : 0);
  const hp = Math.max(0, combat.hp - damage);
  let next = addLog({ ...state, combat: { ...combat, hp } }, `${die === 20 ? "Kritischer Treffer! " : "Treffer! "}Du verursachst ${damage} Schaden.`, "combat");
  if (hp <= 0) return victory(next);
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
  if (state.locationId !== "aurelion-grossmarkt") return addLog(state, "Verkaufen kannst du deine Waren nur bei Orin auf dem Großmarkt.", "system");
  const unitValue = Math.max(1, Math.floor((item.value ?? 4) / 2));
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
  const hp = clamp(state.player.hp + item.heal, 0, state.player.maxHp);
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
  if (!npc || npc.locationId !== state.locationId) return addLog(state, "Diese Person ist gerade nicht hier.", "system");
  let next = withLogAndTime(state, `${npc.name}: „${npc.greeting}“`, "story", 3);
  if (npcId === "mara") {
    if (next.flags.includes("goods-found") && next.questStatus === "active") {
      const inventory = next.player.inventory.filter((item) => item.id !== "missing-goods");
      next = { ...next, questStatus: "complete", player: { ...next.player, inventory, coins: next.player.coins + 40 }, flags: [...next.flags, "delivery-returned"] };
      next = addLog(next, "Mara erkennt das Siegel auf der Kiste. „Ausgezeichnet. Du hast der Gilde einen großen Gefallen getan.“ Sie zahlt dir 40 Münzen. Quest abgeschlossen: Die verschwundene Lieferung.", "quest");
      next = grantExperience(next, 80);
    } else if (next.questStatus === "not-started") {
      next = addLog(next, "Mara erzählt von einer Händlerlieferung, die auf dem Ostweg verschwunden ist. Sie bietet dir 40 Münzen für die Rückkehr der versiegelten Kiste. Sie rät dir, zuerst am Osttor nachzufragen.", "quest");
    } else if (next.questStatus === "active") {
      next = addLog(next, "Mara wartet auf Neuigkeiten. Der Ostweg und der alte Steinbruch könnten Hinweise bergen.", "quest");
    }
  }
  if (npcId === "liva") {
    next = { ...next, flags: [...new Set([...next.flags, "heard-road-rumor"])] };
    next = addLog(next, "Liva senkt die Stimme: „Am alten Steinbruch treiben sich Bewaffnete herum. Ich sah Rauch zwischen den Felsen. Und auf dem Weg lagen zerbrochene Kisten.“", "quest");
  }
  if (npcId === "seren") next = addLog(next, "Seren berichtet, dass in den letzten Tagen mehrere Karren verspätet ankamen. Frische Spuren führen vom Waldweg in Richtung eines verlassenen Steinbruchs.", "story");
  if (npcId === "orin") next = addLog(next, "Orin bietet dir an, überschüssige Waren später abzukaufen. Für heute hat er vor allem Reiseproviant und einfache Ausrüstung.", "story");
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
      { id: "potion", label: "Heiltrank trinken", description: "Stellt Lebenspunkte wieder her.", command: "potion", disabled: !state.player.inventory.some((item) => item.heal && item.heal >= 8 && item.quantity > 0) },
      { id: "flee", label: "Fliehen", description: "Versuche, dich aus dem Kampf zu lösen.", command: "flee", variant: "danger" },
    ];
    if (state.player.classOrigin === "Magier") actions.splice(1, 0, { id: "arcane-bolt", label: "Arkane Geschosse · 3 Mana", description: "Wirke einen magischen Angriff aus der Distanz.", command: "spell:arcane-bolt", disabled: state.player.mana < 3 });
    if (state.player.classOrigin === "Kleriker") actions.splice(1, 0, { id: "healing-light", label: "Heilendes Licht · 4 Mana", description: "Stelle Lebenspunkte wieder her.", command: "spell:healing-light", disabled: state.player.mana < 4 || state.player.hp === state.player.maxHp });
    return actions;
  }
  let actions = [...ACTIONS[state.locationId]];
  if (state.locationId === "banditenlager" && state.flags.includes("goods-found")) {
    actions = [
      { id: "return", label: "Mit der Lieferung nach Aurelion zurückkehren", description: "Bringe die versiegelte Kiste zu Mara.", command: "travel:aurelion-gildenviertel", variant: "primary" },
      { id: "camp-leave", label: "Zurück zum Waldpfad", command: "travel:waldpfad" },
    ];
  }
  return actions;
}

export function performAction(input: GameState, command: string): GameState {
  if (input.combat) {
    if (command === "attack") return playerAttack(input);
    if (command === "spell:arcane-bolt" && input.player.classOrigin === "Magier") {
      if (input.player.mana < 3) return addLog(input, "Dein Mana reicht für diesen Zauber nicht aus.", "system");
      const mana = input.player.mana - 3;
      const die = roll();
      const modifier = attributeModifier(input.player.attributes.intelligence) + 2;
      const total = die + modifier;
      const nextState = { ...input, player: { ...input.player, mana } };
      if (die === 1 || (die !== 20 && total < input.combat.armorClass)) {
        return enemyTurn(addLog(nextState, `Deine arkanen Geschosse verfehlen (Wurf ${die} + ${modifier} = ${total}).`, "combat"));
      }
      const damage = roll(8) + (die === 20 ? roll(8) : 0);
      const hp = Math.max(0, input.combat.hp - damage);
      const next = addLog({ ...nextState, combat: { ...input.combat, hp } }, `${die === 20 ? "Kritischer Zauber! " : "Treffer! "}Deine arkanen Geschosse verursachen ${damage} Schaden.`, "combat");
      if (hp <= 0) return victory(next);
      return enemyTurn({ ...next, combat: { ...next.combat!, round: input.combat.round + 1 } });
    }
    if (command === "spell:healing-light" && input.player.classOrigin === "Kleriker") {
      if (input.player.mana < 4) return addLog(input, "Dein Mana reicht für diesen Zauber nicht aus.", "system");
      if (input.player.hp === input.player.maxHp) return addLog(input, "Du bist bereits vollständig geheilt.", "system");
      const restored = Math.min(10, input.player.maxHp - input.player.hp);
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
    return withLogAndTime({ ...input, locationId: destination }, `Du begibst dich zu ${LOCATIONS[destination].name}.`, "story", minutes);
  }
  if (command.startsWith("talk:")) return handleTalk(input, command.slice(5));
  if (command.startsWith("buy:")) {
    if (input.locationId !== "aurelion-grossmarkt") return addLog(input, "Hier gibt es keinen Händler, bei dem du das kaufen kannst.", "system");
    const stock = {
      potion: { price: 12, item: { id: "healing-potion", name: "Heiltrank", description: "Stellt 8 Lebenspunkte wieder her.", type: "consumable" as const, weight: 0.5, value: 8, heal: 8 }, quantity: 1 },
      bread: { price: 3, item: { id: "bread", name: "Reisebrot", description: "Ein einfaches Brot. Stellt 2 LP wieder her.", type: "consumable" as const, weight: 0.3, value: 2, heal: 2 }, quantity: 2 },
      "iron-sword": { price: 36, item: { id: "iron-sword", name: "Stahlschwert", description: "Eine gut ausbalancierte Klinge. Angriff +3.", type: "weapon" as const, weight: 2.2, value: 36, attackBonus: 3 }, quantity: 1 },
      "leather-armor": { price: 30, item: { id: "leather-armor", name: "Lederharnisch", description: "Gehärtetes Leder. Verteidigung +2.", type: "armor" as const, weight: 4, value: 30, defenseBonus: 2 }, quantity: 1 },
    } as const;
    const offer = stock[command.slice(4) as keyof typeof stock];
    if (!offer) return addLog(input, "Diese Ware ist nicht verfügbar.", "system");
    if (input.player.coins < offer.price) return addLog(input, `Du hast nicht genug Münzen. Die Ware kostet ${offer.price} M.`, "system");
    const existing = input.player.inventory.find((entry) => entry.id === offer.item.id);
    const inventory = existing
      ? input.player.inventory.map((entry) => entry.id === offer.item.id ? { ...entry, quantity: entry.quantity + offer.quantity } : entry)
      : [...input.player.inventory, { ...offer.item, quantity: offer.quantity }];
    return withLogAndTime({ ...input, player: { ...input.player, coins: input.player.coins - offer.price, inventory } }, `Du kaufst ${offer.quantity > 1 ? "zwei Stück Reisebrot" : offer.item.name} für ${offer.price} Münzen.`, "system", 2);
  }
  if (command.startsWith("equip:")) return equipItem(input, command.slice(6));
  if (command.startsWith("sell:")) return sellItem(input, command.slice(5));
  if (command.startsWith("use-item:")) return consumeItem(input, command.slice(9));
  if (command === "quest-board") {
    if (input.locationId !== "aurelion-gildenviertel") return addLog(input, "Das Auftragsbrett befindet sich im Gildenhaus.", "system");
    if (input.questStatus === "not-started") {
      return withLogAndTime({ ...input, questStatus: "active", flags: [...new Set([...input.flags, "quest-delivery-active"])] }, "Quest angenommen: Die verschwundene Lieferung. Finde heraus, was mit dem Händlerkarren auf dem Ostweg geschehen ist, und bringe die versiegelte Kiste zu Mara zurück.", "quest", 4);
    }
    return addLog(input, input.questStatus === "complete" ? "Am Brett hängen neue Aufträge." : "Du hast den Auftrag zur verschwundenen Lieferung bereits angenommen.", "quest");
  }
  if (command === "tracks") {
    if (input.locationId !== "waldpfad") return addLog(input, "Hier findest du keine verwertbaren Spuren des Händlerkarrens.", "system");
    const die = roll() + attributeModifier(input.player.attributes.wisdom);
    const success = die >= 12;
    let next = withLogAndTime(input, success ? `Du erkennst Schleifspuren und mehrere Stiefelabdrücke (Wahrnehmungsprobe ${die} gegen SG 12). Sie führen zum alten Steinbruch.` : `Du findest einige undeutliche Abdrücke, aber der Regen hat die meisten Spuren verwischt (Probe ${die} gegen SG 12).`, "check", 12);
    if (success) next = { ...next, flags: [...new Set([...next.flags, "found-tracks"])] };
    return next;
  }
  if (command === "stealth" && input.locationId === "banditenlager") {
    if (input.questStatus !== "active") return addLog(input, "Ohne einen Auftrag der Gilde hast du keinen Grund, dich an die Vorräte heranzuschleichen.", "system");
    const die = roll() + attributeModifier(input.player.attributes.dexterity);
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
    const die = roll() + attributeModifier(input.player.attributes.wisdom);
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
  return addLog(input, `Du versuchst: „${text}“. In dieser frühen Version kann die Spielwelt freie Eingaben noch nicht vollständig wie ein KI-Spielleiter interpretieren. Nutze die Aktionsvorschläge oder formuliere eine unterstützte Handlung genauer.`, "system");
}

export function getLocationActions(state: GameState): GameAction[] {
  return availableActions(state);
}
