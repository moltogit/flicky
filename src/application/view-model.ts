import type { CharacterId } from '../core/model/ids';
import type { Activity, Pet, Stage } from '../core/model/pet';
import { Happiness, Hunger } from '../core/model/values';
import { needsAttention } from '../core/rules/needs-attention';

/**
 * Proyección lista para pintar. No contiene texto traducible ni detalles
 * de render: la UI decide formato, idioma y animación.
 */
export interface PetViewModel {
  readonly characterId: CharacterId;
  readonly stage: Stage;
  readonly activity: Activity;
  readonly generation: number;
  readonly ageMinutes: number;
  readonly hunger: number;
  readonly hungerMax: number;
  readonly happiness: number;
  readonly happinessMax: number;
  readonly discipline: number;
  readonly weight: number;
  readonly sick: boolean;
  readonly poop: number;
  readonly sleeping: boolean;
  readonly lightsOff: boolean;
  readonly needsAttention: boolean;
}

export const toViewModel = (pet: Pet): PetViewModel => ({
  characterId: pet.characterId,
  stage: pet.stage,
  activity: pet.activity,
  generation: pet.generation,
  ageMinutes: pet.ageMinutes,
  hunger: pet.hunger,
  hungerMax: Hunger.max,
  happiness: pet.happiness,
  happinessMax: Happiness.max,
  discipline: pet.discipline,
  weight: pet.weight,
  sick: pet.sick,
  poop: pet.poop,
  sleeping: pet.activity === 'sleeping',
  lightsOff: pet.lightsOff,
  needsAttention: needsAttention(pet),
});
