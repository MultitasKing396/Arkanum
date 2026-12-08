export type RollResult = {
  die: number; modifier: number; total: number; difficulty: number;
  success: boolean; critical?: boolean; fumble?: boolean;
};

export function rollD20(modifier: number, difficulty: number, random = Math.random): RollResult {
  if (!Number.isInteger(difficulty) || difficulty < 1) throw new Error("Difficulty must be a positive integer.");
  const die = Math.floor(random() * 20) + 1;
  const total = die + modifier;
  return { die, modifier, total, difficulty, success: total >= difficulty, critical: die === 20, fumble: die === 1 };
}
export function attributeModifier(attribute: number): number {
  if (!Number.isInteger(attribute) || attribute < 1 || attribute > 30) throw new Error("Attribute must be an integer between 1 and 30.");
  return Math.floor((attribute - 10) / 2);
}
export const DIFFICULTIES = {
  veryEasy: 5, easy: 10, normal: 12, demanding: 15,
  hard: 18, veryHard: 22, extreme: 25, extraordinary: 30,
} as const;
