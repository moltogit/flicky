import type { Pet } from '../model/pet';
import { POOP_MAX } from '../model/values';

/** La mascota reclama atención si tiene una necesidad sin cubrir. */
export const needsAttention = (pet: Pet): boolean =>
  pet.stage !== 'egg' &&
  pet.stage !== 'dead' &&
  (pet.hunger === 0 || pet.happiness === 0 || pet.poop >= POOP_MAX || pet.sick);
