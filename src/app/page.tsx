"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ATTRIBUTE_LABELS, BASE_ATTRIBUTES, CLASS_DESCRIPTIONS, POINT_BUDGET, RACE_DESCRIPTIONS, adjustAttribute, createCharacter, pointBuyCost } from "@/game/character";
import { LOCATIONS, NPCS } from "@/game/content";
import { availableActions, createNewGame, getReachableLocations, performAction } from "@/game/engine";
import { deleteDeveloperSave, deleteSave, loadDeveloperGame, loadGame, parseGameSave, saveDeveloperGame, saveGame } from "@/game/storage";
import type { Attributes, ClassOrigin, GameState, LocationId, Race } from "@/game/types";

type Tab = "Abenteuer" | "Charakter" | "Inventar" | "Quests" | "Begleiter" | "Weltkarte" | "Chronik" | "Einstellungen";
const TABS: Tab[] = ["Abenteuer", "Charakter", "Inventar", "Quests", "Begleiter", "Weltkarte", "Chronik", "Einstellungen"];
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
  const [game, setGame] = useState<GameState | null>(null);\n  const [gameMode, setGameMode] = useState<"normal" | "developer">("normal");\n  const [showStartMenu, setShowStartMenu] = useState(true);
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
  useEffect(() => { if (hydrated && game) saveGame(game); }, [game, hydrated]);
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
    setTab("Abenteuer");
  }
  function act(command: string) {
    if (game) setGame(performAction(game, command));
  }
  function submitFreeAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (freeText.trim()) { act(freeText); setFreeText(""); }
  }
  function resetAdventure() {
    deleteSave(); setGame(null); setTab("Abenteuer"); setShowResetConfirm(false); setSaveNotice(null);
    setCharacterName(""); setRace("Mensch"); setClassOrigin("Krieger"); setAttributes(BASE_ATTRIBUTES);
  }
  function exportSave() {
    if (!game) return;
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = player.name.normalize("NFKD").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 30) || "Charakter";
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
        setGame(restored); setTab("Abenteuer");
        setSaveNotice("Spielstand erfolgreich wiederhergestellt.");
      } catch {
        setSaveNotice("Import fehlgeschlagen: Die Datei ist kein gültiger Arkanum-Spielstand der Version 0.1.");
      }
    };
    reader.onerror = () => setSaveNotice("Die Sicherungsdatei konnte nicht gelesen werden.");
    reader.readAsText(file);
  }

  if (!hydrated) return <main className="app-shell"><div className="maker"><h1>✦ ARKANUM</h1><p>Die Welt wird vorbereitet …</p></div></main>;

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

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">✦</span> ARKANUM</div>
      <div className="top-stats">
        <div className="top-stat">ORT<strong>{currentLocation.name}</strong></div>
        <div className="top-stat">ZEIT<strong>Tag {game.day} · {fmtTime(game.hour, game.minute)}</strong></div>
        <div className="top-stat">LEBEN<strong>{player.hp}/{player.maxHp}</strong><div className="meter"><span style={{ width: `${player.hp / player.maxHp * 100}%` }} /></div></div>
        <div className="top-stat">MANA<strong>{player.mana}/{player.maxMana}</strong><div className="meter mana"><span style={{ width: `${player.mana / player.maxMana * 100}%` }} /></div></div>
        <div className="top-stat">MÜNZEN<strong>{player.coins} M</strong></div>
      </div>
    </header>
    <div className="game-toolbar"><span>{gameMode === "developer" ? "Entwickler-Spielstand" : "Normales Abenteuer"}</span><button className="small-button" onClick={() => setShowStartMenu(true)}>Startmenü</button>{gameMode === "normal" ? <button className="small-button" onClick={openDeveloperMode}>Entwicklermodus öffnen</button> : <button className="small-button" onClick={() => { setGame(loadGame()); setGameMode("normal"); }}>Normales Spiel laden</button>}</div>\n    <nav className="nav-tabs" aria-label="Spielbereiche">{TABS.map((entry) => <button key={entry} className="nav-tab" aria-pressed={tab === entry} onClick={() => setTab(entry)}>{entry}</button>)}</nav>

    {tab === "Abenteuer" && <div className="layout-grid">
      <section className="scene-card">
        <div className="scene-banner"><div><div className="eyebrow">{currentLocation.district}</div><h1>{currentLocation.name}</h1><p>{currentLocation.mood}</p></div></div>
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

    {tab === "Charakter" && <section className="content-card"><h1>{player.name}</h1><p>{player.race} · {player.classOrigin} · Stufe {player.level}</p><div className="stat-grid"><div>Erfahrung<strong>{player.xp} / {player.level * 100} XP</strong></div><div>Lebenspunkte<strong>{player.hp}/{player.maxHp}</strong></div><div>Mana<strong>{player.mana}/{player.maxMana}</strong></div><div>Angriff<strong>+{2 + Math.floor((player.attributes[player.classOrigin === "Magier" ? "intelligence" : player.classOrigin === "Schurke" || player.classOrigin === "Waldläufer" ? "dexterity" : "strength"]-10)/2) + (player.inventory.find((item)=>item.equipped && item.type==="weapon")?.attackBonus ?? 0)}</strong></div><div>Verteidigung<strong>{10 + Math.floor((player.attributes.dexterity-10)/2) + (player.inventory.find((item)=>item.equipped && item.type==="armor")?.defenseBonus ?? 0)}</strong></div></div><h2>Attribute</h2><div className="stat-grid">{Object.entries(ATTRIBUTE_LABELS).map(([key,label]) => <div key={key}>{label}<strong>{player.attributes[key as keyof Attributes]} ({Math.floor((player.attributes[key as keyof Attributes]-10)/2)})</strong></div>)}</div><p className="hint">Volks- und Klassenboni sind eingerechnet. Proben verwenden den jeweiligen Attributsmodifikator.</p></section>}
    {tab === "Inventar" && <section className="content-card"><h1>Inventar</h1><p className="muted">Gesamtgewicht: {weight.toFixed(1)} kg.</p>{player.inventory.map((item) => <div className="item-row" key={item.id}><div><strong>{item.name} {item.equipped && <span className="tag">Ausgerüstet</span>}</strong><small>{item.description} · {item.weight} kg · Menge: {item.quantity}</small></div><div className="item-actions">{(item.type === "weapon" || item.type === "armor") && <button className="small-button" disabled={game.combat !== null} onClick={() => act(`equip:${item.id}`)}>{item.equipped ? "Ablegen" : "Ausrüsten"}</button>}{item.heal && <button className="small-button" disabled={game.combat !== null || player.hp === player.maxHp} onClick={() => act(`use-item:${item.id}`)}>Benutzen</button>}{!item.equipped && item.type !== "quest" && game.locationId === "aurelion-grossmarkt" && <button className="small-button" disabled={game.combat !== null} onClick={() => act(`sell:${item.id}`)}>Verkaufen · {Math.max(1,Math.floor((item.value ?? 4)/2))} M</button>}</div></div>)}</section>}
    {tab === "Quests" && <section className="content-card"><h1>Auftragsbuch</h1>{game.questStatus === "not-started" ? <p className="empty-state">Du hast noch keinen Auftrag angenommen. Besuche das Gildenviertel und sieh dir das Auftragsbrett an.</p> : <div className="quest-mini"><span className="tag">{game.questStatus === "complete" ? "Abgeschlossen" : "Aktiv"}</span><h2>{questTitle}</h2><p>{game.questStatus === "complete" ? "Du hast die versiegelte Lieferung zu Mara zurückgebracht." : game.flags.includes("goods-found") ? "Kehre mit der Kiste zu Mara im Gildenhaus zurück." : "Finde die verschwundene Händlerlieferung auf dem Ostweg."}</p></div>}</section>}
    {tab === "Begleiter" && <section className="content-card"><h1>Begleiter</h1><p className="empty-state">Du reist derzeit allein. Begleiter mit eigenen Zielen, Fähigkeiten und Erinnerungen sind für einen späteren Abschnitt vorgesehen.</p></section>}
    {tab === "Weltkarte" && <section className="content-card"><h1>Bekannte Orte</h1><p className="muted">Wähle einen bekannten Ort, um dorthin zu reisen.</p><div className="map-list">{Object.entries(LOCATIONS).filter(([id]) => id !== "banditenlager" || game.questStatus !== "not-started" || game.flags.includes("heard-road-rumor")).map(([id, place]) => <button key={id} className={game.locationId === id ? "map-place current" : "map-place"} disabled={!!game.combat || !reachableLocations.has(id as LocationId)} onClick={() => act(`travel:${id}`)}><strong>{place.name}</strong><small>{place.district}{game.locationId === id ? " · Dein Standort" : reachableLocations.has(id as LocationId) ? " · Erreichbar" : " · Noch nicht erreichbar"}</small></button>)}</div></section>}
    {tab === "Chronik" && <section className="content-card"><h1>Chronik</h1><div className="log-list full-log">{[...game.logs].reverse().map((entry) => <div className="log-entry" key={entry.id}><time>Tag {entry.day} · {fmtTime(entry.hour,entry.minute)} · {entry.kind.toLocaleUpperCase("de-DE")}</time>{entry.text}</div>)}</div></section>}
    {tab === "Einstellungen" && <section className="content-card"><h1>Einstellungen</h1><div className="setting-row"><div><strong>Lokaler Spielstand</strong><p>Automatische Speicherung auf diesem Gerät ist aktiv.</p></div><span className="tag">Gespeichert</span></div><div className="setting-row"><div><strong>Sicherung exportieren</strong><p>Lade deinen Charakter, das Inventar und den Questfortschritt als JSON-Datei herunter.</p></div><button className="small-button" onClick={exportSave}>Exportieren</button></div><div className="setting-row"><div><strong>Sicherung importieren</strong><p>Stelle einen zuvor exportierten Arkanum-Spielstand auf diesem Gerät wieder her.</p><input className="file-input" type="file" accept=".json,application/json" onChange={(event) => importSave(event.currentTarget.files?.[0])} /></div></div>{saveNotice && <div className="system-message">{saveNotice}</div>}<div className="setting-row"><div><strong>Neues Abenteuer beginnen</strong><p>Der aktuelle Charakter und Verlauf werden gelöscht.</p></div><button className="danger-button" onClick={() => setShowResetConfirm(true)}>Spielstand löschen</button></div>{showResetConfirm && <div className="system-message"><p>Den gesamten Spielstand wirklich löschen?</p><button className="danger-button" onClick={resetAdventure}>Ja, löschen</button> <button className="small-button" onClick={() => setShowResetConfirm(false)}>Abbrechen</button></div>}<p className="hint">KI-Dialoge, Cloud-Speicherung und geräteübergreifende Spielstände sind noch nicht angeschlossen. Der Prototyp funktioniert ohne Konto und API-Schlüssel.</p></section>}
    <footer className="footer-note">ARKANUM · EIN ABENTEUER IM KÖNIGREICH ARTEMIS</footer>
  </main>;
}
