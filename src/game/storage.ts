import type { GameState } from "./types";

const SAVE_KEY = "arkanum-save-v1";

export function loadGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("version" in parsed) || parsed.version !== 1) return null;
    return parsed as GameState;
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
