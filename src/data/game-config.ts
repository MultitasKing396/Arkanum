import type { LocationId } from "@/game/types";

export const RACES = ["Mensch", "Elf", "Zwerg", "Ork"] as const;
export const CLASSES = ["Krieger", "Schurke", "Magier", "Waldläufer", "Kleriker", "Barde"] as const;

export const STARTING_CITY = {
  id: "aurelion", name: "Aurelion", kingdom: "Artemis", population: 50_000, rings: 3,
  districts: {
    outer: ["Bürgerquartier", "Handwerkerviertel", "Schankviertel", "Kleiner Markt", "Reisendenviertel", "Alter Friedhof"],
    middle: ["Großmarktviertel", "Gildenviertel", "Kontorviertel", "Akademieviertel", "Heiler- und Wachviertel", "Oberes Wohn- und Schankviertel"],
    inner: ["Königliches Viertel", "Adelsviertel", "Tempelbezirk", "Verwaltungsviertel", "Gardebezirk"],
  },
} as const;

export const STARTING_SCENE: { id: string; locationId: LocationId; district: string; hour: number; minute: number; season: string } = {
  id: "aurelion-grossmarkt", locationId: "aurelion-grossmarkt", district: "Großmarktviertel", hour: 8, minute: 0, season: "Frühling",
};
