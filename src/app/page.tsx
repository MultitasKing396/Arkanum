"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ATTRIBUTE_LABELS, BASE_ATTRIBUTES, CLASS_DESCRIPTIONS, POINT_BUDGET, RACE_DESCRIPTIONS, adjustAttribute, createCharacter, pointBuyCost } from "@/game/character";
import { LOCATIONS, NPCS } from "@/game/content";
import { availableActions, createNewGame, getReachableLocations, performAction } from "@/game/engine";
import { deleteDeveloperSave, deleteGameSlot, deleteSave, listSaveSlots, loadDeveloperGame, loadGame, loadGameFromSlot, parseGameSave, saveDeveloperGame, saveGame, saveGameToSlot, type SaveSlotSummary } from "@/game/storage";
import type { Attributes, ClassOrigin, Difficulty, GameState, LocationId, Race } from "@/game/types";
import { FACTIONS, RECIPES, SKILLS, TALENTS } from "@/game/systems";
import { getMarketPrice, getWorldEvent, getNpcLocation } from "@/game/world-systems";

type Tab = "Abenteuer" | "Charakter" | "Inventar" | "Quests" | "Begleiter" | "Talente" | "Fraktionen" | "Handwerk" | "Erkundung" | "Weltkarte" | "Umgebung" | "Chronik" | "Einstellungen";
type MainSection = "Welt" | "Inventar" | "Spielen" | "Gruppe" | "Charakter";
const SECTION_TABS: Record<MainSection, Tab[]> = {
  Welt: ["Weltkarte", "Umgebung", "Erkundung", "Quests", "Chronik", "Fraktionen"],
  Inventar: ["Inventar", "Handwerk"],
  Spielen: ["Abenteuer"],
  Gruppe: ["Begleiter"],
  Charakter: ["Charakter", "Talente"],
};
const NAV_ITEMS: { id: MainSection; label: string }[] = [
  { id: "Welt", label: "Welt" },
  { id: "Inventar", label: "Inventar" },
  { id: "Spielen", label: "Spielen" },
  { id: "Gruppe", label: "Gruppe" },
  { id: "Charakter", label: "Charakter" },
];
function sectionForTab(tab: Tab): MainSection | null {
  return (Object.keys(SECTION_TABS) as MainSection[]).find((section) => SECTION_TABS[section].includes(tab)) ?? null;
}
function NavigationIcon({ name }: { name: MainSection }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.65, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "Welt") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M4.5 15h15M12 3c2.4 2.4 3.5 5.4 3.5 9s-1.1 6.6-3.5 9c-2.4-2.4-3.5-5.4-3.5-9S9.6 5.4 12 3Z"/></svg>;
  if (name === "Spielen") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7a2 2 0 0 1-2-2V4.5Z"/><path d="M5 17.5c0-1.1.9-2 2-2h12M9 8h6M9 11h6"/></svg>;
  if (name === "Charakter") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="8" r="3.3"/><path d="M5.2 20c.5-3.6 2.8-5.5 6.8-5.5s6.3 1.9 6.8 5.5M4 4.5l2-2M20 4.5l-2-2"/></svg>;
  if (name === "Inventar") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 8.5h16l-1.2 12H5.2L4 8.5Z"/><path d="M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5M9 13h6"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="9" cy="8" r="3"/><path d="M3 20c.2-3.3 2.2-5 6-5s5.8 1.7 6 5M17 5.5a3 3 0 0 1 0 5.8M17 15c2.4.3 3.7 1.9 4 5"/></svg>;
}
const SCENE_ARTWORK: Record<LocationId, string> = {
  "aurelion-grossmarkt": "./art/scene-market.svg",
  "aurelion-gildenviertel": "./art/scene-guild.svg",
  "aurelion-schenke": "./art/scene-inn.webp",
  "aurelion-stadttor": "./art/scene-gate.svg",
  "aurelion-akademie": "./art/scene-academy.svg",
  "aurelion-werkstatt": "./art/scene-forge.svg",
  "aurelion-rathaus": "./art/scene-rathaus.svg",
  "aurelion-tempel": "./art/scene-temple.svg",
  banditenlager: "./art/scene-bandit.svg",
  waldpfad: "./art/emerald-wilds.svg",
  ruinenpforte: "./art/sunken-ruins.svg",
  ruinenhalle: "./art/sunken-ruins.svg",
  kryptakammer: "./art/sunken-ruins.svg",
};

const PORTRAIT_POSITION: Record<string, string> = {
  mara: "0% 0%",
  orin: "50% 0%",
  seren: "100% 0%",
  liva: "0% 50%",
  kael: "50% 50%",
  bruna: "100% 50%",
  elian: "0% 100%",
  celene: "50% 100%",
  ava: "100% 100%",
};

function portraitStyle(id: string) {
  return {
    backgroundImage: "url('./art/npc-portraits-atlas.webp')",
    backgroundPosition: PORTRAIT_POSITION[id] ?? "0% 0%",
  };
}


function CharacterIllustration({ race, classOrigin, weapon, armor }: { race: Race; classOrigin: ClassOrigin; weapon?: string; armor?: string }) {
  const skin = race === "Ork" ? "#78916a" : race === "Zwerg" ? "#c58d68" : race === "Elf" ? "#e1c49c" : "#c99b79";
  const hair = race === "Elf" ? "#b9c9b0" : race === "Zwerg" ? "#a65b38" : race === "Ork" ? "#25251f" : "#493329";
  const cloth = classOrigin === "Magier" ? "#344b72" : classOrigin === "Kleriker" ? "#9a8256" : classOrigin === "Schurke" ? "#34483e" : classOrigin === "Waldläufer" ? "#526044" : classOrigin === "Barde" ? "#713f43" : "#55504a";
  const isCaster = classOrigin === "Magier" || classOrigin === "Kleriker" || classOrigin === "Barde";
  const isRogue = classOrigin === "Schurke" || classOrigin === "Waldläufer";
  return <svg className="hero-illustration" viewBox="0 0 720 900" role="img" aria-label={`Illustration eines ${race}-${classOrigin} mit ${weapon ?? "unbewaffneter Hand"} und ${armor ?? "Reisekleidung"}`}>
    <defs>
      <linearGradient id="hero-bg" x2="0" y2="1"><stop stopColor="#65533a"/><stop offset=".48" stopColor="#29251f"/><stop offset="1" stopColor="#111210"/></linearGradient>
      <radialGradient id="hero-light"><stop stopColor="#e0bd79" stopOpacity=".72"/><stop offset="1" stopColor="#c39b5c" stopOpacity="0"/></radialGradient>
      <linearGradient id="hero-metal" x2="1" y2="1"><stop stopColor="#eee0bf"/><stop offset=".42" stopColor="#8c806a"/><stop offset="1" stopColor="#34363a"/></linearGradient>
      <linearGradient id="hero-cloth" x2="1" y2="1"><stop stopColor={cloth}/><stop offset="1" stopColor="#171a1b"/></linearGradient>
      <linearGradient id="hero-gold" x2="0" y2="1"><stop stopColor="#f4dda1"/><stop offset="1" stopColor="#916c35"/></linearGradient>
      <filter id="hero-shadow"><feGaussianBlur stdDeviation="13"/></filter>
    </defs>
    <rect width="720" height="900" fill="url(#hero-bg)"/>
    <circle cx="360" cy="320" r="290" fill="url(#hero-light)"/>
    <path d="M0 620 120 530 210 590 310 500 430 590 540 500 720 620V900H0Z" fill="#171a18"/>
    <path d="M70 900 135 740 185 640 250 570 360 535 470 570 535 640 585 740 650 900Z" fill="#090a0a" opacity=".55" filter="url(#hero-shadow)"/>
    <path d="M210 900q4-190 76-285l-24-91 98-65 98 65-24 91q72 95 76 285Z" fill="url(#hero-cloth)" stroke="#a98a54" strokeWidth="5"/>
    <path d="m260 558 100-72 100 72-36 190H296Z" fill="url(#hero-metal)" stroke="#c3a36a" strokeWidth="5"/>
    <path d="m285 568 75-53 75 53-25 145h-100Z" fill="#25292d" stroke="#b6955d" strokeWidth="3"/>
    <path d="M292 594 360 535l68 59-20 45h-96Z" fill={isCaster ? cloth : "#4b4439"} stroke="#d0b477" strokeWidth="3"/>
    <path d="M324 470q-16-30-10-89 5-64 46-68 41 4 46 68 6 59-10 89l-26 35h-20Z" fill={skin} stroke="#382a20" strokeWidth="7"/>
    <path d={race === "Elf" ? "M311 365 270 331 306 394M409 365 450 331 414 394" : "M309 363q-18-60 12-91 39-35 78 0 31 31 12 91l-18-23h-66Z"} fill={hair} stroke="#2b211b" strokeWidth="8"/>
    {race === "Zwerg" && <path d="M317 421q43 38 86 0l-9 68-34 25-34-25Z" fill={hair} stroke="#56372b" strokeWidth="4"/>}
    {race === "Ork" && <><path d="m320 444-13 30 18-8m75-22 13 30-18-8" fill={skin} stroke="#4d6048" strokeWidth="4"/><path d="m330 456 10 3m40-3 10-3" stroke="#29251d" strokeWidth="8" strokeLinecap="round"/></>}
    <path d="M326 405h22m24 0h22" stroke="#211d1a" strokeWidth="8" strokeLinecap="round"/>
    <path d="m350 448 10 6 10-6" fill="none" stroke="#684537" strokeWidth="4"/>
    <path d="M292 573 190 735l-37 18 20 34 61-16 112-151M428 573l102 162 37 18-20 34-61-16-112-151" fill="url(#hero-metal)" stroke="#aa8d59" strokeWidth="7"/>
    <path d="M175 770q-25 26-8 61l43 5 24-37-22-37Z M553 770q25 26 8 61l-43 5-24-37 22-37Z" fill={skin} stroke="#3d3027" strokeWidth="5"/>
    <path d="M290 715h140l-8 185H298Z" fill="#191a1c" stroke="#8c7046" strokeWidth="5"/>
    <path d="M360 515v192m-35-137h70" stroke="url(#hero-gold)" strokeWidth="8"/>
    <path d="M255 585 360 650l105-65M280 700l80 42 80-42" fill="none" stroke="#d0b477" strokeWidth="4" opacity=".8"/>
    {isCaster ? <><path d="M535 220 568 746" stroke="url(#hero-metal)" strokeWidth="15" strokeLinecap="round"/><path d="m535 210 30-44 30 44-30 40Z" fill="#c6a5e5" stroke="#e8d5a5" strokeWidth="5"/><circle cx="565" cy="206" r="48" fill="#9b82d4" opacity=".13"/></> : <><path d="M530 220 610 742" stroke="url(#hero-metal)" strokeWidth="15" strokeLinecap="round"/><path d="m515 233 16-52 18 48Z" fill="#e1d3b6"/><path d="M505 742h65" stroke="url(#hero-gold)" strokeWidth="14" strokeLinecap="round"/></>}
    {isRogue && <path d="m235 610-70 118m320-118 70 118" stroke="#9eaa8b" strokeWidth="9" opacity=".8"/>}
    <path d="M360 555v120" stroke="url(#hero-gold)" strokeWidth="3" opacity=".75"/>
    <path d="M80 820h560" stroke="#c5a36b" strokeOpacity=".35"/>
    <text x="360" y="858" textAnchor="middle" fill="#ddc58f" fontFamily="Georgia,serif" fontSize="18" letterSpacing="5">{race.toLocaleUpperCase("de-DE")} · {classOrigin.toLocaleUpperCase("de-DE")}</text>
  </svg>;
}

const RACES: Race[] = ["Mensch", "Elf", "Zwerg", "Ork"];
const CLASSES: ClassOrigin[] = ["Krieger", "Schurke", "Magier", "Waldläufer", "Kleriker", "Barde"];
const TALENT_PATHS = [
  { id: "blade", title: "Pfad der Klinge", subtitle: "Disziplin, Präzision und Kampfkunst.", skill: "blade", emblem: "I" },
  { id: "medicine", title: "Pfad der Heilkunst", subtitle: "Fürsorge, Widerstandskraft und Schutz.", skill: "medicine", emblem: "II" },
  { id: "arcana", title: "Pfad des Arkanen", subtitle: "Magische Konzentration und verborgenes Wissen.", skill: "arcana", emblem: "III" },
] as const;
const fmtTime = (hour: number, minute: number) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

function createDeveloperGame(): GameState {
  const base: Attributes = { strength: 13, dexterity: 13, constitution: 12, intelligence: 13, wisdom: 12, charisma: 12 };
  const character = createCharacter("Der Seraphim", "Elf", "Kleriker", base);
  character.level = 100;
  character.xp = 999999;
  character.attributes = { strength: 50, dexterity: 50, constitution: 50, intelligence: 50, wisdom: 50, charisma: 50 };
  character.maxHp = 9999;
  character.hp = 9999;
  character.maxMana = 9999;
  character.mana = 9999;
  character.coins = 999999;
  character.inventory = [
    { id: "dev-steel-sword", name: "Meisterklinge", description: "Eine himmlische Klinge, geschmiedet aus Licht. Angriff +99.", type: "weapon", quantity: 1, weight: 2.2, value: 99999, attackBonus: 99, equipped: true },
    { id: "dev-arcane-staff", name: "Runenstab", description: "Ein mächtiger Stab für Ausrüstungstests. Angriff +4.", type: "weapon", quantity: 1, weight: 1.8, value: 220, attackBonus: 4 },
    { id: "dev-dragon-armor", name: "Drachenplattenrüstung", description: "Strahlende Seraphim-Rüstung. Verteidigung +99.", type: "armor", quantity: 1, weight: 12, value: 99999, defenseBonus: 99, equipped: true },
    { id: "dev-leather-armor", name: "Gehärteter Lederharnisch", description: "Alternative Rüstung. Verteidigung +2.", type: "armor", quantity: 1, weight: 4, value: 120, defenseBonus: 2 },
    { id: "dev-potions", name: "Heiltrank", description: "Stellt 8 Lebenspunkte wieder her.", type: "consumable", quantity: 20, weight: 0.5, value: 8, heal: 8 },
    { id: "dev-bread", name: "Reiseproviant", description: "Stellt bei Verwendung 2 LP wieder her.", type: "consumable", quantity: 20, weight: 0.3, value: 2, heal: 2 },
    { id: "dev-gem", name: "Unbekannter Runenkristall", description: "Ein Testgegenstand für Inventar- und Beschreibungsansichten.", type: "misc", quantity: 3, weight: 0.2, value: 75 },
  ];
  const game = createNewGame(character);
  return {
    ...game,
    day: 7,
    hour: 10,
    flags: ["quest-delivery-active", "heard-road-rumor"],
    questStatus: "active",
    logs: [
      ...game.logs,
      { id: "dev-welcome", day: 7, hour: 10, minute: 0, text: "Der Seraphim ist erwacht. Dieses einzigartige himmlische Wesen trägt die Macht eines Entwicklers in sich und dient ausschließlich zum Testen der Welt.", kind: "system" },
    ],
  };
}

type ItemRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
function ItemGlyph({type}:{type:"weapon"|"armor"|"consumable"|"quest"|"misc"}){
 const base={fill:"none",stroke:"currentColor",strokeWidth:1.55,strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 if(type==="weapon")return <svg viewBox="0 0 64 64" aria-hidden="true" {...base}><path d="m18 46 28-28 7 7-28 28-7-7Z"/><path d="m39 18 7-7 7 7-7 7M14 50l-5 5m13-16 7 7M32 32l7 7"/></svg>;
 if(type==="armor")return <svg viewBox="0 0 64 64" aria-hidden="true" {...base}><path d="M32 7 52 15v15c0 13-8 22-20 28C20 52 12 43 12 30V15L32 7Z"/><path d="m21 22 11-5 11 5v9c0 8-4 14-11 19-7-5-11-11-11-19v-9Z"/></svg>;
 if(type==="consumable")return <svg viewBox="0 0 64 64" aria-hidden="true" {...base}><path d="M25 8h14v9l6 7v27a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V24l6-7V8Z"/><path d="M25 17h14M19 36c8-5 18 5 26 0M26 44h12"/></svg>;
 if(type==="quest")return <svg viewBox="0 0 64 64" aria-hidden="true" {...base}><path d="M17 10h30v44l-15-8-15 8V10Z"/><path d="M24 22h16M24 30h16M24 38h9"/></svg>;
 return <svg viewBox="0 0 64 64" aria-hidden="true" {...base}><path d="m32 7 22 15-8 27-14 8-14-8-8-27L32 7Z"/><path d="m32 7 0 50M10 22l44 0M18 49l28-27"/></svg>;
}
const ORIN_STOCK = [
 {id:"potion",name:"Heiltrank",description:"Stellt 8 Lebenspunkte wieder her.",basePrice:12,itemId:"healing-potion",detail:"Verbrauchsgegenstand"},
 {id:"bread",name:"Reisebrot ×2",description:"Zwei Brote. Jedes stellt 2 Lebenspunkte wieder her.",basePrice:3,itemId:"bread",detail:"Verbrauchsgegenstand"},
 {id:"iron-sword",name:"Stahlschwert",description:"Eine gut ausbalancierte Klinge mit Angriff +3.",basePrice:36,itemId:"iron-sword",detail:"Waffe"},
 {id:"leather-armor",name:"Lederharnisch",description:"Gehärtetes Leder mit Verteidigung +2.",basePrice:30,itemId:"leather-armor",detail:"Rüstung"},
] as const;
const RARITY_META:Record<ItemRarity,{label:string;className:string}>={common:{label:"Gewöhnlich",className:"common"},uncommon:{label:"Ungewöhnlich",className:"uncommon"},rare:{label:"Selten",className:"rare"},epic:{label:"Episch",className:"epic"},legendary:{label:"Legendär",className:"legendary"},mythic:{label:"Mythisch",className:"mythic"}};
function rarityMeta(rarity:ItemRarity="common"){return RARITY_META[rarity];}

export default function Home() {
  const [game, setGame] = useState<GameState | null>(null);
  const [gameMode, setGameMode] = useState<"normal" | "developer">("normal");
  const [showStartMenu, setShowStartMenu] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<Tab>("Abenteuer");
  const [freeText, setFreeText] = useState("");
  const [characterName, setCharacterName] = useState("");
  const [race, setRace] = useState<Race>("Mensch");
  const [classOrigin, setClassOrigin] = useState<ClassOrigin>("Krieger");
  const [attributes, setAttributes] = useState<Attributes>(BASE_ATTRIBUTES);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [inventoryFilter, setInventoryFilter] = useState<"Alle" | "Waffen" | "Rüstungen" | "Verbrauch" | "Quest">("Alle");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [mapLevel, setMapLevel] = useState<"welt" | "region" | "ort">("welt");
  const [mapRegion, setMapRegion] = useState<"stadt" | "wald">("stadt");
  const [selectedMapLocation, setSelectedMapLocation] = useState<LocationId | null>(null);
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [saveSlots, setSaveSlots] = useState<(SaveSlotSummary | null)[]>([null, null, null]);

  useEffect(() => { setGame(loadGame()); setSaveSlots(listSaveSlots()); setHydrated(true); }, []);
  useEffect(() => { if (hydrated && game) { if (gameMode === "developer") saveDeveloperGame(game); else saveGame(game); } }, [game, hydrated, gameMode]);
  useEffect(() => {
    if (!game?.tradeSessionNpcId) return;
    if (game.tradeSessionNpcId==="orin" && (game.locationId!=="aurelion-grossmarkt" || getNpcLocation("orin",game.hour)!==game.locationId)) {
      setGame((current)=>current?{...current,tradeSessionNpcId:null}:current);
    }
  },[game?.tradeSessionNpcId,game?.locationId,game?.hour]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Offline caching is a progressive enhancement; the game also works without it.
      });
    }
  }, []);

  const cost = pointBuyCost(attributes);
  const actions = useMemo(() => game ? availableActions(game) : [], [game]);
  const location = game ? LOCATIONS[game.locationId] : null;
  const nearbyNpcs = useMemo(() => game ? NPCS.filter((npc) => getNpcLocation(npc.id, game.hour) === game.locationId) : [], [game]);
  const reachableLocations = useMemo(() => new Set(game ? [game.locationId, ...getReachableLocations(game)] : []), [game]);

  function openDeveloperMode() {
    const savedDeveloper = loadDeveloperGame();
    const developerGame = savedDeveloper?.player?.name === "Der Seraphim" && savedDeveloper.player.race === "Elf" ? savedDeveloper : createDeveloperGame();
    saveDeveloperGame(developerGame);
    setGame(developerGame);
    setGameMode("developer");
    setTab("Abenteuer");
    setShowStartMenu(false);
  }
  function startAdventure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!characterName.trim() || cost > POINT_BUDGET) return;
    setGame(createNewGame(createCharacter(characterName, race, classOrigin, attributes)));
    setGameMode("normal"); setShowStartMenu(false); setTab("Abenteuer");
  }
  function act(command: string) {
    if (game) setGame(performAction(game, command));
  }
  function submitFreeAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (freeText.trim()) { act(freeText); setFreeText(""); }
  }
  function resetAdventure() {
    if (gameMode === "developer") deleteDeveloperSave(); else deleteSave(); setGame(null); setGameMode("normal"); setShowStartMenu(false); setTab("Abenteuer"); setShowResetConfirm(false); setSaveNotice(null);
    setCharacterName(""); setRace("Mensch"); setClassOrigin("Krieger"); setAttributes(BASE_ATTRIBUTES);
  }
  function exportSave() {
    if (!game) return;
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = game.player.name.normalize("NFKD").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 30) || "Charakter";
    anchor.href = url; anchor.download = `arkanum-${safeName}.json`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaveNotice("Sicherung erstellt. Bewahre die JSON-Datei an einem sicheren Ort auf.");
  }
  function saveManualSlot(slot: number) {
    if (!game) return;
    try {
      saveGameToSlot(slot, game);
      setSaveSlots(listSaveSlots());
      setSaveNotice(`Speicherplatz ${slot} wurde gesichert.`);
    } catch {
      setSaveNotice("Der Speicherplatz konnte nicht gesichert werden. Prüfe den freien Gerätespeicher.");
    }
  }
  function loadManualSlot(slot: number) {
    const restored = loadGameFromSlot(slot);
    if (!restored) {
      setSaveNotice("Dieser Speicherplatz enthält keinen gültigen Spielstand mehr.");
      return;
    }
    setGame(restored);
    setGameMode("normal");
    setShowStartMenu(false);
    setTab("Abenteuer");
    setSaveNotice(`Speicherplatz ${slot} wurde geladen.`);
  }
  function removeManualSlot(slot: number) {
    deleteGameSlot(slot);
    setSaveSlots(listSaveSlots());
    setSaveNotice(`Speicherplatz ${slot} wurde gelöscht.`);
  }
  function importSave(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = parseGameSave(String(reader.result ?? ""));
        setGame(restored); setGameMode("normal"); setShowStartMenu(false); setTab("Abenteuer");
        setSaveNotice("Spielstand erfolgreich wiederhergestellt.");
      } catch {
        setSaveNotice("Import fehlgeschlagen: Die Datei ist kein gültiger Arkanum-Spielstand.");
      }
    };
    reader.onerror = () => setSaveNotice("Die Sicherungsdatei konnte nicht gelesen werden.");
    reader.readAsText(file);
  }

  if (!hydrated) return <main className="app-shell"><div className="maker"><h1>✦ ARKANUM</h1><p>Die Welt wird vorbereitet …</p></div></main>;

  if (showStartMenu) return <main className="app-shell start-shell">
    <section className="start-menu">
      <div className="start-menu-backdrop" aria-hidden="true"><img src="./art/aurelion-dusk.svg" alt=""/></div>
      <div className="start-menu-vignette" aria-hidden="true"/>
      <div className="start-menu-content">
        <div className="start-menu-brand">
          <span className="start-brand-crest" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M32 4 38 24 58 32 38 40 32 60 26 40 6 32 26 24Z"/><circle cx="32" cy="32" r="7"/><path d="M32 1v62M1 32h62"/></svg></span>
          <div><h1>ARKANUM</h1><p>KÖNIGREICH ARTEMIS</p></div>
        </div>
        <div className="start-menu-heading"><span>DEIN ABENTEUER BEGINNT</span><h2>Das Königreich wartet.</h2><p>Eine Welt voller alter Mächte, vergessener Orte und Geschichten, die auf dich warten.</p></div>
        <div className="start-menu-actions">
          {game && <button className="start-action start-action-primary" onClick={() => setShowStartMenu(false)}><span className="start-action-icon"><svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7Z"/></svg></span><span><strong>Abenteuer fortsetzen</strong><small>{game.player.name} · Stufe {game.player.level} · {LOCATIONS[game.locationId].name}</small></span><span className="start-action-arrow">›</span></button>}
          <button className="start-action" onClick={() => { setGame(loadGame()); setGameMode("normal"); setShowStartMenu(false); }}><span className="start-action-icon"><svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg></span><span><strong>Spielstand laden</strong><small>Dein reguläres Abenteuer fortsetzen</small></span><span className="start-action-arrow">›</span></button>
          <button className="start-action" onClick={() => { setGame(null); setGameMode("normal"); setShowStartMenu(false); }}><span className="start-action-icon"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg></span><span><strong>Neues Abenteuer</strong><small>Eine neue Figur erschaffen</small></span><span className="start-action-arrow">›</span></button>
          <button className="start-action start-action-developer" onClick={openDeveloperMode}><span className="start-action-icon"><svg viewBox="0 0 24 24"><path d="M12 2 15 8l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/></svg></span><span><strong>Entwicklermodus</strong><small>Separater Testspielstand · Der Seraphim</small></span><span className="start-action-arrow">›</span></button>
        </div>
        <div className="start-menu-footer"><span>✦</span> VERSION 1.4 <i/> EIN ABENTEUER IM KÖNIGREICH ARTEMIS <span>✦</span></div>
      </div>
    </section>
  </main>;

  if (!game) return <main className="app-shell">
    <form className="maker character-creator" onSubmit={startAdventure}>
      <div className="creator-hero-art"><CharacterIllustration race={race} classOrigin={classOrigin} /></div>
      <div className="maker-heading"><div className="brand"><span className="brand-mark">✦</span> ARKANUM</div><h1>Dein Weg beginnt</h1><p>Erstelle deinen Charakter und betrete das Königreich Artemis.</p></div>
      <label className="field">Name deines Charakters<input value={characterName} onChange={(e) => setCharacterName(e.target.value)} maxLength={24} placeholder="Wie soll man dich nennen?" required /></label>
      <div className="creator-grid">
        <section><h2>Volk</h2>{RACES.map((choice) => <button type="button" key={choice} className={race === choice ? "choice selected" : "choice"} onClick={() => setRace(choice)}><strong>{choice}</strong><small>{RACE_DESCRIPTIONS[choice]}</small></button>)}</section>
        <section><h2>Klasse</h2>{CLASSES.map((choice) => <button type="button" key={choice} className={classOrigin === choice ? "choice selected" : "choice"} onClick={() => setClassOrigin(choice)}><strong>{choice}</strong><small>{CLASS_DESCRIPTIONS[choice]}</small></button>)}</section>
      </div>
      <section className="attribute-builder"><div className="section-head"><h2>Attribute verteilen</h2><span className="pill">{POINT_BUDGET - cost} / {POINT_BUDGET} Punkte frei</span></div>
        {(Object.keys(ATTRIBUTE_LABELS) as (keyof Attributes)[]).map((key) => <div className="attribute-row" key={key}><span>{ATTRIBUTE_LABELS[key]}</span><button type="button" onClick={() => setAttributes((old) => adjustAttribute(old, key, -1))} aria-label="Verringern">−</button><strong>{attributes[key]}</strong><button type="button" disabled={attributes[key] >= 15 || cost >= POINT_BUDGET} onClick={() => setAttributes((old) => adjustAttribute(old, key, 1))} aria-label="Erhöhen">+</button></div>)}
        <p className="hint">Alle Werte beginnen bei 8. Verteile bis zu 27 Punkte. Volks- und Klassenboni kommen danach hinzu.</p>
      </section>
      <button className="primary-button wide" type="submit" disabled={!characterName.trim() || cost > POINT_BUDGET}>Abenteuer beginnen</button>
    </form>
    <footer className="footer-note">KÖNIGREICH ARTEMIS · DIE WELT WARTET</footer>
  </main>;

  const player = game.player;
  const currentLocation = location!;
  const worldEvent = getWorldEvent(game);
  const latestLog = game.logs[game.logs.length - 1];
  const weight = player.inventory.reduce((sum, item) => sum + item.weight * item.quantity, 0);
  const questTitle = "Die verschwundene Lieferung";
  const skills = game.skills ?? {};
  const talents = game.talents ?? [];
  const companions = game.companions ?? [];
  const activeCompanions = companions.filter((companion) => companion.active);
  const discoveredLocations = new Set(game.discoveredLocations ?? ["aurelion-grossmarkt", "aurelion-gildenviertel", "aurelion-schenke", "aurelion-stadttor", "waldpfad", "banditenlager"]);
  const activeSection = sectionForTab(tab);
  const sectionTabs = activeSection ? SECTION_TABS[activeSection] : [];
  const sceneArtwork = SCENE_ARTWORK[game.locationId] ?? "./art/emerald-wilds.svg";
  const filteredItems = player.inventory.filter((item) => inventoryFilter === "Alle" || (inventoryFilter === "Waffen" && item.type === "weapon") || (inventoryFilter === "Rüstungen" && item.type === "armor") || (inventoryFilter === "Verbrauch" && item.type === "consumable") || (inventoryFilter === "Quest" && item.type === "quest"));
  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? null;
  const selectedNpc = NPCS.find((npc) => npc.id === selectedNpcId) ?? null;
  const tradeNpc = game.tradeSessionNpcId ? NPCS.find((npc) => npc.id === game.tradeSessionNpcId) ?? null : null;
  const selectedMapPlace = selectedMapLocation ? LOCATIONS[selectedMapLocation] : null;
  const mapPlaces = Object.entries(LOCATIONS).filter(([id]) => discoveredLocations.has(id as LocationId) || id === game.locationId).filter(([id]) => mapRegion === "stadt" ? id.startsWith("aurelion") : !id.startsWith("aurelion"));
  const equippedWeapon = player.inventory.find((item) => item.equipped && item.type === "weapon");
  const equippedArmor = player.inventory.find((item) => item.equipped && item.type === "armor");
  const attackValue = 2 + Math.floor((player.attributes[player.classOrigin === "Magier" ? "intelligence" : player.classOrigin === "Schurke" || player.classOrigin === "Waldläufer" ? "dexterity" : "strength"] - 10) / 2) + (equippedWeapon?.attackBonus ?? 0);
  const defenseValue = 10 + Math.floor((player.attributes.dexterity - 10) / 2) + (equippedArmor?.defenseBonus ?? 0);

  return <main className={tab === "Abenteuer" ? "app-shell immersive-shell" : "app-shell"}>
    {tab !== "Abenteuer" && <header className="topbar">
      <div className="location-brand">
        <span className="brand-mark">✦</span>
        <div><span className="top-kicker">KÖNIGREICH ARTEMIS</span><strong>{currentLocation.name}</strong></div>
      </div>
      <button className="icon-button" aria-label="Einstellungen öffnen" onClick={() => setTab(tab === "Einstellungen" ? "Abenteuer" : "Einstellungen")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1Z"/></svg>
      </button>
    </header>}

    {tab !== "Einstellungen" && tab !== "Abenteuer" && activeSection && <nav className="section-subnav" aria-label={`${activeSection} Unterbereiche`}>
      {sectionTabs.map((entry) => <button key={entry} className="subnav-item" aria-pressed={tab === entry} onClick={() => setTab(entry)}>{entry === "Weltkarte" ? "Karte" : entry === "Charakter" ? "Charakter" : entry === "Inventar" ? "Rucksack" : entry === "Begleiter" ? "Begleiter" : entry}</button>)}
    </nav>}

    {tab === "Abenteuer" && <section className={`immersive-game ${game.combat ? "in-combat" : ""}`}>
      <div className="immersive-scene">
        <div className="immersive-scene-art" style={{ backgroundImage: `url("${sceneArtwork}")` }} />
        <div className="immersive-scene-shade" />
        <div className="immersive-scene-heading">
          <span className="immersive-scene-kicker">{currentLocation.district} <i>·</i> TAG {game.day} <i>·</i> {fmtTime(game.hour, game.minute)}</span>
          <h1>{currentLocation.name}</h1>
          <p>{currentLocation.mood}</p>
        </div>
        <div className="immersive-scene-signature"><span>✦</span> KÖNIGREICH ARTEMIS</div>
        {gameMode === "developer" && <div className="developer-world-ribbon">✦ ENTWICKLERMODUS · HIMMLISCHER WÄCHTER</div>}
      </div>
      <div className="immersive-story">
        {game.combat && <div className="combat-panel combat-cinematic"><div className="combat-backdrop"><img src="./art/crypt-guardian.svg" alt="Ein mächtiger Gegner erhebt sich"/></div><div className="combat-heading"><span className="screen-eyebrow">GEFÄHRLICHE BEGEGNUNG</span><span className="tag danger">RUNDE {game.combat.round}</span></div><h2>{game.combat.enemyName}</h2><p>{game.combat.description}</p><div className="enemy-health-label"><span>GEGNERISCHE LEBENSKRAFT</span><strong>{game.combat.hp} / {game.combat.maxHp}</strong></div><div className="enemy-meter"><span style={{width:`${Math.max(0,game.combat.hp/game.combat.maxHp*100)}%`}}/></div>{(game.combat.effects??[]).length>0&&<div className="combat-effects">{game.combat.effects!.map((effect)=><span className="tag danger" key={effect.id}>{effect.name} · {effect.turns} Runden</span>)}</div>}<div className="combat-footer"><span>LEBEN {player.hp}/{player.maxHp}</span><span>{activeCompanions.length?activeCompanions.map((companion)=>companion.name).join(" + ")+" an deiner Seite":"Du kämpfst allein"}</span></div></div>}
        <div className="narration immersive-narration">
          <p>{currentLocation.description}</p>
          {game.locationId === "banditenlager" && game.flags.includes("goods-found") && <p>Du hast die Wache überlistet. Zwischen den Vorräten liegt die gesuchte Lieferkiste. Das Siegel der Händlergilde ist noch unversehrt.</p>}
        </div>
        <div className="action-heading"><span className="screen-eyebrow">DEIN NÄCHSTER SCHRITT</span><h2>Was möchtest du tun?</h2></div>
        <div className="action-grid immersive-actions">{actions.map((action) => <button key={action.id} className={`game-action ${action.variant ?? ""}`} disabled={action.disabled} onClick={() => act(action.command)}><strong>{action.label}</strong>{action.description && <small>{action.description}</small>}</button>)}</div>
        <details className="free-action-details">
          <summary>Eine eigene Handlung beschreiben</summary>
          <form className="free-action" onSubmit={submitFreeAction}><textarea rows={2} value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder="Was möchtest du versuchen? …" /><button className="primary-button" type="submit">Aktion ausführen</button></form>
        </details>
      </div>
    </section>}

    {tab === "Umgebung" && <section className="content-card environment-screen">
      <div className="screen-eyebrow">DEINE UMGEBUNG</div>
      <h1>{currentLocation.name}</h1>
      <p className="muted">{currentLocation.description}</p>
      <div className="environment-section"><div className="section-head"><h2>Personen in deiner Nähe</h2><span className="pill">{nearbyNpcs.length} anwesend</span></div>
        {nearbyNpcs.length ? nearbyNpcs.map((npc) => <div className="npc-row" key={npc.id}><div className="npc-avatar portrait-sprite" role="img" aria-label={`Porträt von ${npc.name}`} style={portraitStyle(npc.id)} /><div className="npc-meta"><strong>{npc.name}</strong><small>{npc.role}</small></div><button className="small-button" onClick={() => setSelectedNpcId(npc.id)}>Begegnen</button></div>) : <p className="empty-state">Im Moment ist niemand unmittelbar in deiner Nähe. Vielleicht findest du an einem anderen Ort jemanden.</p>}
      </div>
      <div className="environment-section"><h2>Aktueller Auftrag</h2>{game.questStatus === "not-started" ? <div className="quest-mini"><strong>Noch kein Auftrag</strong><p>Im Gildenhaus warten möglicherweise Arbeit und Hinweise auf dich.</p></div> : <div className="quest-mini"><span className="tag">{game.questStatus === "complete" ? "Abgeschlossen" : "Aktiv"}</span><strong>{questTitle}</strong><p>{game.questStatus === "complete" ? "Die Lieferung wurde zu Mara zurückgebracht." : game.flags.includes("goods-found") ? "Die Kiste ist gefunden. Bring sie zu Mara ins Gildenhaus." : "Finde heraus, was mit dem Händlerkarren auf dem Ostweg geschehen ist."}</p></div>}</div>
      <div className="environment-section"><h2>Was in der Welt geschieht</h2><div className="world-event-banner"><strong>{worldEvent.title}</strong><p>{worldEvent.description}</p></div>{latestLog && <div className="system-message">{latestLog.text}</div>}</div>
    </section>}

    {tab === "Charakter" && <section className="content-card character-screen"><div className="screen-eyebrow">DER HELD VON ARTEMIS</div>
 <div className="character-showcase"><div className={gameMode === "developer" ? "character-art-panel developer-character-art" : "character-art-panel"}>
   {gameMode === "developer" ? <img className="profile-artwork" src="./art/developer-guardian.webp" alt="Der Seraphim, himmlischer Wächter in weißgoldener Rüstung mit ausgebreiteten Flügeln" /> : player.race === "Elf" ? <img className="profile-artwork" src="./art/elf-hero.webp" alt="Dein elfischer Charakter in detailreicher Waldläuferausrüstung" /> : <CharacterIllustration race={player.race} classOrigin={player.classOrigin} weapon={equippedWeapon?.name} armor={equippedArmor?.name} />}
   {gameMode === "developer" && <span className="developer-profile-mark">✦ ENTWICKLERGESTALT · HIMMLISCHER WÄCHTER</span>}
   <span className="character-level">{gameMode === "developer" ? "STUFE ∞" : `STUFE ${player.level}`}</span>
 </div>
 <div className="character-overview"><div className="character-nameplate"><h1>{gameMode === "developer" ? "Der Seraphim" : player.name}</h1><p>{gameMode === "developer" ? "Himmlischer Wächter · Entwicklerklasse" : `${player.race} · ${player.classOrigin}`}</p><span className="character-origin">{gameMode === "developer" ? "Unbegrenztes Testwesen · Entwicklerprofil" : "Abenteurer des Königreichs Artemis"}</span></div>
 <div className="character-xp"><div><span>ERFAHRUNG</span><strong>{player.xp} / {player.level*100} XP</strong></div><div className="xp-track"><span style={{width:`${Math.min(100,player.xp/(player.level*100)*100)}%`}}/></div></div>
 <div className="character-combat-stats"><div><span>ANGRIFF</span><strong>{attackValue}</strong></div><div><span>VERTEIDIGUNG</span><strong>{defenseValue}</strong></div><div><span>GOLD</span><strong>{player.coins} M</strong></div></div></div></div>
 <div className="character-resource-row"><div className="resource-card health"><div><span>LEBENSPUNKTE</span><strong>{player.hp} / {player.maxHp}</strong></div><div className="resource-track"><span style={{width:`${Math.max(0,player.hp/player.maxHp*100)}%`}}/></div></div><div className="resource-card mana"><div><span>MANA</span><strong>{player.mana} / {player.maxMana}</strong></div><div className="resource-track"><span style={{width:`${player.maxMana?Math.max(0,player.mana/player.maxMana*100):0}%`}}/></div></div></div>
 <div className="character-lower-grid"><section className="character-subpanel"><div className="panel-title"><span>AUSRÜSTUNG</span><small>Aktuell getragen</small></div><div className="equipment-slots">{[{label:"Waffe",item:equippedWeapon,type:"weapon" as const},{label:"Rüstung",item:equippedArmor,type:"armor" as const}].map((slot)=><div className="equipment-slot" key={slot.label}><div className="equipment-slot-glyph"><ItemGlyph type={slot.type}/></div><div><span>{slot.label}</span><strong>{slot.item?.name??"Nicht ausgerüstet"}</strong><small>{slot.item?(slot.type==="weapon"?`Angriff +${slot.item.attackBonus??0}`:`Verteidigung +${slot.item.defenseBonus??0}`):"Wähle einen Gegenstand im Inventar."}</small></div><button className="text-action" onClick={()=>setTab("Inventar")}>Öffnen</button></div>)}</div></section>
 <section className="character-subpanel"><div className="panel-title"><span>ATTRIBUTE</span><small>Deine Stärken</small></div><div className="attribute-grid">{Object.entries(ATTRIBUTE_LABELS).map(([key,label])=><div className="attribute-stat" key={key}><span>{label}</span><strong>{player.attributes[key as keyof Attributes]}</strong><small>{Math.floor((player.attributes[key as keyof Attributes]-10)/2)>=0?"+":""}{Math.floor((player.attributes[key as keyof Attributes]-10)/2)} Mod.</small></div>)}</div></section></div>
 <p className="hint">Volks- und Klassenboni sind eingerechnet. Proben verwenden den jeweiligen Attributsmodifikator.</p></section>}
    {tab === "Inventar" && <section className="content-card inventory-screen"><div className="inventory-heading"><div><div className="screen-eyebrow">DEINE BESITZTÜMER</div><h1>Rucksack</h1><p className="muted">Dein Weg, deine Ausrüstung und alles, was du unterwegs gesammelt hast.</p></div><div className="inventory-weight"><strong>{weight.toFixed(1)} kg</strong><span>GESAMTGEWICHT</span></div></div>
 <div className="inventory-filters">{(["Alle","Waffen","Rüstungen","Verbrauch","Quest"] as const).map((filter)=><button key={filter} className="filter-chip" aria-pressed={inventoryFilter===filter} onClick={()=>setInventoryFilter(filter)}>{filter}</button>)}</div>
 <div className="inventory-layout"><div className="inventory-grid">{filteredItems.length?filteredItems.map((item)=><button key={item.id} className={selectedItem?.id===item.id?"inventory-item selected":"inventory-item"} onClick={()=>setSelectedItemId(item.id)} aria-pressed={selectedItem?.id===item.id}><span className="inventory-item-icon rarity-common"><ItemGlyph type={item.type}/>{item.quantity>1&&<small>{item.quantity}</small>}</span><strong>{item.name}</strong><span className="item-rarity common">Gewöhnlich</span>{item.equipped&&<span className="equipped-mark">AUSGERÜSTET</span>}</button>):<div className="empty-state">In dieser Kategorie befinden sich derzeit keine Gegenstände.</div>}</div>
 <aside className="item-detail-panel">{selectedItem?<><div className="detail-art rarity-common"><ItemGlyph type={selectedItem.type}/></div><div className="screen-eyebrow">GEGENSTANDSDETAILS</div><h2>{selectedItem.name}</h2><span className="item-rarity common">Gewöhnlich</span><p>{selectedItem.description}</p><div className="detail-facts"><div><span>MENGE</span><strong>{selectedItem.quantity}</strong></div><div><span>GEWICHT</span><strong>{selectedItem.weight} kg</strong></div><div><span>WERT</span><strong>{selectedItem.value??0} M</strong></div></div>{(selectedItem.attackBonus!==undefined||selectedItem.defenseBonus!==undefined||selectedItem.heal!==undefined)&&<div className="detail-bonus">{selectedItem.attackBonus!==undefined&&<span>Angriff +{selectedItem.attackBonus}</span>}{selectedItem.defenseBonus!==undefined&&<span>Verteidigung +{selectedItem.defenseBonus}</span>}{selectedItem.heal!==undefined&&<span>Heilung {selectedItem.heal} LP</span>}</div>}<div className="detail-actions">{(selectedItem.type==="weapon"||selectedItem.type==="armor")&&<button className="primary-button wide" disabled={!!game.combat} onClick={()=>act(`equip:${selectedItem.id}`)}>{selectedItem.equipped?"Ablegen":"Ausrüsten"}</button>}{selectedItem.heal!==undefined&&<button className="primary-button wide" disabled={!!game.combat||player.hp===player.maxHp||selectedItem.quantity<1} onClick={()=>act(`use-item:${selectedItem.id}`)}>Benutzen</button>}{!selectedItem.equipped&&selectedItem.type!=="quest"&&game.locationId==="aurelion-grossmarkt"&&<button className="small-button" disabled={!!game.combat} onClick={()=>act(`sell:${selectedItem.id}`)}>Verkaufen · {Math.max(1,Math.floor((selectedItem.value??4)/2))} M</button>}</div></>:<p className="empty-state">Wähle einen Gegenstand aus deinem Rucksack.</p>}</aside></div></section>}
    {tab === "Quests" && <section className="content-card quest-journal"><div className="screen-eyebrow">DEIN TAGEBUCH</div><div className="journal-heading"><div><h1>Auftragsbuch</h1><p className="muted">Entscheidungen, Spuren und Geschichten, die deinen Weg durch Artemis prägen.</p></div><span className="journal-count">{game.questStatus==="not-started"?0:1} AKTIV</span></div>
 {game.questStatus==="not-started"?<div className="quest-empty-art"><img src="./art/quest-journal.svg" alt="Illustrierte Questchronik"/><div><h2>Die erste Geschichte wartet</h2><p>Im Gildenviertel von Aurelion kannst du deinen ersten Auftrag annehmen. Neue Hinweise und Aufgaben werden hier gesammelt.</p><button className="primary-button" onClick={()=>setTab("Weltkarte")}>Gildenhaus auf der Karte finden</button></div></div>:<article className="quest-feature-card"><div className="quest-feature-art"><img src="./art/quest-journal.svg" alt="Versiegelte Lieferkiste im Tagebuch"/></div><div className="quest-feature-copy"><span className={game.questStatus==="complete"?"tag":"tag quest-active"}>{game.questStatus==="complete"?"Abgeschlossen":"Hauptquest · Aktiv"}</span><h2>{questTitle}</h2><p>{game.flags.includes("delivery-kept")?"Du hast die Lieferung heimlich verwertet. Deine Münzen sind gestiegen, doch dein Ruf bei Händler- und Abenteurergilde hat gelitten.":game.flags.includes("delivery-confessed")?"Du hast Mara offen gestanden, dass du den Auftrag nicht erfüllen konntest.":game.questStatus==="complete"?"Du hast die versiegelte Lieferung ehrlich zurückgebracht. Die Gilde wird sich an deine Hilfe erinnern.":game.flags.includes("goods-found")?"Die Kiste ist gefunden. Kehre zu Mara zurück und entscheide, ob du sie ehrlich abgibst oder heimlich verwertest.":"Finde heraus, was mit dem Händlerkarren auf dem Ostweg geschehen ist."}</p></div>
 <div className="quest-objectives"><div className="quest-objective"><span className={game.flags.includes("heard-road-rumor")?"objective-check":"objective-pending"}>{game.flags.includes("heard-road-rumor")?"✓":"1"}</span><div><strong>Hinweise sammeln</strong><small>Gerüchte und Spuren über den Ostweg prüfen</small></div></div><div className="quest-objective"><span className={game.flags.includes("goods-found")?"objective-check":"objective-pending"}>{game.flags.includes("goods-found")?"✓":"2"}</span><div><strong>Die Lieferung finden</strong><small>Das Banditenlager untersuchen</small></div></div><div className="quest-objective"><span className={game.questStatus==="complete"?"objective-check":"objective-pending"}>{game.questStatus==="complete"?"✓":"3"}</span><div><strong>Zu Mara zurückkehren</strong><small>Die Kiste im Gildenhaus abgeben</small></div></div></div></article>}
 {game.sideQuests?.["liva-brother"]&&<article className="quest-secondary-card"><div className="quest-secondary-mark">✦</div><div><span className="tag">Begleitergeschichte</span><h2>Livas verschwundener Bruder</h2><p>{game.flags.includes("liva-brother-clue")?"Ihr habt ein Bruchstück seines Anhängers gefunden. Die Spur führt weiter über die Ruinen hinaus.":game.flags.includes("liva-brother-inscription")?"Eine Inschrift bestätigt, dass Livas Bruder die Ruinen betreten hat.":"Liva sucht nach Hinweisen auf den Verbleib ihres Bruders."}</p></div><button className="text-action" onClick={()=>setTab("Begleiter")}>Begleiter ansehen</button></article>}{game.sideQuests?.["academy-echo"]&&<article className="quest-secondary-card"><div className="quest-secondary-mark">✧</div><div><span className="tag">Verborgene Akademie-Aufgabe · {game.sideQuests["academy-echo"]==="complete"?"Abgeschlossen":"Aktiv"}</span><h2>Das Echo der alten Runen</h2><p>{game.flags.includes("academy-echo-complete")?"Du hast eine vergessene Erinnerung aus der Frühzeit Aurelions geborgen.":"Elian vermutet, dass dein Runensplitter eine gespeicherte Erinnerung enthält. Suche ihn in der Akademie auf."}</p></div><button className="text-action" onClick={()=>setTab("Weltkarte")}>Akademie finden</button></article>}</section>}
    {tab === "Begleiter" && <section className="content-card"><h1>Begleiter</h1><p className="muted">Begleiter besitzen eigene Ziele, Erinnerungen und Kampffähigkeiten. Du kannst bis zu zwei Gefährten gleichzeitig mitnehmen.</p>
      {companions.length === 0 ? <div className="empty-state"><strong>Noch allein unterwegs</strong><p>Liva Dorn und der Söldner Kael Varr halten sich zu unterschiedlichen Zeiten im Kupfernen Fuchs auf. Sprich mit ihnen und gewinne ihr Vertrauen.</p><button className="small-button" onClick={() => setTab("Weltkarte")}>Kupfernen Fuchs auf der Weltkarte suchen</button></div> : companions.map((companion) => <div className="companion-card companion-feature" key={companion.id}><div className="companion-portrait portrait-sprite" role="img" aria-label={`Porträt von ${companion.name}`} style={portraitStyle(companion.id)} /><div className="companion-feature-content"><div className="section-head"><div><h2>{companion.name}</h2><p className="muted">{companion.role} · Stufe {companion.level}</p></div><span className={companion.active ? "tag" : "pill"}>{companion.active ? "Aktiv" : "Wartet"}</span></div><p>{companion.goal}</p><div className="stat-grid"><div>Lebenspunkte<strong>{companion.hp}/{companion.maxHp}</strong></div><div>Vertrauen<strong>{companion.trust}/100</strong></div><div>Bindung<strong>{companion.bond}/100</strong></div><div>Loyalität<strong>{companion.loyalty}/100</strong></div></div><p className="hint">Ausrüstung: {companion.equipment.join(" · ")}</p><p className="hint">Angelegte Gegenstände: {(companion.equippedItems??[]).map((item)=>item.name).join(" · ")||"Noch keine Gegenstände übertragen"}</p><div className="item-actions">{player.inventory.filter((item)=>item.type==="weapon"||item.type==="armor").map((item)=><button key={`equip-${companion.id}-${item.id}`} className="small-button" disabled={!!game.combat||!companion.active} onClick={()=>act(`companion:equip:${companion.id}:${item.id}`)}>{item.name} anlegen</button>)}{(companion.equippedItems??[]).map((item)=><button key={`unequip-${companion.id}-${item.id}`} className="small-button" disabled={!!game.combat} onClick={()=>act(`companion:unequip:${companion.id}:${item.id}`)}>{item.name} ablegen</button>)}</div><p className="hint">Fähigkeiten: {(companion.abilities??[]).map((ability)=>ability==="precision-shot"?"Präzisionsschuss":ability==="shield-bash"?"Schildstoß":ability).join(" · ")||"Keine erlernten Fähigkeiten"}</p><p className="hint">Begleiter-Erfahrung: {companion.experience??0} XP · Nächster Rang: {companion.level*100} XP</p><h3>Gemeinsame Erinnerungen</h3><ul className="system-list">{companion.memories.map((memory, index) => <li key={index}>{memory}</li>)}</ul><div className="item-actions"><button className="small-button" disabled={!!game.combat} onClick={() => act(`companion:toggle:${companion.id}`)}>{companion.active ? "In Aurelion zurücklassen" : "Wieder mitnehmen"}</button><button className="small-button" disabled={!!game.combat || !companion.active} onClick={() => act(`companion:bond:${companion.id}`)}>Zeit miteinander verbringen</button><button className="small-button" disabled={!!game.combat || game.locationId!=="aurelion-gildenviertel" || player.coins<30} onClick={() => act(`companion:train:${companion.id}`)}>Gemeinsam trainieren · 30 M</button></div></div></div>)}
      <p className="hint">Im Kampf unterstützt dich eine aktive Begleitung automatisch. Beziehung und Erinnerungen bleiben im Spielstand erhalten.</p>{game.sideQuests?.["liva-brother"] === "active" && <div className="quest-mini"><strong>Livas persönliches Ziel: Der verschwundene Bruder</strong><p>{game.flags.includes("liva-brother-clue") ? "Ihr habt ein Bruchstück seines Anhängers gefunden. Die Spur führt weiter über die Ruinen hinaus." : game.flags.includes("liva-brother-inscription") ? "Eine Inschrift bestätigt, dass ihr Bruder die Ruinen betreten hat." : "Liva sucht nach Hinweisen auf den Verbleib ihres Bruders."}</p></div>}</section>}
    {tab === "Talente" && <section className="content-card"><h1>Fertigkeiten und Talente</h1><p className="muted">Trainiere in der Gilde oder Akademie. Fertigkeitsränge beeinflussen passende Proben und schalten Talente frei.</p><div className="system-grid">{SKILLS.map((skill) => { const rank = skills[skill.id] ?? 0; const cost = 15 + rank * 10; return <div className="system-card" key={skill.id}><div className="section-head"><strong>{skill.name}</strong><span className="tag">Rang {rank}/5</span></div><p>{skill.description}</p><div className="skill-meter"><span style={{ width: `${rank * 20}%` }} /></div><button className="small-button" disabled={game.combat !== null || (game.locationId !== "aurelion-gildenviertel" && game.locationId !== "aurelion-akademie") || rank >= 5 || player.coins < cost} onClick={() => act(`train:${skill.id}`)}>Trainieren · {cost} M</button></div>; })}</div><div className="talent-section-heading"><h2>Die drei Talentpfade</h2><p className="muted">Jeder Pfad bündelt eine Richtung deiner Ausbildung. Freischaltungen bleiben an die tatsächlichen Fertigkeiten und Voraussetzungen gebunden.</p></div><div className="talent-path-grid">{TALENT_PATHS.map((path)=>{const rank=skills[path.skill]??0;const pathTalents=TALENTS.filter((talent)=>talent.skill===path.skill);return <article className="talent-path-card" key={path.id}><div className="talent-path-heading"><span className={`talent-path-emblem ${path.id}`}>{path.emblem}</span><div><h3>{path.title}</h3><p>{path.subtitle}</p></div></div><div className="path-rank-row"><span>FERTIGKEITSRANG</span><strong>{rank}/5</strong></div><div className="skill-meter"><span style={{width:`${rank*20}%`}}/></div><div className="talent-path-skills">{pathTalents.length?pathTalents.map((talent)=>{const learned=talents.includes(talent.id);const ready=player.level>=talent.level&&rank>=talent.rank;return <div className="talent-unlock" key={talent.id}><div className="talent-unlock-top"><strong>{talent.name}</strong><span className={learned?"tag":ready?"tag talent-ready":"pill"}>{learned?"Erlernt":ready?"Verfügbar":"Gesperrt"}</span></div><p>{talent.description}</p><small>Voraussetzung: Rang {talent.rank}, Stufe {talent.level}</small><button className="small-button" disabled={!!game.combat||learned||!ready||player.coins<talent.cost} onClick={()=>act(`learn:${talent.id}`)}>{learned?"Bereits erlernt":`Erlernen · ${talent.cost} M`}</button></div>}) : <p className="muted">Für diesen Pfad sind derzeit noch keine freischaltbaren Talente hinterlegt.</p>}</div></article>})}</div></section>}
    {tab === "Fraktionen" && <section className="content-card"><h1>Fraktionen und Politik</h1><p className="muted">Aurelion wird von Rat, Krone und einflussreichen Vereinigungen geprägt. Ruf entsteht durch Taten, Aufträge und verlässliche Beziehungen.</p><div className="system-grid">{FACTIONS.map((faction) => { const reputation = game.factionReputation?.[faction.id] ?? 0; const joined = (game.joinedFactions ?? []).includes(faction.id); const present = game.locationId === faction.locationId; const eligible = faction.id !== "academy" || player.classOrigin === "Magier" || (skills.arcana ?? 0) >= 1; return <div className="system-card" key={faction.id}><div className="section-head"><strong>{faction.name}</strong><span className={joined ? "tag" : "pill"}>{joined ? "Mitglied" : `Ruf ${reputation}`}</span></div><p>{faction.description}</p><small>{faction.benefit}</small><button className="small-button" disabled={!!game.combat || joined || !present || !eligible || player.coins < faction.fee} onClick={() => act(`join-faction:${faction.id}`)}>{joined ? "Bereits beigetreten" : `Beitreten · ${faction.fee} M`}</button>{!joined && <small className="hint">Sitz: {LOCATIONS[faction.locationId as LocationId]?.name ?? faction.locationId}</small>}</div>; })}</div><p className="hint">Fraktionsbeitritte sind dauerhaft. Politische Entscheidungen und Ruf können in späteren Quests neue Wege öffnen.</p></section>}
    {tab === "Handwerk" && <section className="content-card"><h1>Handwerk und Berufe</h1><p className="muted">Sammle Rohstoffe in der Welt und fertige daraus Ausrüstung oder Verbrauchsgüter. Jede Herstellung verbessert den passenden Berufsrang.</p><div className="stat-grid"><div>Schmiedekunst<strong>Rang {game.professions?.smithing ?? 0}</strong></div><div>Alchemie<strong>Rang {game.professions?.alchemy ?? 0}</strong></div><div>Lederarbeit<strong>Rang {game.professions?.leatherwork ?? 0}</strong></div></div><h2>Materialien sammeln</h2><div className="item-actions"><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("gather:herbs")}>Heilkräuter sammeln · Waldpfad</button><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("gather:wood")}>Hartholz sammeln · Waldpfad</button><button className="small-button" disabled={game.locationId !== "ruinenhalle"} onClick={() => act("gather:ore")}>Eisenerz abbauen · Ruinen</button><button className="small-button" disabled={game.locationId !== "banditenlager" || (!game.flags.includes("bandit-defeated") && !game.flags.includes("goods-found"))} onClick={() => act("gather:leather")}>Rohleder bergen · Lager</button></div><h2>Rezeptbuch</h2><div className="system-grid">{RECIPES.map((recipe) => { const rank = game.professions?.[recipe.profession] ?? 0; const enough = recipe.materials.every((material) => (player.inventory.find((item) => item.id === material.id)?.quantity ?? 0) >= material.quantity); return <div className="system-card" key={recipe.id}><div className="section-head"><strong>{recipe.name}</strong><span className="tag">{recipe.professionName} · {rank}/5</span></div><p>{recipe.output.description}</p><small>{recipe.materials.map((material) => `${player.inventory.find((item) => item.id === material.id)?.quantity ?? 0}/${material.quantity} ${material.id}`).join(" · ")} · Werkstattkosten {recipe.fee} M</small><button className="small-button" disabled={!!game.combat || game.locationId !== "aurelion-werkstatt" || rank < recipe.requiredRank || !enough || player.coins < recipe.fee} onClick={() => act(`craft:${recipe.id}`)}>Herstellen</button></div>; })}</div><h2>Ausrüstungspflege und Verzauberung</h2><p className="muted">Waffen und Rüstungen verlieren im Kampf an Haltbarkeit. Reparaturen gibt es bei den Werkhöfen; die Akademie kann Ausrüstung mit einem Runensplitter verstärken.</p>{player.inventory.filter((item)=>item.type==="weapon"||item.type==="armor").map((item)=><div className="item-row" key={`care-${item.id}`}><div><strong>{item.name}</strong><small>Haltbarkeit {item.durability??100}/{item.maxDurability??100}{item.enchanted?" · Runenverzaubert":""}</small></div><div className="item-actions"><button className="small-button" disabled={game.locationId!=="aurelion-werkstatt"||(item.durability??100)>=(item.maxDurability??100)||game.combat!==null} onClick={()=>act(`repair:${item.id}`)}>Reparieren</button><button className="small-button" disabled={game.locationId!=="aurelion-akademie"||!!item.enchanted||!player.inventory.some((part)=>part.id==="runensplitter"&&part.quantity>0)||player.coins<30||game.combat!==null} onClick={()=>act(`enchant:${item.id}`)}>Verzaubern · 30 M</button></div></div>)}<h2>Rucksackvorräte</h2>{player.inventory.filter((item) => ["herbs", "wood", "iron-ore", "leather"].includes(item.id)).map((item) => <div className="item-row" key={item.id}><strong>{item.name}</strong><span>{item.quantity} Stück</span></div>)}{player.inventory.every((item) => !["herbs", "wood", "iron-ore", "leather"].includes(item.id)) && <p className="empty-state">Du trägst noch keine Handwerksmaterialien bei dir.</p>}</section>}
    {tab === "Erkundung" && <section className="content-card"><h1>Erkundung und Dungeons</h1><p className="muted">Die vergessenen Ruinen östlich von Aurelion führen über mehrere Räume in eine versiegelte Krypta. Fallen, Runenmechanismen und ein Wächter sichern den Weg.</p><div className="dungeon-steps">{[{id:"ruins-discovered",name:"Versunkene Pforte",description:"Den versteckten Zugang im Wald entdecken."},{id:"ruins-glyph-read",name:"Runenfolge verstehen",description:"Die Zeichen an der Pforte entschlüsseln."},{id:"ruins-trap-disarmed",name:"Falle entschärfen",description:"Den Mechanismus sichern."},{id:"ruins-looted",name:"Halle der Echos",description:"Die Nischen durchsuchen und den Kryptazugang öffnen."},{id:"crypt-guardian-defeated",name:"Runenwächter",description:"Den Wächter in der Tiefenkammer besiegen."}].map((step,index) => <div className="dungeon-step" key={step.id}><span className={game.flags.includes(step.id) ? "step-marker complete" : "step-marker"}>{game.flags.includes(step.id) ? "✓" : index+1}</span><div><strong>{step.name}</strong><p>{step.description}</p></div></div>)}</div><div className="item-actions"><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("explore:ruins")}>Ruinen im Wald suchen</button><button className="small-button" disabled={game.locationId !== "ruinenpforte"} onClick={() => act("ruins:inspect")}>Runen untersuchen</button><button className="small-button" disabled={game.locationId !== "ruinenpforte" || !game.flags.includes("ruins-glyph-read")} onClick={() => act("ruins:disarm")}>Falle entschärfen</button><button className="small-button" disabled={game.locationId !== "ruinenhalle" || !game.flags.includes("ruins-trap-disarmed")} onClick={() => act("ruins:loot")}>Halle durchsuchen</button><button className="small-button" disabled={game.locationId !== "kryptakammer" || game.flags.includes("crypt-guardian-defeated")} onClick={() => act("start-combat")}>Runenwächter herausfordern</button></div></section>}
    {tab === "Weltkarte" && <section className="content-card world-map-screen"><div className="screen-eyebrow">KÖNIGREICH ARTEMIS</div><div className="world-map-heading"><div><h1>Die bekannten Lande</h1><p className="muted">Landschaften sind sichtbar. Verborgene Orte, Geheimnisse und Wege zeigen sich erst durch Erkundung.</p></div><span className="map-discovery-count">{discoveredLocations.size}<small>ENTDECKTE ORTE</small></span></div>
 <div className="map-level-tabs">{([{id:"welt",label:"Weltkarte"},{id:"region",label:"Region"},{id:"ort",label:"Ortsdetails"}] as const).map((level)=><button key={level.id} className="map-level" aria-pressed={mapLevel===level.id} onClick={()=>setMapLevel(level.id)}>{level.label}</button>)}</div>
 <div className="illustrated-map">
 <img src={mapLevel==="welt" ? "./art/kingdom-map.svg" : mapRegion==="stadt" ? "./art/aurelion-district-map.svg" : "./art/eastern-wilds-map.svg"} alt={mapLevel==="welt" ? "Illustrierte Übersicht des Königreichs Artemis" : mapRegion==="stadt" ? "Detailkarte der Stadt Aurelion" : "Detailkarte des östlichen Waldes"}/>
 {mapLevel==="welt" && <div className="map-marker-layer" aria-label="Regionen auf der Weltkarte">
  <button className="map-marker map-marker-city" onClick={()=>{setMapRegion("stadt");setMapLevel("region");setSelectedMapLocation(game.locationId.startsWith("aurelion")?game.locationId:null);}}><span className="map-marker-icon"><svg viewBox="0 0 32 32"><path d="M4 27V12l12-8 12 8v15H4Z"/><path d="M11 27V16h10v11M8 13h16M16 4v-2"/></svg></span><strong>Aurelion</strong></button>
  <button className="map-marker map-marker-forest" onClick={()=>{setMapRegion("wald");setMapLevel("region");setSelectedMapLocation(!game.locationId.startsWith("aurelion")?game.locationId:null);}}><span className="map-marker-icon"><svg viewBox="0 0 32 32"><path d="m16 3 9 12h-5l7 9H5l7-9H7Z"/><path d="M16 24v5"/></svg></span><strong>Östlicher Wald</strong></button>
  <span className="map-marker map-marker-ruins"><span className="map-marker-icon"><svg viewBox="0 0 32 32"><path d="M4 27V12l6-5v7l6-8 6 8V7l6 5v15H4Z"/><path d="M12 27v-8h8v8M4 27h24"/></svg></span><strong>Versunkene Ruinen</strong></span>
  <span className="map-marker map-marker-mountain"><span className="map-marker-icon"><svg viewBox="0 0 32 32"><path d="m3 27 9-17 5 8 4-6 8 15H3Z"/><path d="m9 15 3-5 3 5M18 16l3-4 3 5"/></svg></span><strong>Westliche Höhen</strong></span>
 </div>}
 <div className="map-overlay-title"><span>ATLAS VON ARTEMIS</span><strong>{mapLevel==="welt"?"Die östlichen Lande":mapRegion==="stadt"?"Aurelion und seine Ringe":"Der östliche Wald"}</strong></div></div>
 {mapLevel==="welt"&&<div className="region-grid"><button className="region-card city-region" onClick={()=>{setMapRegion("stadt");setMapLevel("region");setSelectedMapLocation(game.locationId.startsWith("aurelion")?game.locationId:null);}}><span className="region-symbol"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 27V12l13-8 13 8v15H3Z"/><path d="M11 27V16h10v11M7 13h18M16 4V1"/></svg></span><strong>Aurelion</strong><small>Die Stadt der drei Ringe · Stadtviertel und Gilden</small><span className="region-action">REGION ANSEHEN →</span></button><button className="region-card forest-region" onClick={()=>{setMapRegion("wald");setMapLevel("region");setSelectedMapLocation(!game.locationId.startsWith("aurelion")?game.locationId:null);}}><span className="region-symbol"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 9 12h-5l7 10H5l7-10H7Z"/><path d="M16 24v6"/></svg></span><strong>Östlicher Wald</strong><small>Waldpfade, alte Steinbrüche und vergessene Ruinen</small><span className="region-action">REGION ANSEHEN →</span></button></div>}
 {mapLevel==="region"&&<><div className="map-back-row"><button className="text-action" onClick={()=>setMapLevel("welt")}>← Zur Weltkarte</button><h2>{mapRegion==="stadt"?"Aurelion":"Östlicher Wald"}</h2></div><div className="map-list detailed-map-list">{mapPlaces.map(([id,place])=><button key={id} className={game.locationId===id?"map-place current":"map-place"} onClick={()=>{setSelectedMapLocation(id as LocationId);setMapLevel("ort");}}><strong>{place.name}</strong><small>{place.district}{game.locationId===id?" · Dein Standort":" · Entdeckt"}</small></button>)}</div></>}
 {mapLevel==="ort"&&<div className="map-location-detail"><button className="text-action" onClick={()=>setMapLevel("region")}>← Zurück zur Region</button>{selectedMapPlace&&selectedMapLocation?<><div className="screen-eyebrow">{selectedMapPlace.district}</div><h2>{selectedMapPlace.name}</h2><p>{selectedMapPlace.description}</p><div className="location-mood">{selectedMapPlace.mood}</div><button className="primary-button" disabled={!!game.combat||!reachableLocations.has(selectedMapLocation)} onClick={()=>act(`travel:${selectedMapLocation}`)}>{game.locationId===selectedMapLocation?"Du befindest dich hier":reachableLocations.has(selectedMapLocation)?"Zu diesem Ort reisen":"Der Weg ist noch nicht frei"}</button></>:<p className="empty-state">Wähle zuerst einen entdeckten Ort in einer Region.</p>}</div>}</section>}
    {tab === "Chronik" && <section className="content-card"><h1>Chronik</h1><div className="log-list full-log">{[...game.logs].reverse().map((entry) => <div className="log-entry" key={entry.id}><time>Tag {entry.day} · {fmtTime(entry.hour,entry.minute)} · {entry.kind.toLocaleUpperCase("de-DE")}</time>{entry.text}</div>)}</div></section>}
    {tab === "Einstellungen" && <section className="content-card"><h1>Einstellungen</h1>
      <div className="setting-row"><div><strong>Spielmenü</strong><p>Zurück zum Startbildschirm oder den separaten Entwicklerspielstand öffnen.</p></div><div className="item-actions"><button className="small-button" onClick={() => setShowStartMenu(true)}>Startmenü</button>{gameMode === "normal" ? <button className="small-button" onClick={openDeveloperMode}>Entwicklermodus öffnen</button> : <button className="small-button" onClick={() => { setGame(loadGame()); setGameMode("normal"); setShowStartMenu(false); }}>Normales Spiel laden</button>}</div></div>
      <div className="settings-group"><div className="settings-group-heading"><div className="screen-eyebrow">FORTSCHRITT</div><h2>Speicherstände</h2><p>Automatisches Speichern bleibt aktiv. Zusätzlich kannst du drei unabhängige manuelle Spielstände anlegen.</p></div>
        <div className="setting-row"><div><strong>Automatischer Spielstand</strong><p>Dein aktuelles Abenteuer wird weiterhin im Hintergrund auf diesem Gerät gesichert.</p></div><span className="tag">Aktiv</span></div>
        <div className="manual-save-grid">{saveSlots.map((slot,index)=>{const slotNumber=index+1;return <article className="manual-save-card" key={slotNumber}><div className="manual-save-top"><span>SPEICHERPLATZ {slotNumber}</span><span className={slot?"save-state-filled":"save-state-empty"}>{slot?"BELEGT":"LEER"}</span></div>{slot?<><h3>{slot.playerName}</h3><p>Stufe {slot.level} · Tag {slot.day}</p><small>{LOCATIONS[slot.locationId].name} · {new Date(slot.savedAt).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"})}</small></>:<div className="manual-save-empty">Noch kein Abenteuer abgelegt</div>}<div className="manual-save-actions"><button className="small-button" onClick={()=>saveManualSlot(slotNumber)}>{slot?"Überschreiben":"Speichern"}</button><button className="small-button" disabled={!slot} onClick={()=>loadManualSlot(slotNumber)}>Laden</button><button className="text-action" disabled={!slot} onClick={()=>removeManualSlot(slotNumber)}>Löschen</button></div></article>})}</div>
        <div className="setting-row"><div><strong>Sicherung exportieren</strong><p>Lade deinen Charakter, das Inventar und den Questfortschritt als JSON-Datei herunter.</p></div><button className="small-button" onClick={exportSave}>Exportieren</button></div>
        <div className="setting-row"><div><strong>Sicherung importieren</strong><p>Stelle einen zuvor exportierten Arkanum-Spielstand auf diesem Gerät wieder her.</p><input className="file-input" type="file" accept=".json,application/json" onChange={(event) => importSave(event.currentTarget.files?.[0])} /></div></div>
      </div>
      <div className="setting-row"><div><strong>Musik und Atmosphäre</strong><p>Die Musikrichtung wechselt konzeptionell zwischen Stadt, Wildnis, Dungeon und Kampf. Individuelle Audiotracks und ein Wiedergabe-System sind im aktuellen Prototyp noch nicht eingebunden.</p></div><span className="pill">Audio folgt</span></div>
      <div className="settings-group"><div className="settings-group-heading"><div className="screen-eyebrow">SPIELERLEBNIS</div><h2>Schwierigkeit</h2><p>Die Einstellung wirkt auf Angriffe und Schaden gegnerischer Gegner. Sie kann jederzeit angepasst werden.</p></div>
        <div className="difficulty-options">{([{id:"easy",label:"Einfach",description:"Gegner treffen seltener und verursachen weniger Schaden."},{id:"normal",label:"Normal",description:"Die ausgewogene Standardherausforderung."},{id:"hard",label:"Schwer",description:"Gegner treffen zuverlässiger und verursachen mehr Schaden."},{id:"legendary",label:"Legendär",description:"Deutlich stärkere Gegnerangriffe für erfahrene Abenteurer."}] as const).map((option)=><button key={option.id} className="difficulty-option" aria-pressed={(game.difficulty??"normal")===option.id} onClick={()=>setGame((current)=>current?{...current,difficulty:option.id}:current)}><span className="difficulty-option-top"><strong>{option.label}</strong><span>{(game.difficulty??"normal")===option.id?"AKTIV":"WÄHLEN"}</span></span><small>{option.description}</small></button>)}</div>
      </div>
      {saveNotice && <div className="system-message">{saveNotice}</div>}<div className="setting-row"><div><strong>Neues Abenteuer beginnen</strong><p>Der aktuelle Charakter und Verlauf werden gelöscht.</p></div><button className="danger-button" onClick={() => setShowResetConfirm(true)}>Spielstand löschen</button></div>{showResetConfirm && <div className="system-message"><p>Den gesamten Spielstand wirklich löschen?</p><button className="danger-button" onClick={resetAdventure}>Ja, löschen</button> <button className="small-button" onClick={() => setShowResetConfirm(false)}>Abbrechen</button></div>}<p className="hint">KI-Dialoge, Cloud-Speicherung und geräteübergreifende Spielstände sind noch nicht angeschlossen. Der Prototyp funktioniert ohne Konto und API-Schlüssel.</p></section>}
    {selectedNpc && <div className="dialogue-backdrop" role="presentation" onClick={()=>setSelectedNpcId(null)}><section className="dialogue-modal" role="dialog" aria-modal="true" aria-labelledby="dialogue-title" onClick={(event)=>event.stopPropagation()}>
      <button className="dialogue-close" aria-label="Gespräch schließen" onClick={()=>setSelectedNpcId(null)}>×</button><div className="dialogue-portrait portrait-sprite" role="img" aria-label={`Porträt von ${selectedNpc.name}`} style={portraitStyle(selectedNpc.id)} /><div className="dialogue-copy"><span className="screen-eyebrow">{selectedNpc.role}</span><h2 id="dialogue-title">{selectedNpc.name}</h2><p className="dialogue-greeting">„{selectedNpc.greeting}“</p><p>{selectedNpc.description}</p><p className="hint">Beziehung: {game.npcRelations?.[selectedNpc.id]??0}/100 · Begegnungen: {game.npcMemories?.[selectedNpc.id]?.length??0}</p>{(game.npcMemories?.[selectedNpc.id]??[]).length>0&&<p className="hint">Letzte Erinnerung: {(game.npcMemories?.[selectedNpc.id]??[]).at(-1)}</p>}<div className="dialogue-actions"><button className="primary-button" onClick={()=>act(`talk:${selectedNpc.id}`)}>Gespräch beginnen</button>{selectedNpc.id==="orin" && game.flags.includes("orin-spoken") && <button className="primary-button trade-open-button" onClick={()=>{act("trade:orin");setSelectedNpcId(null);}}>Mit Orin handeln</button>}<button className="text-action" onClick={()=>setSelectedNpcId(null)}>Später</button></div></div>
    </section></div>}
    {game.tradeSessionNpcId==="orin" && tradeNpc && <div className="dialogue-backdrop trade-backdrop" role="presentation" onClick={()=>act("trade:close")}><section className="trade-modal" role="dialog" aria-modal="true" aria-labelledby="trade-title" onClick={(event)=>event.stopPropagation()}>
      <div className="trade-modal-header"><div><span className="screen-eyebrow">PERSÖNLICHER HANDEL</span><h2 id="trade-title">Orins Warenstand</h2><p>„Gute Ware, faire Preise – sofern man weiss, mit wem man handelt.“</p></div><div className="trade-merchant-portrait portrait-sprite" role="img" aria-label="Orin Kupferhand" style={portraitStyle("orin")} /><button className="dialogue-close" aria-label="Handel schließen" onClick={()=>act("trade:close")}>×</button></div>
      <div className="trade-wallet"><span>Dein Goldbestand</span><strong>◈ {player.coins} M</strong></div>
      <div className="trade-section-title"><h3>Orins Angebot</h3><span>Persönliches Sortiment</span></div>
      <div className="trade-stock-grid">{ORIN_STOCK.map((offer)=>{const price=getMarketPrice(game,offer.itemId,offer.basePrice);return <article className="trade-stock-card" key={offer.id}><div className="trade-stock-art"><ItemGlyph type={offer.id==="iron-sword"?"weapon":offer.id==="leather-armor"?"armor":"consumable"}/></div><div className="trade-stock-copy"><span>{offer.detail}</span><strong>{offer.name}</strong><p>{offer.description}</p><div className="trade-stock-buy"><b>{price} M</b><button className="small-button" disabled={player.coins<price} onClick={()=>act(`buy:${offer.id}`)}>{player.coins<price?"Zu teuer":"Kaufen"}</button></div></div></article>;})}</div>
      <div className="trade-section-title"><h3>Deine Waren verkaufen</h3><span>50 % des aktuellen Marktwerts</span></div>
      {player.inventory.filter((item)=>!item.equipped&&item.type!=="quest"&&item.quantity>0).length===0?<p className="empty-state">Du hast derzeit keine verkaufbaren Waren dabei.</p>:<div className="trade-sell-list">{player.inventory.filter((item)=>!item.equipped&&item.type!=="quest"&&item.quantity>0).map((item)=><div className="trade-sell-row" key={item.id}><div><strong>{item.name}</strong><small>{item.description} · Menge: {item.quantity}</small></div><button className="small-button" disabled={game.combat!==null} onClick={()=>act(`sell:${item.id}`)}>Verkaufen · {Math.max(1,Math.floor(getMarketPrice(game,item.id,item.value??4)/2))} M</button></div>)}</div>}
      <p className="trade-footnote">Der Handel bleibt geöffnet, solange Orin anwesend ist. Wenn er seinen Stand verlässt, wird das Geschäft geschlossen.</p>
    </section></div>}
    <nav className="main-navigation" aria-label="Hauptnavigation">
      {NAV_ITEMS.map((item) => <button key={item.id} className="main-nav-item" aria-pressed={activeSection === item.id} onClick={() => setTab(SECTION_TABS[item.id][0])}>
        <NavigationIcon name={item.id}/><span>{item.label}</span>
      </button>)}
    </nav>
    {tab !== "Abenteuer" && <footer className="footer-note">ARKANUM · EIN ABENTEUER IM KÖNIGREICH ARTEMIS</footer>}
  </main>;
}
