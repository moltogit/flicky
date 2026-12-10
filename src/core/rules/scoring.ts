import type { Pet } from '../model/pet';

/** Puntuación de cuidado 0–100; 0 errores = 100. */
export const careScorePercent = (pet: Pet, maxMistakes = 10): number => {
  const score = Math.max(0, Math.min(1, 1 - pet.careMistakes / maxMistakes));
  return Math.round(score * 100);
};
