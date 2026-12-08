import type { GameState, GameAction } from "../game/types";
import type { GameMasterRequest, GameMasterProposal, PlayerIntent } from "./types";

/** Offline intent routing: it can only select actions already offered by the engine. */
export function interpretPlayerIntent(text: string, state: GameState, actions: GameAction[]): PlayerIntent {
  const value = text.trim().toLocaleLowerCase("de-DE");
  if (!value) return { command: null, message: "Formuliere bitte eine Handlung." };
  if (/\b(angreifen|attackiere|schlag zu)\b/.test(value) && state.combat) return { command: actions.find((a) => a.command === "attack")?.command ?? null };
  if (/\b(verteidigen|deckung|schützen)\b/.test(value) && state.combat) return { command: actions.find((a) => a.command === "defend")?.command ?? null };
  if (/\b(fliehen|flucht|wegrennen)\b/.test(value) && state.combat) return { command: actions.find((a) => a.command === "flee")?.command ?? null };
  if (/\b(heiltrank|trank trinken)\b/.test(value) && state.combat) return { command: actions.find((a) => a.command === "potion" && !a.disabled)?.command ?? null };
  const people = ["mara","orin","liva","kael","seren","bruna","elian","celene","ava"];
  const person = people.find((name) => new RegExp(`\\b${name}\\b`).test(value));
  if (person && /\b(sprich|rede|frage|frag|unterhalte|gespräch|gespraech)\b/.test(value)) {
    const command = `talk:${person}`;
    return { command: actions.some((a) => a.command === command) ? command : null, message: "Diese Person ist gerade nicht an diesem Ort oder bietet kein passendes Gespräch an." };
  }
  const destinations = [
    { pattern: /\b(gildenhaus|gildenviertel|gilde|auftrag)\b/, terms: ["gilde","auftrag"] },
    { pattern: /\b(schenke|taverne|kupferne[nr]? fuchs)\b/, terms: ["schenke"] },
    { pattern: /\b(großmarkt|markt|händler|haendler)\b/, terms: ["markt","händler"] },
    { pattern: /\b(osttor|stadttor|tor)\b/, terms: ["osttor","stadttor"] },
    { pattern: /\b(waldpfad|wald|waldweg)\b/, terms: ["waldpfad","wald"] },
    { pattern: /\b(akademie|magister|runen)\b/, terms: ["akademie","runen"] },
    { pattern: /\b(werkstatt|schmied|schmiede)\b/, terms: ["werkstatt","schmied"] },
    { pattern: /\b(rathaus|verwaltung)\b/, terms: ["rathaus","verwaltung"] },
    { pattern: /\b(tempel|heiler|heilerin)\b/, terms: ["tempel","heiler"] },
  ];
  for (const destination of destinations) if (destination.pattern.test(value)) {
    const action = actions.find((a) => a.command.startsWith("travel:") && destination.terms.some((term) => a.label.toLocaleLowerCase("de-DE").includes(term) || a.command.includes(term)));
    if (action) return { command: action.command };
  }
  if (/\b(spur|abdruck|fährte|faehrte|untersuchen|suchen)\b/.test(value) && state.locationId === "waldpfad") {
    const action = actions.find((a) => a.command === "tracks");
    if (action) return { command: action.command };
  }
  return { command: null, message: "Der lokale Spielleiter kann diese Absicht keiner aktuell verfügbaren Aktion sicher zuordnen. Nutze die Aktionsvorschläge oder formuliere dein Ziel genauer." };
}

/** Deterministic offline narrator used as a safe fallback; it is not an LLM. */
export class OfflineGameMasterAdapter {
  async narrate(request: GameMasterRequest): Promise<GameMasterProposal> {
    const place = request.stateSummary.locationId.replaceAll("-", " ");
    return {
      narration: `Du befindest dich in ${place}. Tag ${request.stateSummary.day}, ${String(request.stateSummary.hour).padStart(2,"0")}:${String(request.stateSummary.minute).padStart(2,"0")} Uhr. Deine Entscheidungen bestimmen den weiteren Verlauf.`,
      suggestedActions: request.recentHistory.slice(-3),
    };
  }
}
