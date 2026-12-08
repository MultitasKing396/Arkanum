const test = require("node:test");
const assert = require("node:assert/strict");
const { BASE_ATTRIBUTES, createCharacter, pointBuyCost } = require("../.test-build/character.js");
const { createNewGame, performAction } = require("../.test-build/engine.js");
const { isGameSave, parseGameSave } = require("../.test-build/storage.js");

function withRandom(value, run) {
  const previous = Math.random;
  Math.random = () => value;
  try { return run(); } finally { Math.random = previous; }
}

function createRogue() {
  return createCharacter("Testheld", "Elf", "Schurke", {
    ...BASE_ATTRIBUTES, dexterity: 15, wisdom: 13,
  });
}

function runQuestByStealth() {
  return withRandom(0.75, () => {
    let state = createNewGame(createRogue());
    state = performAction(state, "travel:aurelion-gildenviertel");
    state = performAction(state, "quest-board");
    state = performAction(state, "travel:aurelion-grossmarkt");
    state = performAction(state, "travel:aurelion-stadttor");
    state = performAction(state, "travel:waldpfad");
    state = performAction(state, "tracks");
    state = performAction(state, "travel:banditenlager");
    state = performAction(state, "stealth");
    state = performAction(state, "travel:aurelion-gildenviertel");
    state = performAction(state, "talk:mara");
    return state;
  });
}

test("Charaktererstellung hält das 27-Punkte-Budget ein und wendet Boni an", () => {
  const base = { ...BASE_ATTRIBUTES, dexterity: 15, wisdom: 13 };
  assert.equal(pointBuyCost(base), 14);
  const player = createCharacter("  Arin  ", "Elf", "Schurke", base);
  assert.equal(player.name, "Arin");
  assert.equal(player.attributes.dexterity, 19);
  assert.equal(player.inventory.length, 4);
  assert.ok(player.hp > 0 && player.maxMana > 0);
});

test("Abenteuer lässt sich durch den Schleichweg vollständig abschließen", () => {
  const state = runQuestByStealth();
  assert.equal(state.questStatus, "complete");
  assert.ok(state.flags.includes("stealth-success"));
  assert.ok(state.flags.includes("delivery-returned"));
  assert.equal(state.locationId, "aurelion-gildenviertel");
  assert.equal(state.player.coins, 65);
  assert.equal(state.player.xp, 110);
  assert.equal(state.player.level, 2);
  assert.ok(!state.player.inventory.some((item) => item.id === "missing-goods"));
});

test("Direkte Reise ins Banditenlager ohne Auftrag oder Hinweis wird blockiert", () => {
  const start = createNewGame(createRogue());
  const next = performAction(start, "travel:banditenlager");
  assert.equal(next.locationId, "aurelion-grossmarkt");
  assert.match(next.logs.at(-1)?.text ?? "", /kein direkter Weg|nicht|kennst den Weg/i);
});

test("Kampf besiegt den Banditen und vergibt Lieferung und Belohnung", () => {
  const result = withRandom(0.99, () => {
    let state = createNewGame(createCharacter("Borin", "Mensch", "Krieger", BASE_ATTRIBUTES));
    state = { ...state, locationId: "banditenlager", questStatus: "active" };
    state = performAction(state, "start-combat");
    state = performAction(state, "attack");
    state = performAction(state, "attack");
    state = performAction(state, "attack");
    return state;
  });
  assert.equal(result.combat, null);
  assert.ok(result.flags.includes("bandit-defeated"));
  assert.ok(result.player.inventory.some((item) => item.id === "missing-goods"));
  assert.equal(result.player.coins, 37);
});

test("Spielstandexport lässt sich validieren und wieder importieren", () => {
  const state = runQuestByStealth();
  const raw = JSON.stringify(state);
  assert.equal(isGameSave(JSON.parse(raw)), true);
  assert.deepEqual(parseGameSave(raw), state);
  assert.throws(() => parseGameSave(JSON.stringify({ version: 1 })), /gültigen Arkanum-Spielstand/);
});

test("Ein misslungener Schleichversuch alarmiert die Wache", () => {
  const result = withRandom(0, () => {
    let state = createNewGame(createRogue());
    state = { ...state, locationId: "banditenlager", questStatus: "active" };
    return performAction(state, "stealth");
  });
  assert.ok(result.combat);
  assert.equal(result.combat.enemyId, "road-bandit");
  assert.match(result.logs.at(-1)?.text ?? "", /Bandit greift an/);
});

test("Auftragsbrett und Spuren können nur am richtigen Ort untersucht werden", () => {
  const start = createNewGame(createRogue());
  const board = performAction(start, "quest-board");
  const tracks = performAction(start, "tracks");
  assert.equal(board.questStatus, "not-started");
  assert.equal(tracks.flags.includes("found-tracks"), false);
  assert.match(board.logs.at(-1)?.text ?? "", /Gildenhaus/);
  assert.match(tracks.logs.at(-1)?.text ?? "", /keine verwertbaren Spuren/);
});

test("Ausrüstung wechseln aktualisiert Waffe und Rüstung exklusiv", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, inventory: [...state.player.inventory,
    { id: "spare-sword", name: "Stahlschwert", description: "Test", type: "weapon", quantity: 1, weight: 2, attackBonus: 3 },
    { id: "spare-armor", name: "Lederharnisch", description: "Test", type: "armor", quantity: 1, weight: 4, defenseBonus: 2 },
  ] } };
  state = performAction(state, "equip:spare-sword");
  assert.equal(state.player.inventory.find((item) => item.id === "starter-weapon").equipped, false);
  assert.equal(state.player.inventory.find((item) => item.id === "spare-sword").equipped, true);
  state = performAction(state, "equip:spare-armor");
  assert.equal(state.player.inventory.find((item) => item.id === "spare-armor").equipped, true);
});

test("Großmarkt verkauft Ausrüstung und verhindert den Verkauf ausgerüsteter Gegenstände", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, inventory: [...state.player.inventory,
    { id: "old-sword", name: "Altes Schwert", description: "Test", type: "weapon", quantity: 1, weight: 2, value: 20 },
  ] } };
  const rejected = performAction(state, "sell:starter-weapon");
  assert.equal(rejected.player.coins, state.player.coins);
  state = performAction(state, "sell:old-sword");
  assert.equal(state.player.coins, 35);
  assert.ok(!state.player.inventory.some((item) => item.id === "old-sword"));
});

test("Stahlschwert und Lederharnisch können beim Händler gekauft und ausgerüstet werden", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, coins: 100 } };
  state = performAction(state, "buy:iron-sword");
  assert.equal(state.player.coins, 64);
  assert.ok(state.player.inventory.some((item) => item.id === "iron-sword"));
  state = performAction(state, "equip:iron-sword");
  assert.equal(state.player.inventory.find((item) => item.id === "iron-sword").equipped, true);
  state = performAction(state, "buy:leather-armor");
  assert.equal(state.player.coins, 34);
});
