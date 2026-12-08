const test = require("node:test");
const assert = require("node:assert/strict");
const { BASE_ATTRIBUTES, createCharacter, pointBuyCost } = require("../.test-build/character.js");
const { createNewGame, performAction } = require("../.test-build/engine.js");
const { isGameSave, parseGameSave, listSaveSlots, saveGameToSlot, loadGameFromSlot, deleteGameSlot } = require("../.test-build/storage.js");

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
    state = performAction(state, "quest:delivery:return");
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
  state = performAction(state, "talk:orin");
  state = performAction(state, "trade:orin");
  const rejected = performAction(state, "sell:starter-weapon");
  assert.equal(rejected.player.coins, state.player.coins);
  state = performAction(state, "sell:old-sword");
  assert.equal(state.player.coins, 35);
  assert.ok(!state.player.inventory.some((item) => item.id === "old-sword"));
});

test("Stahlschwert und Lederharnisch können beim Händler gekauft und ausgerüstet werden", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, coins: 100 } };
  state = performAction(state, "talk:orin");
  state = performAction(state, "trade:orin");
  state = performAction(state, "buy:iron-sword");
  assert.equal(state.player.coins, 64);
  assert.ok(state.player.inventory.some((item) => item.id === "iron-sword"));
  state = performAction(state, "equip:iron-sword");
  assert.equal(state.player.inventory.find((item) => item.id === "iron-sword").equipped, true);
  state = performAction(state, "buy:leather-armor");
  assert.equal(state.player.coins, 34);
});


test("Liva kann angeworben werden und die Beziehung wird dauerhaft geführt", () => {
  let state = createNewGame(createRogue());
  state = performAction(state, "travel:aurelion-schenke");
  state = performAction(state, "talk:liva");
  assert.ok(state.flags.includes("liva-met"));
  state = performAction(state, "recruit:liva");
  assert.equal(state.activeCompanionId, "liva");
  assert.equal(state.companions.length, 1);
  assert.equal(state.companions[0].name, "Liva Dorn");
  state = performAction(state, "companion:bond:liva");
  assert.equal(state.companions[0].bond, 3);
  assert.equal(state.companions[0].trust, 2);
});

test("Fertigkeitsränge können in der Gilde durch Ausbildung steigen", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "aurelion-gildenviertel", player: { ...state.player, coins: 100 } };
  state = performAction(state, "train:blade");
  assert.equal(state.skills.blade, 1);
  assert.equal(state.player.coins, 85);
});

test("Fraktionsbeitritt kostet Münzen und erhöht den Ruf", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "aurelion-gildenviertel" };
  state = performAction(state, "join-faction:adventurers");
  assert.ok(state.joinedFactions.includes("adventurers"));
  assert.equal(state.factionReputation.adventurers, 5);
});

test("Handwerk benötigt Materialien und stellt einen Gegenstand her", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "waldpfad" };
  state = performAction(state, "gather:herbs");
  state = performAction(state, "gather:herbs");
  state = { ...state, locationId: "aurelion-werkstatt", professions: { ...state.professions, alchemy: 1 } };
  state = performAction(state, "craft:healing-potion");
  assert.ok(state.player.inventory.some((item) => item.id === "crafted-potion"));
  assert.equal(state.player.inventory.find((item) => item.id === "herbs"), undefined);
  assert.equal(state.professions.alchemy, 2);
});

test("Ruinenexpedition öffnet schrittweise den Dungeon", () => withRandom(0.75, () => {
  let state = createNewGame(createRogue());
  state = { ...state, flags: ["heard-road-rumor"] };
  state = performAction(state, "travel:aurelion-stadttor");
  state = performAction(state, "travel:waldpfad");
  state = performAction(state, "explore:ruins");
  assert.ok(state.flags.includes("ruins-discovered"));
  state = performAction(state, "travel:ruinenpforte");
  state = performAction(state, "ruins:inspect");
  state = performAction(state, "ruins:disarm");
  assert.ok(state.flags.includes("ruins-trap-disarmed"));
  state = performAction(state, "travel:ruinenhalle");
  state = performAction(state, "ruins:loot");
  assert.ok(state.flags.includes("ruins-looted"));
  assert.ok(state.player.inventory.some((item) => item.id === "runensplitter"));
  assert.ok(state.discoveredLocations.includes("kryptakammer"));
  state = performAction(state, "travel:kryptakammer");
  assert.equal(state.locationId, "kryptakammer");
}));


test("Legacy-Spielstände werden beim Laden um neue Systeme ergänzt", () => {
  const legacy = createNewGame(createRogue());
  delete legacy.companions;
  delete legacy.activeCompanionId;
  delete legacy.skills;
  delete legacy.talents;
  delete legacy.factionReputation;
  delete legacy.joinedFactions;
  delete legacy.professions;
  delete legacy.discoveredLocations;
  delete legacy.sideQuests;
  const restored = parseGameSave(JSON.stringify(legacy));
  assert.deepEqual(restored.companions, []);
  assert.deepEqual(restored.talents, []);
  assert.deepEqual(restored.joinedFactions, []);
  assert.equal(restored.professions.alchemy, 0);
  assert.ok(restored.discoveredLocations.includes("aurelion-akademie"));
});

test("Feldsanitäter verbessert die Wirkung von Heiltränken", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, hp: 5, maxHp: 20 }, talents: ["field-medic"] };
  state = performAction(state, "use-item:healing-potion");
  assert.equal(state.player.hp, 15);
});


test("Der Runenwächter belohnt den Sieg korrekt und löst Livas persönliche Spur aus", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "kryptakammer", flags: ["liva-recruited"], companions: [{
    id:"liva", name:"Liva Dorn", role:"Waldläuferin", level:1, hp:16, maxHp:16, attackBonus:2, armorClass:13,
    trust:10, bond:10, loyalty:10, active:true, goal:"Ihren Bruder finden", memories:[], equipment:["Kurzbogen"],
  }], activeCompanionId:"liva", sideQuests:{"liva-brother":"active"} };
  state = { ...state, combat: { enemyId:"crypt-guardian", enemyName:"Runenwächter", description:"Test", hp:1, maxHp:1, armorClass:10, attackBonus:1, damageMin:1, damageMax:1, round:1 } };
  state = withRandom(0.99, () => performAction(state, "attack"));
  assert.equal(state.combat, null);
  assert.ok(state.flags.includes("crypt-guardian-defeated"));
  assert.ok(state.player.inventory.some((item) => item.id === "heart-of-the-ruins"));
  assert.ok(state.player.inventory.some((item) => item.id === "brother-pendant-fragment"));
  assert.ok(state.flags.includes("liva-brother-clue"));
  assert.equal(state.companions[0].trust, 22);
});

test("Der Runenwächter gibt bei einem Sieg ohne Liva keine Banditenquest-Belohnung", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "kryptakammer", combat: { enemyId:"crypt-guardian", enemyName:"Runenwächter", description:"Test", hp:1, maxHp:1, armorClass:10, attackBonus:1, damageMin:1, damageMax:1, round:1 } };
  state = withRandom(0.99, () => performAction(state, "attack"));
  assert.ok(state.flags.includes("crypt-guardian-defeated"));
  assert.equal(state.flags.includes("bandit-defeated"), false);
  assert.equal(state.player.coins, 25);
});


test("Handel: Heiltrank und Reisebrot können gekauft werden", () => {
  let state = createNewGame(createRogue());
  state = { ...state, player: { ...state.player, coins: 20 } };
  state = performAction(state, "talk:orin");
  state = performAction(state, "trade:orin");
  state = performAction(state, "buy:potion");
  assert.equal(state.player.coins, 8);
  assert.equal(state.player.inventory.find((item) => item.id === "healing-potion").quantity, 2);
  state = performAction(state, "buy:bread");
  assert.equal(state.player.coins, 5);
  assert.equal(state.player.inventory.find((item) => item.id === "bread").quantity, 4);
});

test("Handel: Kauf wird außerhalb des Großmarkts verweigert und bei zu wenig Münzen abgelehnt", () => {
  let state = createNewGame(createRogue());
  state = { ...state, locationId: "aurelion-schenke", player: { ...state.player, coins: 100 } };
  const away = performAction(state, "buy:iron-sword");
  assert.equal(away.player.coins, 100);
  assert.ok(!away.player.inventory.some((item) => item.id === "iron-sword"));
  state = { ...state, locationId: "aurelion-grossmarkt", hour: 12, player: { ...state.player, coins: 5 } };
  state = performAction(state, "talk:orin");
  state = performAction(state, "trade:orin");
  const poor = performAction(state, "buy:iron-sword");
  assert.equal(poor.player.coins, 5);
  assert.ok(!poor.player.inventory.some((item) => item.id === "iron-sword"));
});

test("Nicht-Kampfaktionen verändern Begleiter und Talente während eines Kampfes nicht", () => {
  const companion = {
    id: "liva", name: "Liva Dorn", role: "Waldläuferin", level: 1,
    hp: 18, maxHp: 18, attackBonus: 2, armorClass: 12,
    trust: 10, bond: 10, loyalty: 10, active: true,
    goal: "Ihren Bruder finden", memories: [], equipment: [],
  };
  let state = createNewGame(createRogue());
  state = {
    ...state,
    locationId: "kryptakammer",
    player: { ...state.player, level: 2, coins: 100 },
    skills: { blade: 2 },
    companions: [companion],
    activeCompanionId: "liva",
    combat: {
      enemyId: "crypt-guardian", enemyName: "Runenwächter", description: "Testkampf",
      hp: 20, maxHp: 20, armorClass: 14, attackBonus: 4, damageMin: 3, damageMax: 7, round: 1,
    },
  };
  const bonded = performAction(state, "companion:bond:liva");
  assert.equal(bonded.companions[0].bond, 10);
  assert.equal(bonded.companions[0].trust, 10);
  const toggled = performAction(state, "companion:toggle:liva");
  assert.equal(toggled.activeCompanionId, "liva");
  const learned = performAction(state, "learn:combat-training");
  assert.deepEqual(learned.talents ?? [], []);
  assert.equal(learned.player.coins, 100);
});


test("Schwierigkeitsgrade verändern gegnerische Trefferchance und Schaden", () => {
  function runAtDifficulty(difficulty) {
    let state = createNewGame(createRogue());
    state = {
      ...state,
      difficulty,
      player: {
        ...state.player,
        hp: 100,
        inventory: [...state.player.inventory.filter((item) => item.type !== "armor"), {
          id: "test-armor", name: "Testpanzer", description: "Test", type: "armor",
          quantity: 1, weight: 5, defenseBonus: 6, equipped: true,
        }],
      },
      combat: {
        enemyId: "test-enemy", enemyName: "Testgegner", description: "Test",
        hp: 500, maxHp: 500, armorClass: 30, attackBonus: 10,
        damageMin: 2, damageMax: 7, round: 1,
      },
    };
    return withRandom(0.5, () => performAction(state, "attack"));
  }
  const easy = runAtDifficulty("easy");
  const normal = runAtDifficulty("normal");
  const hard = runAtDifficulty("hard");
  const legendary = runAtDifficulty("legendary");
  assert.equal(easy.player.hp, 100);
  assert.equal(normal.player.hp, 95);
  assert.equal(hard.player.hp, 94);
  assert.equal(legendary.player.hp, 93);
});

test("Alte Spielstände erhalten beim Laden Normal-Schwierigkeit", () => {
  const legacy = createNewGame(createRogue());
  delete legacy.difficulty;
  const parsed = parseGameSave(JSON.stringify(legacy));
  assert.equal(parsed.difficulty, "normal");
});

test("Drei manuelle Speicherplätze lassen sich sichern, laden und einzeln löschen", () => {
  const previousWindow = global.window;
  const values = new Map();
  global.window = { localStorage: {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  } };
  try {
    const first = createNewGame(createRogue());
    first.day = 3;
    saveGameToSlot(1, first);
    const second = createNewGame(createCharacter("Zweite Figur", "Mensch", "Krieger", BASE_ATTRIBUTES));
    second.day = 8;
    saveGameToSlot(2, second);
    const summaries = listSaveSlots();
    assert.equal(summaries.length, 3);
    assert.equal(summaries[0].playerName, "Testheld");
    assert.equal(summaries[1].playerName, "Zweite Figur");
    assert.equal(summaries[2], null);
    assert.equal(loadGameFromSlot(1).day, 3);
    deleteGameSlot(1);
    assert.equal(loadGameFromSlot(1), null);
    assert.equal(loadGameFromSlot(2).day, 8);
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});


test("Questentscheidung: ehrliche Rückgabe und heimliche Verwertung haben unterschiedliche Folgen",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-gildenviertel",questStatus:"active",flags:["goods-found"],player:{...state.player,inventory:[...state.player.inventory,{id:"missing-goods",name:"Kiste",description:"Test",type:"quest",quantity:1,weight:4}]}};
 const honest=performAction(state,"quest:delivery:return");assert.ok(honest.flags.includes("delivery-returned"));assert.equal(honest.player.coins,state.player.coins+40);assert.equal(honest.factionReputation.merchants,2);
 const selfish=performAction(state,"quest:delivery:keep");assert.ok(selfish.flags.includes("delivery-kept"));assert.equal(selfish.player.coins,state.player.coins+18);assert.equal(selfish.factionReputation.merchants,-5);
});
test("Dynamische Tagesroutinen verschieben NPCs zwischen Aurelioner Orten",()=>{
 const {getNpcLocation,getMarketPrice,getWorldEvent,getWorldSimulationSnapshot}=require("../.test-build/world-systems.js");assert.equal(getNpcLocation("liva",9),"aurelion-schenke");assert.equal(getNpcLocation("liva",14),"aurelion-grossmarkt");assert.equal(getNpcLocation("liva",19),"aurelion-schenke");
 const state={day:6,hour:12,factionReputation:{merchants:10}};assert.ok(getMarketPrice(state,"bread",10)<10);assert.match(getWorldEvent(state).title,/Markttag/);assert.equal(getWorldSimulationSnapshot(state).marketDay,true);
});
test("Verwundender Schlag verursacht über Folgerunden Blutungsschaden",()=>{
 let state=createNewGame(createRogue());state={...state,player:{...state.player,mana:10},combat:{enemyId:"test",enemyName:"Testgegner",description:"Test",hp:40,maxHp:40,armorClass:1,attackBonus:0,damageMin:1,damageMax:1,round:1}};
 state=withRandom(.99,()=>performAction(state,"combat:bleeding-strike"));assert.ok(state.logs.some((entry)=>/Blutung verursacht 2 Schaden/.test(entry.text)));assert.equal(state.combat.effects[0].turns,1);
});
test("Reparatur und Runenverzauberung verändern Ausrüstung nur am richtigen Ort",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-werkstatt",player:{...state.player,coins:100,inventory:[...state.player.inventory,{id:"test-blade",name:"Testklinge",description:"Test",type:"weapon",quantity:1,weight:2,attackBonus:2,equipped:true,durability:50,maxDurability:100}]}};
 state=performAction(state,"repair:test-blade");assert.equal(state.player.inventory.find((item)=>item.id==="test-blade").durability,100);
 state={...state,locationId:"aurelion-akademie",player:{...state.player,inventory:[...state.player.inventory,{id:"runensplitter",name:"Runensplitter",description:"Test",type:"misc",quantity:1,weight:.1}]}};
 state=performAction(state,"enchant:test-blade");assert.equal(state.player.inventory.find((item)=>item.id==="test-blade").attackBonus,3);assert.equal(state.player.inventory.find((item)=>item.id==="test-blade").enchanted,true);
});


test("NPC-Gespräche speichern Begegnungen und erhöhen die Beziehung",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke"};state=performAction(state,"talk:liva");
 assert.equal(state.npcRelations.liva,1);assert.equal(state.npcMemories.liva.length,1);assert.match(state.npcMemories.liva[0],/Tag 1/);
});
test("Der dynamische Markttagspreis wird beim Kauf tatsächlich abgezogen",()=>{
 let state=createNewGame(createRogue());state={...state,day:6,hour:12,player:{...state.player,coins:100}};
 state=performAction(state,"talk:orin");state=performAction(state,"trade:orin");state=performAction(state,"buy:iron-sword");assert.equal(state.player.coins,68);assert.ok(state.player.inventory.some((item)=>item.id==="iron-sword"));
});


test("Runenecho schaltet eine verborgene Akademie-Aufgabe frei und belohnt ihre Lösung",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-akademie",hour:10,player:{...state.player,inventory:[...state.player.inventory,{id:"runensplitter",name:"Runensplitter",description:"Test",type:"misc",quantity:1,weight:.1}]}};
 state=performAction(state,"talk:elian");assert.equal(state.sideQuests["academy-echo"],"active");
 state=withRandom(.99,()=>performAction(state,"quest:academy:decode"));assert.equal(state.sideQuests["academy-echo"],"complete");assert.ok(state.flags.includes("academy-echo-complete"));assert.ok(state.player.inventory.some((item)=>item.id==="echo-crystal"));assert.equal(state.factionReputation.academy,3);
});


test("Gruppe: Liva und Kael können gemeinsam rekrutiert und aktiviert werden",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke",hour:19,flags:["liva-met","kael-met"],player:{...state.player,coins:100}};
 state=performAction(state,"recruit:liva");state=performAction(state,"recruit:kael");
 assert.equal(state.companions.length,2);assert.deepEqual(state.activeCompanionIds,["liva","kael"]);assert.equal(state.companions.filter((companion)=>companion.active).length,2);
 state=performAction(state,"companion:toggle:liva");assert.deepEqual(state.activeCompanionIds,["kael"]);assert.equal(state.activeCompanionId,"kael");
 state={...state,locationId:"aurelion-gildenviertel"};state=performAction(state,"companion:train:kael");assert.equal(state.companions.find((companion)=>companion.id==="kael").level,2);
});
test("Zwei aktive Begleiter greifen nach einem Spielerzug beide ein",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke",hour:19,flags:["liva-met","kael-met"]};
 state=performAction(state,"recruit:liva");state=performAction(state,"recruit:kael");
 state={...state,combat:{enemyId:"test",enemyName:"Testgegner",description:"Test",hp:180,maxHp:180,armorClass:1,attackBonus:0,damageMin:1,damageMax:1,round:1}};
 state=withRandom(.99,()=>performAction(state,"attack"));
 assert.ok(state.logs.some((entry)=>entry.text.includes("Liva Dorn greift ein")));
 assert.ok(state.logs.some((entry)=>entry.text.includes("Kael Varr greift ein")));
});


test("Begleiter können eigene Ausrüstung aus dem Rucksack anlegen und ablegen",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke",hour:19,flags:["liva-met"],player:{...state.player,inventory:[...state.player.inventory,{id:"companion-sword",name:"Gefährtenklinge",description:"Test",type:"weapon",quantity:1,weight:2,attackBonus:4}]}};
 state=performAction(state,"recruit:liva");state=performAction(state,"companion:equip:liva:companion-sword");
 assert.ok(state.companions[0].equippedItems.some((item)=>item.id==="companion-sword"));assert.ok(!state.player.inventory.some((item)=>item.id==="companion-sword"));
 state=performAction(state,"companion:unequip:liva:companion-sword");assert.ok(state.player.inventory.some((item)=>item.id==="companion-sword"));
});
test("Begleiter-Spezialangriff wird über die Engine aufgelöst",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke",hour:19,flags:["liva-met"]};state=performAction(state,"recruit:liva");
 state={...state,combat:{enemyId:"test",enemyName:"Testgegner",description:"Test",hp:100,maxHp:100,armorClass:1,attackBonus:0,damageMin:1,damageMax:1,round:1}};
 state=withRandom(.99,()=>performAction(state,"companion:ability:liva:strike"));assert.ok(state.logs.some((entry)=>entry.text.includes("Präzisionsschuss")));assert.ok(state.combat.hp<100);
});
test("Begleiter können außerhalb ihrer Anwesenheitszeiten nicht rekrutiert werden",()=>{
 let state=createNewGame(createRogue());state={...state,locationId:"aurelion-schenke",hour:15,flags:["liva-met","kael-met"]};
 state=performAction(state,"recruit:liva");assert.equal(state.companions.length,0);
 state=performAction(state,"recruit:kael");assert.equal(state.companions.length,0);
});


test("Handel ist an Orins Gespräch, Anwesenheit und offene Sitzung gebunden",()=>{
 let state=createNewGame(createRogue());state={...state,player:{...state.player,coins:100}};
 const beforeTalk=performAction(state,"trade:orin");assert.equal(beforeTalk.tradeSessionNpcId,undefined);assert.equal(beforeTalk.player.coins,100);
 const directBuy=performAction(state,"buy:iron-sword");assert.equal(directBuy.player.coins,100);assert.ok(!directBuy.player.inventory.some((item)=>item.id==="iron-sword"));
 state=performAction(state,"talk:orin");assert.ok(state.flags.includes("orin-spoken"));
 state=performAction(state,"trade:orin");assert.equal(state.tradeSessionNpcId,"orin");
 state=performAction(state,"trade:close");assert.equal(state.tradeSessionNpcId,null);
 const closedBuy=performAction(state,"buy:iron-sword");assert.equal(closedBuy.player.coins,100);
});
test("Orins Handel schließt, wenn er nicht mehr am Markt anwesend ist",()=>{
 let state=createNewGame(createRogue());state=performAction(state,"talk:orin");state=performAction(state,"trade:orin");
 const breadBefore=state.player.inventory.find((item)=>item.id==="bread")?.quantity??0;
 state={...state,hour:20};const result=performAction(state,"buy:bread");
 assert.equal(result.tradeSessionNpcId,null);assert.equal(result.player.inventory.find((item)=>item.id==="bread")?.quantity??0,breadBefore);
});
