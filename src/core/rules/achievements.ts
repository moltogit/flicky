import type { Save } from '../model/save';

export type AchievementId =
  | 'hatched'
  | 'first-meal'
  | 'first-play'
  | 'adult'
  | 'discipline-100'
  | 'generation-3'
  | 'perfect-care'
  | 'collector';

export const ACHIEVEMENT_IDS: readonly AchievementId[] = [
  'hatched',
  'first-meal',
  'first-play',
  'adult',
  'discipline-100',
  'generation-3',
  'perfect-care',
  'collector',
];

/**
 * Logros derivados del estado persistido. Son idempotentes: se evalúan
 * tras cada comando y solo se añaden los que faltan.
 */
export const evaluateAchievements = (save: Save): AchievementId[] => {
  const pet = save.pet;
  const earned: AchievementId[] = [];

  if (pet.stage !== 'egg' || save.history.length > 0) {
    earned.push('hatched');
  }
  if (save.stats.meals >= 1) {
    earned.push('first-meal');
  }
  if (save.stats.games >= 1) {
    earned.push('first-play');
  }
  if (pet.stage === 'adult') {
    earned.push('adult');
  }
  if (pet.discipline >= 100) {
    earned.push('discipline-100');
  }
  if (pet.generation >= 3) {
    earned.push('generation-3');
  }
  if (save.history.some((record) => record.careScore >= 100)) {
    earned.push('perfect-care');
  }
  if (save.unlocked.length >= 6) {
    earned.push('collector');
  }

  return earned;
};
