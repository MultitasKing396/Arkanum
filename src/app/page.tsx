"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ATTRIBUTE_LABELS, BASE_ATTRIBUTES, CLASS_DESCRIPTIONS, POINT_BUDGET, RACE_DESCRIPTIONS, adjustAttribute, createCharacter, pointBuyCost } from "@/game/character";
import { LOCATIONS, NPCS } from "@/game/content";
import { availableActions, createNewGame, getReachableLocations, performAction } from "@/game/engine";
import { deleteDeveloperSave, deleteSave, loadDeveloperGame, loadGame, parseGameSave, saveDeveloperGame, saveGame } from "@/game/storage";
import type { Attributes, ClassOrigin, GameState, LocationId, Race } from "@/game/types";
import { FACTIONS, RECIPES, SKILLS, TALENTS } from "@/game/systems";

type Tab = "Abenteuer" | "Handel" | "Charakter" | "Inventar" | "Quests" | "Begleiter" | "Talente" | "Fraktionen" | "Handwerk" | "Erkundung" | "Weltkarte" | "Chronik" | "Einstellungen";
type MainSection = "Welt" | "Abenteuer" | "Held" | "Inventar" | "Gemeinschaft";
const SECTION_TABS: Record<MainSection, Tab[]> = {
  Welt: ["Weltkarte", "Erkundung"],
  Abenteuer: ["Abenteuer", "Quests", "Chronik"],
  Held: ["Charakter", "Talente"],
  Inventar: ["Inventar", "Handel", "Handwerk"],
  Gemeinschaft: ["Begleiter", "Fraktionen"],
};
const NAV_ITEMS: { id: MainSection; label: string }[] = [
  { id: "Welt", label: "Welt" },
  { id: "Abenteuer", label: "Abenteuer" },
  { id: "Held", label: "Held" },
  { id: "Inventar", label: "Inventar" },
  { id: "Gemeinschaft", label: "Gemeinschaft" },
];
function sectionForTab(tab: Tab): MainSection | null {
  return (Object.keys(SECTION_TABS) as MainSection[]).find((section) => SECTION_TABS[section].includes(tab)) ?? null;
}
function NavigationIcon({ name }: { name: MainSection }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.65, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "Welt") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M4.5 15h15M12 3c2.4 2.4 3.5 5.4 3.5 9s-1.1 6.6-3.5 9c-2.4-2.4-3.5-5.4-3.5-9S9.6 5.4 12 3Z"/></svg>;
  if (name === "Abenteuer") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7a2 2 0 0 1-2-2V4.5Z"/><path d="M5 17.5c0-1.1.9-2 2-2h12M9 8h6M9 11h6"/></svg>;
  if (name === "Held") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="8" r="3.3"/><path d="M5.2 20c.5-3.6 2.8-5.5 6.8-5.5s6.3 1.9 6.8 5.5M4 4.5l2-2M20 4.5l-2-2"/></svg>;
  if (name === "Inventar") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 8.5h16l-1.2 12H5.2L4 8.5Z"/><path d="M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5M9 13h6"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="9" cy="8" r="3"/><path d="M3 20c.2-3.3 2.2-5 6-5s5.8 1.7 6 5M17 5.5a3 3 0 0 1 0 5.8M17 15c2.4.3 3.7 1.9 4 5"/></svg>;
}
const RACES: Race[] = ["Mensch", "Elf", "Zwerg", "Ork"];
const CLASSES: ClassOrigin[] = ["Krieger", "Schurke", "Magier", "Waldläufer", "Kleriker", "Barde"];
const fmtTime = (hour: number, minute: number) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

function createDeveloperGame(): GameState {
  const base: Attributes = { strength: 13, dexterity: 13, constitution: 12, intelligence: 13, wisdom: 12, charisma: 12 };
  const character = createCharacter("Arkanum-Entwickler", "Zwerg", "Krieger", base);
  character.level = 10;
  character.xp = 450;
  character.attributes = { strength: 20, dexterity: 18, constitution: 20, intelligence: 18, wisdom: 18, charisma: 18 };
  character.maxHp = 150;
  character.hp = 150;
  character.maxMana = 100;
  character.mana = 100;
  character.coins = 10000;
  character.inventory = [
    { id: "dev-steel-sword", name: "Meisterklinge", description: "Hochwertige Testwaffe. Angriff +5.", type: "weapon", quantity: 1, weight: 2.2, value: 250, attackBonus: 5, equipped: true },
    { id: "dev-arcane-staff", name: "Runenstab", description: "Ein mächtiger Stab für Ausrüstungstests. Angriff +4.", type: "weapon", quantity: 1, weight: 1.8, value: 220, attackBonus: 4 },
    { id: "dev-dragon-armor", name: "Drachenplattenrüstung", description: "Schwere Test-Rüstung. Verteidigung +5.", type: "armor", quantity: 1, weight: 12, value: 400, defenseBonus: 5, equipped: true },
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
      { id: "dev-welcome", day: 7, hour: 10, minute: 0, text: "Entwicklerspielstand geladen. Dieser Charakter besitzt starke Werte, umfangreiche Ausrüstung und ausreichend Münzen zum Testen.", kind: "system" },
    ],
  };
}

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

  useEffect(() => { setGame(loadGame()); setHydrated(true); }, []);
  useEffect(() => { if (hydrated && game) { if (gameMode === "developer") saveDeveloperGame(game); else saveGame(game); } }, [game, hydrated, gameMode]);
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
  const nearbyNpcs = useMemo(() => game ? NPCS.filter((npc) => npc.locationId === game.locationId) : [], [game]);
  const reachableLocations = useMemo(() => new Set(game ? [game.locationId, ...getReachableLocations(game)] : []), [game]);

  function openDeveloperMode() {
    setGame(loadDeveloperGame() ?? createDeveloperGame());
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

  if (showStartMenu) return <main className="app-shell">
    <section className="maker start-menu">
      <div className="maker-heading"><div className="brand"><span className="brand-mark">✦</span> ARKANUM</div><h1>Dein Abenteuer</h1><p>Königreich Artemis · Aurelion · Version 0.7</p></div>
      {game && <button className="choice start-choice developer-choice" onClick={() => setShowStartMenu(false)}><strong>Abenteuer fortsetzen</strong><small>{game.player.name} · Stufe {game.player.level} · {LOCATIONS[game.locationId].name}</small></button>}
      <button className="choice start-choice" onClick={() => { setGame(loadGame()); setGameMode("normal"); setShowStartMenu(false); }}><strong>Normalen Spielstand laden</strong><small>Setzt dein reguläres Abenteuer fort und lässt den Entwicklerspielstand unangetastet.</small></button>
      <button className="choice start-choice" onClick={() => { setGame(null); setGameMode("normal"); setShowStartMenu(false); }}><strong>Neues Abenteuer beginnen</strong><small>Erstelle eine neue Figur im Königreich Artemis.</small></button>
      <button className="choice start-choice developer-choice" onClick={openDeveloperMode}><strong>Entwicklermodus öffnen</strong><small>Separater Testspielstand mit starken Werten, Ausrüstung und Münzen.</small></button>
    </section>
    <footer className="footer-note">ARKANUM · EIN ABENTEUER IM KÖNIGREICH ARTEMIS · VERSION 0.7</footer>
  </main>;

  if (!game) return <main className="app-shell">
    <form className="maker" onSubmit={startAdventure}>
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
  const latestLog = game.logs[game.logs.length - 1];
  const weight = player.inventory.reduce((sum, item) => sum + item.weight * item.quantity, 0);
  const questTitle = "Die verschwundene Lieferung";
  const skills = game.skills ?? {};
  const talents = game.talents ?? [];
  const companions = game.companions ?? [];
  const activeCompanion = companions.find((companion) => companion.id === game.activeCompanionId);
  const discoveredLocations = new Set(game.discoveredLocations ?? ["aurelion-grossmarkt", "aurelion-gildenviertel", "aurelion-schenke", "aurelion-stadttor", "waldpfad", "banditenlager"]);
  const activeSection = sectionForTab(tab);
  const sectionTabs = activeSection ? SECTION_TABS[activeSection] : [];
  const sceneArtwork = game.locationId.startsWith("aurelion") ? "./art/aurelion-dusk.svg" : game.locationId.includes("ruinen") || game.locationId === "kryptakammer" ? "./art/sunken-ruins.svg" : "./art/emerald-wilds.svg";

  return <main className="app-shell">
    <header className="topbar">
      <div className="location-brand">
        <span className="brand-mark">✦</span>
        <div><span className="top-kicker">KÖNIGREICH ARTEMIS</span><strong>{currentLocation.name}</strong></div>
      </div>
      <button className="icon-button" aria-label="Einstellungen öffnen" onClick={() => setTab(tab === "Einstellungen" ? "Abenteuer" : "Einstellungen")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1Z"/></svg>
      </button>
    </header>
    {tab !== "Einstellungen" && activeSection && <nav className="section-subnav" aria-label={`${activeSection} Unterbereiche`}>
      {sectionTabs.map((entry) => <button key={entry} className="subnav-item" aria-pressed={tab === entry} onClick={() => setTab(entry)}>{entry === "Weltkarte" ? "Karte" : entry === "Charakter" ? "Charakter" : entry === "Inventar" ? "Rucksack" : entry === "Begleiter" ? "Begleiter" : entry}</button>)}
    </nav>}

    {tab === "Abenteuer" && <div className="layout-grid">
      <section className="scene-card">
        <div className="scene-banner" role="img" aria-label={`Ansicht von ${currentLocation.name}`}>
          <div className="scene-artwork" style={{ backgroundImage: `url("${sceneArtwork}")` }} />
          <div className="scene-banner-copy"><div className="eyebrow">{currentLocation.district}</div><h1>{currentLocation.name}</h1><p>{currentLocation.mood}</p></div>
        </div>
        <div className="dashboard-vitals">
          <div className="vital-card"><div><span>LEBEN</span><strong>{player.hp}/{player.maxHp}</strong></div><div className="vital-track"><span className="vital-health" style={{ width: `${Math.max(0, player.hp / player.maxHp * 100)}%` }} /></div></div>
          <div className="vital-card"><div><span>MANA</span><strong>{player.mana}/{player.maxMana}</strong></div><div className="vital-track"><span className="vital-mana" style={{ width: `${player.maxMana ? Math.max(0, player.mana / player.maxMana * 100) : 0}%` }} /></div></div>
          <div className="vital-card compact"><div><span>STUFE</span><strong>{player.level}</strong></div></div>
          <div className="vital-card compact"><div><span>MÜNZEN</span><strong>{player.coins} M</strong></div></div>
        </div>
        <div className="scene-body">
          {game.combat && <div className="combat-panel"><div className="section-head"><h2>{game.combat.enemyName}</h2><span className="tag danger">Kampf · Runde {game.combat.round}</span></div><p>{game.combat.description}</p><div className="enemy-meter"><span style={{ width: `${game.combat.hp / game.combat.maxHp * 100}%` }} /></div><small>{game.combat.hp} / {game.combat.maxHp} LP</small></div>}
          <div className="narration"><p>{currentLocation.description}</p>{game.locationId === "aurelion-grossmarkt" && <p>Du bist <strong>{player.name}</strong>, {player.race.toLocaleLowerCase("de-DE")} und {player.classOrigin.toLocaleLowerCase("de-DE")} von Herkunft. Noch kennt dich hier kaum jemand. Doch jede Geschichte beginnt mit einem ersten Schritt.</p>}{game.locationId === "banditenlager" && game.flags.includes("goods-found") && <p>Du hast die Wache überlistet. Zwischen den Vorräten liegt die gesuchte Lieferkiste. Das Siegel der Händlergilde ist noch unversehrt.</p>}</div>
          {latestLog && <div className="system-message">{latestLog.text}</div>}
          <div className="action-grid">{actions.map((action) => <button key={action.id} className={`game-action ${action.variant ?? ""}`} disabled={action.disabled} onClick={() => act(action.command)}><strong>{action.label}</strong>{action.description && <small>{action.description}</small>}</button>)}</div>
          <form className="free-action" onSubmit={submitFreeAction}><textarea rows={2} value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder="Oder beschreibe frei, was du tun möchtest …" /><button className="primary-button" type="submit">Handeln</button></form>
        </div>
      </section>
      <aside className="side-stack">
        <section className="side-card"><h2>In deiner Nähe</h2>{nearbyNpcs.length ? nearbyNpcs.map((npc) => <div className="npc-row" key={npc.id}><div className="npc-avatar">{npc.initials}</div><div className="npc-meta"><strong>{npc.name}</strong><small>{npc.role}</small></div><button className="small-button" onClick={() => act(`talk:${npc.id}`)}>Sprechen</button></div>) : <p className="muted">Im Moment ist niemand in deiner unmittelbaren Nähe.</p>}</section>
        <section className="side-card"><h2>Aktueller Auftrag</h2>{game.questStatus === "not-started" ? <div className="quest-mini"><strong>Noch kein Auftrag</strong><p>Im Gildenhaus warten möglicherweise Arbeit und Hinweise auf dich.</p></div> : <div className="quest-mini"><span className="tag">{game.questStatus === "complete" ? "Abgeschlossen" : "Aktiv"}</span><strong>{questTitle}</strong><p>{game.questStatus === "complete" ? "Die Lieferung wurde zu Mara zurückgebracht." : game.flags.includes("goods-found") ? "Die Kiste ist gefunden. Bring sie zu Mara ins Gildenhaus." : "Finde heraus, was mit dem Händlerkarren auf dem Ostweg geschehen ist."}</p></div>}</section>
        <section className="side-card"><h2>Letzte Ereignisse</h2><div className="log-list">{game.logs.slice(-4).reverse().map((entry) => <div className="log-entry" key={entry.id}><time>{fmtTime(entry.hour, entry.minute)}</time>{entry.text}</div>)}</div></section>
      </aside>
    </div>}

    {tab === "Handel" && <section className="content-card"><h1>Handel auf dem Großmarkt</h1>{game.locationId !== "aurelion-grossmarkt" ? <div className="empty-state"><strong>Du bist nicht auf dem Großmarkt.</strong><p>Die Waren von Orin kannst du nur direkt bei seinem Stand in Aurelion kaufen oder verkaufen.</p><button className="small-button" onClick={() => setTab("Weltkarte")}>Großmarkt auf der Weltkarte suchen</button></div> : <><p className="muted">Orin bietet Reisebedarf und einfache Ausrüstung an. Die Preise werden direkt von deinem Münzbestand abgezogen.</p><div className="shop-grid">{[{id:"potion",name:"Heiltrank",description:"Stellt 8 Lebenspunkte wieder her.",price:12,detail:"Verbrauchsgegenstand"},{id:"bread",name:"Reisebrot ×2",description:"Zwei Brote. Jedes stellt 2 Lebenspunkte wieder her.",price:3,detail:"Verbrauchsgegenstand"},{id:"iron-sword",name:"Stahlschwert",description:"Eine gut ausbalancierte Klinge mit Angriff +3.",price:36,detail:"Waffe"},{id:"leather-armor",name:"Lederharnisch",description:"Gehärtetes Leder mit Verteidigung +2.",price:30,detail:"Rüstung"}].map((offer) => <article className="shop-item" key={offer.id}><div className="section-head"><div><h2>{offer.name}</h2><span className="pill">{offer.detail}</span></div><strong className="shop-price">{offer.price} M</strong></div><p>{offer.description}</p><button className="small-button" disabled={game.combat !== null || player.coins < offer.price} onClick={() => act(`buy:${offer.id}`)}>{player.coins < offer.price ? "Zu teuer" : "Kaufen"}</button></article>)}</div><h2>Deine Waren verkaufen</h2>{player.inventory.filter((item) => !item.equipped && item.type !== "quest" && item.quantity > 0).length === 0 ? <p className="empty-state">Du hast derzeit keine verkaufbaren Gegenstände dabei.</p> : player.inventory.filter((item) => !item.equipped && item.type !== "quest" && item.quantity > 0).map((item) => <div className="item-row" key={item.id}><div><strong>{item.name}</strong><small>{item.description} · Menge: {item.quantity}</small></div><button className="small-button" disabled={game.combat !== null} onClick={() => act(`sell:${item.id}`)}>Verkaufen · {Math.max(1,Math.floor((item.value ?? 4)/2))} M</button></div>)}</>}</section>}
    {tab === "Charakter" && <section className="content-card"><h1>{player.name}</h1><p>{player.race} · {player.classOrigin} · Stufe {player.level}</p><div className="stat-grid"><div>Erfahrung<strong>{player.xp} / {player.level * 100} XP</strong></div><div>Lebenspunkte<strong>{player.hp}/{player.maxHp}</strong></div><div>Mana<strong>{player.mana}/{player.maxMana}</strong></div><div>Angriff<strong>+{2 + Math.floor((player.attributes[player.classOrigin === "Magier" ? "intelligence" : player.classOrigin === "Schurke" || player.classOrigin === "Waldläufer" ? "dexterity" : "strength"]-10)/2) + (player.inventory.find((item)=>item.equipped && item.type==="weapon")?.attackBonus ?? 0)}</strong></div><div>Verteidigung<strong>{10 + Math.floor((player.attributes.dexterity-10)/2) + (player.inventory.find((item)=>item.equipped && item.type==="armor")?.defenseBonus ?? 0)}</strong></div></div><h2>Attribute</h2><div className="stat-grid">{Object.entries(ATTRIBUTE_LABELS).map(([key,label]) => <div key={key}>{label}<strong>{player.attributes[key as keyof Attributes]} ({Math.floor((player.attributes[key as keyof Attributes]-10)/2)})</strong></div>)}</div><p className="hint">Volks- und Klassenboni sind eingerechnet. Proben verwenden den jeweiligen Attributsmodifikator.</p></section>}
    {tab === "Inventar" && <section className="content-card"><h1>Inventar</h1><p className="muted">Gesamtgewicht: {weight.toFixed(1)} kg.</p>{player.inventory.map((item) => <div className="item-row" key={item.id}><div><strong>{item.name} {item.equipped && <span className="tag">Ausgerüstet</span>}</strong><small>{item.description} · {item.weight} kg · Menge: {item.quantity}</small></div><div className="item-actions">{(item.type === "weapon" || item.type === "armor") && <button className="small-button" disabled={game.combat !== null} onClick={() => act(`equip:${item.id}`)}>{item.equipped ? "Ablegen" : "Ausrüsten"}</button>}{item.heal && <button className="small-button" disabled={game.combat !== null || player.hp === player.maxHp} onClick={() => act(`use-item:${item.id}`)}>Benutzen</button>}{!item.equipped && item.type !== "quest" && game.locationId === "aurelion-grossmarkt" && <button className="small-button" disabled={game.combat !== null} onClick={() => act(`sell:${item.id}`)}>Verkaufen · {Math.max(1,Math.floor((item.value ?? 4)/2))} M</button>}</div></div>)}</section>}
    {tab === "Quests" && <section className="content-card"><h1>Auftragsbuch</h1>{game.questStatus === "not-started" ? <p className="empty-state">Du hast noch keinen Auftrag angenommen. Besuche das Gildenviertel und sieh dir das Auftragsbrett an.</p> : <div className="quest-mini"><span className="tag">{game.questStatus === "complete" ? "Abgeschlossen" : "Aktiv"}</span><h2>{questTitle}</h2><p>{game.questStatus === "complete" ? "Du hast die versiegelte Lieferung zu Mara zurückgebracht." : game.flags.includes("goods-found") ? "Kehre mit der Kiste zu Mara im Gildenhaus zurück." : "Finde die verschwundene Händlerlieferung auf dem Ostweg."}</p></div>}</section>}
    {tab === "Begleiter" && <section className="content-card"><h1>Begleiter</h1><p className="muted">Begleiter besitzen eigene Ziele, Erinnerungen und Kampffähigkeiten. Nur eine Person kann dich gleichzeitig aktiv begleiten.</p>
      {companions.length === 0 ? <div className="empty-state"><strong>Noch allein unterwegs</strong><p>Liva Dorn hält sich im Kupfernen Fuchs auf. Sprich mit ihr und gewinne sie als Gefährtin, indem ihr eure Ziele teilt.</p><button className="small-button" onClick={() => setTab("Weltkarte")}>Kupfernen Fuchs auf der Weltkarte suchen</button></div> : companions.map((companion) => <div className="companion-card" key={companion.id}><div className="section-head"><div><h2>{companion.name}</h2><p className="muted">{companion.role} · Stufe {companion.level}</p></div><span className={companion.active ? "tag" : "pill"}>{companion.active ? "Aktiv" : "Wartet"}</span></div><p>{companion.goal}</p><div className="stat-grid"><div>Lebenspunkte<strong>{companion.hp}/{companion.maxHp}</strong></div><div>Vertrauen<strong>{companion.trust}/100</strong></div><div>Bindung<strong>{companion.bond}/100</strong></div><div>Loyalität<strong>{companion.loyalty}/100</strong></div></div><p className="hint">Ausrüstung: {companion.equipment.join(" · ")}</p><h3>Gemeinsame Erinnerungen</h3><ul className="system-list">{companion.memories.map((memory, index) => <li key={index}>{memory}</li>)}</ul><div className="item-actions"><button className="small-button" disabled={!!game.combat} onClick={() => act("companion:toggle:liva")}>{companion.active ? "In Aurelion zurücklassen" : "Wieder mitnehmen"}</button><button className="small-button" disabled={!!game.combat || !companion.active} onClick={() => act("companion:bond:liva")}>Zeit miteinander verbringen</button></div></div>)}
      <p className="hint">Im Kampf unterstützt dich eine aktive Begleitung automatisch. Beziehung und Erinnerungen bleiben im Spielstand erhalten.</p>{game.sideQuests?.["liva-brother"] === "active" && <div className="quest-mini"><strong>Livas persönliches Ziel: Der verschwundene Bruder</strong><p>{game.flags.includes("liva-brother-clue") ? "Ihr habt ein Bruchstück seines Anhängers gefunden. Die Spur führt weiter über die Ruinen hinaus." : game.flags.includes("liva-brother-inscription") ? "Eine Inschrift bestätigt, dass ihr Bruder die Ruinen betreten hat." : "Liva sucht nach Hinweisen auf den Verbleib ihres Bruders."}</p></div>}</section>}
    {tab === "Talente" && <section className="content-card"><h1>Fertigkeiten und Talente</h1><p className="muted">Trainiere in der Gilde oder Akademie. Fertigkeitsränge beeinflussen passende Proben und schalten Talente frei.</p><div className="system-grid">{SKILLS.map((skill) => { const rank = skills[skill.id] ?? 0; const cost = 15 + rank * 10; return <div className="system-card" key={skill.id}><div className="section-head"><strong>{skill.name}</strong><span className="tag">Rang {rank}/5</span></div><p>{skill.description}</p><div className="skill-meter"><span style={{ width: `${rank * 20}%` }} /></div><button className="small-button" disabled={game.combat !== null || (game.locationId !== "aurelion-gildenviertel" && game.locationId !== "aurelion-akademie") || rank >= 5 || player.coins < cost} onClick={() => act(`train:${skill.id}`)}>Trainieren · {cost} M</button></div>; })}</div><h2>Erlernbare Talente</h2><div className="system-grid">{TALENTS.map((talent) => { const learned = talents.includes(talent.id); const ready = player.level >= talent.level && (skills[talent.skill] ?? 0) >= talent.rank; return <div className="system-card" key={talent.id}><div className="section-head"><strong>{talent.name}</strong><span className="tag">{learned ? "Erlernt" : ready ? "Verfügbar" : "Gesperrt"}</span></div><p>{talent.description}</p><small>Voraussetzung: {talent.skill} Rang {talent.rank}, Stufe {talent.level}</small><button className="small-button" disabled={!!game.combat || learned || !ready || player.coins < talent.cost} onClick={() => act(`learn:${talent.id}`)}>Erlernen · {talent.cost} M</button></div>; })}</div></section>}
    {tab === "Fraktionen" && <section className="content-card"><h1>Fraktionen und Politik</h1><p className="muted">Aurelion wird von Rat, Krone und einflussreichen Vereinigungen geprägt. Ruf entsteht durch Taten, Aufträge und verlässliche Beziehungen.</p><div className="system-grid">{FACTIONS.map((faction) => { const reputation = game.factionReputation?.[faction.id] ?? 0; const joined = (game.joinedFactions ?? []).includes(faction.id); const present = game.locationId === faction.locationId; const eligible = faction.id !== "academy" || player.classOrigin === "Magier" || (skills.arcana ?? 0) >= 1; return <div className="system-card" key={faction.id}><div className="section-head"><strong>{faction.name}</strong><span className={joined ? "tag" : "pill"}>{joined ? "Mitglied" : `Ruf ${reputation}`}</span></div><p>{faction.description}</p><small>{faction.benefit}</small><button className="small-button" disabled={!!game.combat || joined || !present || !eligible || player.coins < faction.fee} onClick={() => act(`join-faction:${faction.id}`)}>{joined ? "Bereits beigetreten" : `Beitreten · ${faction.fee} M`}</button>{!joined && <small className="hint">Sitz: {LOCATIONS[faction.locationId as LocationId]?.name ?? faction.locationId}</small>}</div>; })}</div><p className="hint">Fraktionsbeitritte sind dauerhaft. Politische Entscheidungen und Ruf können in späteren Quests neue Wege öffnen.</p></section>}
    {tab === "Handwerk" && <section className="content-card"><h1>Handwerk und Berufe</h1><p className="muted">Sammle Rohstoffe in der Welt und fertige daraus Ausrüstung oder Verbrauchsgüter. Jede Herstellung verbessert den passenden Berufsrang.</p><div className="stat-grid"><div>Schmiedekunst<strong>Rang {game.professions?.smithing ?? 0}</strong></div><div>Alchemie<strong>Rang {game.professions?.alchemy ?? 0}</strong></div><div>Lederarbeit<strong>Rang {game.professions?.leatherwork ?? 0}</strong></div></div><h2>Materialien sammeln</h2><div className="item-actions"><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("gather:herbs")}>Heilkräuter sammeln · Waldpfad</button><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("gather:wood")}>Hartholz sammeln · Waldpfad</button><button className="small-button" disabled={game.locationId !== "ruinenhalle"} onClick={() => act("gather:ore")}>Eisenerz abbauen · Ruinen</button><button className="small-button" disabled={game.locationId !== "banditenlager" || (!game.flags.includes("bandit-defeated") && !game.flags.includes("goods-found"))} onClick={() => act("gather:leather")}>Rohleder bergen · Lager</button></div><h2>Rezeptbuch</h2><div className="system-grid">{RECIPES.map((recipe) => { const rank = game.professions?.[recipe.profession] ?? 0; const enough = recipe.materials.every((material) => (player.inventory.find((item) => item.id === material.id)?.quantity ?? 0) >= material.quantity); return <div className="system-card" key={recipe.id}><div className="section-head"><strong>{recipe.name}</strong><span className="tag">{recipe.professionName} · {rank}/5</span></div><p>{recipe.output.description}</p><small>{recipe.materials.map((material) => `${player.inventory.find((item) => item.id === material.id)?.quantity ?? 0}/${material.quantity} ${material.id}`).join(" · ")} · Werkstattkosten {recipe.fee} M</small><button className="small-button" disabled={!!game.combat || game.locationId !== "aurelion-werkstatt" || rank < recipe.requiredRank || !enough || player.coins < recipe.fee} onClick={() => act(`craft:${recipe.id}`)}>Herstellen</button></div>; })}</div><h2>Rucksackvorräte</h2>{player.inventory.filter((item) => ["herbs", "wood", "iron-ore", "leather"].includes(item.id)).map((item) => <div className="item-row" key={item.id}><strong>{item.name}</strong><span>{item.quantity} Stück</span></div>)}{player.inventory.every((item) => !["herbs", "wood", "iron-ore", "leather"].includes(item.id)) && <p className="empty-state">Du trägst noch keine Handwerksmaterialien bei dir.</p>}</section>}
    {tab === "Erkundung" && <section className="content-card"><h1>Erkundung und Dungeons</h1><p className="muted">Die vergessenen Ruinen östlich von Aurelion führen über mehrere Räume in eine versiegelte Krypta. Fallen, Runenmechanismen und ein Wächter sichern den Weg.</p><div className="dungeon-steps">{[{id:"ruins-discovered",name:"Versunkene Pforte",description:"Den versteckten Zugang im Wald entdecken."},{id:"ruins-glyph-read",name:"Runenfolge verstehen",description:"Die Zeichen an der Pforte entschlüsseln."},{id:"ruins-trap-disarmed",name:"Falle entschärfen",description:"Den Mechanismus sichern."},{id:"ruins-looted",name:"Halle der Echos",description:"Die Nischen durchsuchen und den Kryptazugang öffnen."},{id:"crypt-guardian-defeated",name:"Runenwächter",description:"Den Wächter in der Tiefenkammer besiegen."}].map((step,index) => <div className="dungeon-step" key={step.id}><span className={game.flags.includes(step.id) ? "step-marker complete" : "step-marker"}>{game.flags.includes(step.id) ? "✓" : index+1}</span><div><strong>{step.name}</strong><p>{step.description}</p></div></div>)}</div><div className="item-actions"><button className="small-button" disabled={game.locationId !== "waldpfad"} onClick={() => act("explore:ruins")}>Ruinen im Wald suchen</button><button className="small-button" disabled={game.locationId !== "ruinenpforte"} onClick={() => act("ruins:inspect")}>Runen untersuchen</button><button className="small-button" disabled={game.locationId !== "ruinenpforte" || !game.flags.includes("ruins-glyph-read")} onClick={() => act("ruins:disarm")}>Falle entschärfen</button><button className="small-button" disabled={game.locationId !== "ruinenhalle" || !game.flags.includes("ruins-trap-disarmed")} onClick={() => act("ruins:loot")}>Halle durchsuchen</button><button className="small-button" disabled={game.locationId !== "kryptakammer" || game.flags.includes("crypt-guardian-defeated")} onClick={() => act("start-combat")}>Runenwächter herausfordern</button></div></section>}
    {tab === "Weltkarte" && <section className="content-card"><h1>Bekannte Orte</h1><p className="muted">Wähle einen bekannten Ort, um dorthin zu reisen.</p><div className="map-list">{Object.entries(LOCATIONS).filter(([id]) => discoveredLocations.has(id as LocationId) || id === game.locationId).map(([id, place]) => <button key={id} className={game.locationId === id ? "map-place current" : "map-place"} disabled={!!game.combat || !reachableLocations.has(id as LocationId)} onClick={() => act(`travel:${id}`)}><strong>{place.name}</strong><small>{place.district}{game.locationId === id ? " · Dein Standort" : reachableLocations.has(id as LocationId) ? " · Erreichbar" : " · Noch nicht erreichbar"}</small></button>)}</div></section>}
    {tab === "Chronik" && <section className="content-card"><h1>Chronik</h1><div className="log-list full-log">{[...game.logs].reverse().map((entry) => <div className="log-entry" key={entry.id}><time>Tag {entry.day} · {fmtTime(entry.hour,entry.minute)} · {entry.kind.toLocaleUpperCase("de-DE")}</time>{entry.text}</div>)}</div></section>}
    {tab === "Einstellungen" && <section className="content-card"><h1>Einstellungen</h1>
      <div className="setting-row"><div><strong>Spielmenü</strong><p>Zurück zum Startbildschirm oder den separaten Entwicklerspielstand öffnen.</p></div><div className="item-actions"><button className="small-button" onClick={() => setShowStartMenu(true)}>Startmenü</button>{gameMode === "normal" ? <button className="small-button" onClick={openDeveloperMode}>Entwicklermodus öffnen</button> : <button className="small-button" onClick={() => { setGame(loadGame()); setGameMode("normal"); setShowStartMenu(false); }}>Normales Spiel laden</button>}</div></div>
      <div className="setting-row"><div><strong>Lokaler Spielstand</strong><p>Automatische Speicherung auf diesem Gerät ist aktiv.</p></div><span className="tag">Gespeichert</span></div><div className="setting-row"><div><strong>Sicherung exportieren</strong><p>Lade deinen Charakter, das Inventar und den Questfortschritt als JSON-Datei herunter.</p></div><button className="small-button" onClick={exportSave}>Exportieren</button></div><div className="setting-row"><div><strong>Sicherung importieren</strong><p>Stelle einen zuvor exportierten Arkanum-Spielstand auf diesem Gerät wieder her.</p><input className="file-input" type="file" accept=".json,application/json" onChange={(event) => importSave(event.currentTarget.files?.[0])} /></div></div>{saveNotice && <div className="system-message">{saveNotice}</div>}<div className="setting-row"><div><strong>Neues Abenteuer beginnen</strong><p>Der aktuelle Charakter und Verlauf werden gelöscht.</p></div><button className="danger-button" onClick={() => setShowResetConfirm(true)}>Spielstand löschen</button></div>{showResetConfirm && <div className="system-message"><p>Den gesamten Spielstand wirklich löschen?</p><button className="danger-button" onClick={resetAdventure}>Ja, löschen</button> <button className="small-button" onClick={() => setShowResetConfirm(false)}>Abbrechen</button></div>}<p className="hint">KI-Dialoge, Cloud-Speicherung und geräteübergreifende Spielstände sind noch nicht angeschlossen. Der Prototyp funktioniert ohne Konto und API-Schlüssel.</p></section>}
    <nav className="main-navigation" aria-label="Hauptnavigation">
      {NAV_ITEMS.map((item) => <button key={item.id} className="main-nav-item" aria-pressed={activeSection === item.id} onClick={() => setTab(SECTION_TABS[item.id][0])}>
        <NavigationIcon name={item.id}/><span>{item.label}</span>
      </button>)}
    </nav>
    <footer className="footer-note">ARKANUM · EIN ABENTEUER IM KÖNIGREICH ARTEMIS</footer>
  </main>;
}
