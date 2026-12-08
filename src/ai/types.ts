import type { GameState } from "../game/types";

export interface GameMasterRequest {
  playerText: string;
  stateSummary: Pick<GameState, "locationId" | "day" | "hour" | "minute" | "flags" | "questStatus">;
  recentHistory: string[];
}
export interface GameMasterProposal {
  narration: string;
  suggestedActions?: string[];
  stateChangeProposal?: unknown;
}
/** KI darf erzählen und Aktionen vorschlagen; jede Zustandsänderung muss die Engine validieren. */
export interface GameMasterAdapter {
  narrate(request: GameMasterRequest): Promise<GameMasterProposal>;
}

export interface PlayerIntent {
  command: string | null;
  message?: string;
}
