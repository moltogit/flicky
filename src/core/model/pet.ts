import type { EpochMs } from './epoch';
import type { CharacterId, PetId } from './ids';
import type { AgeMinutes, Discipline, Happiness, Hunger, PoopCount, Weight } from './values';
import { AgeMinutes as AgeMinutesType, Discipline as DisciplineType } from './values';

export type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'dead';

export type Activity =
  'idle' | 'eating' | 'playing' | 'refusing' | 'sleeping' | 'sick' | 'evolving' | 'dead';

export type DeathCause = 'old-age' | 'neglect' | 'sickness';

export interface PetTimers {
  /** Minutos acumulados hacia el siguiente corazón de hambre. */
  readonly hungerCarryMinutes: number;
  /** Minutos acumulados hacia el siguiente corazón de felicidad. */
  readonly happinessCarryMinutes: number;
  /** Minutos restantes para la siguiente caca. */
  readonly minutesUntilPoop: number;
  /** Minutos seguidos enfermo. */
  readonly sickMinutes: number;
  /** Minutos seguidos con hambre y felicidad a cero. */
  readonly neglectMinutes: number;
  /** Ciclo de llamada falsa en el que ya se regañó. */
  readonly lastScoldedCycle: number | null;
}

export const createPetTimers = (poopAfterMinutes: number): PetTimers => {
  if (!Number.isFinite(poopAfterMinutes) || poopAfterMinutes <= 0) {
    throw new RangeError(`poopAfterMinutes debe ser positivo; recibido ${poopAfterMinutes}`);
  }

  return {
    hungerCarryMinutes: 0,
    happinessCarryMinutes: 0,
    minutesUntilPoop: poopAfterMinutes,
    sickMinutes: 0,
    neglectMinutes: 0,
    lastScoldedCycle: null,
  };
};

export interface Pet {
  readonly id: PetId;
  readonly generation: number;
  readonly characterId: CharacterId;
  readonly stage: Stage;
  readonly activity: Activity;
  readonly bornAt: EpochMs;
  readonly ageMinutes: AgeMinutes;
  readonly hunger: Hunger;
  readonly happiness: Happiness;
  readonly discipline: Discipline;
  readonly weight: Weight;
  readonly sick: boolean;
  readonly poop: PoopCount;
  readonly careMistakes: number;
  readonly attentionSince: EpochMs | null;
  readonly fakeCallUntil: EpochMs | null;
  readonly lightsOff: boolean;
  readonly deathCause: DeathCause | null;
  readonly timers: PetTimers;
}

export interface LifeRecord {
  readonly characterId: CharacterId;
  readonly generation: number;
  readonly ageMinutes: AgeMinutes;
  readonly cause: DeathCause;
  readonly careScore: number;
  readonly endedAt: EpochMs;
}

export interface NewPet {
  readonly id: PetId;
  readonly generation: number;
  readonly characterId: CharacterId;
  readonly bornAt: EpochMs;
  readonly hunger: Hunger;
  readonly happiness: Happiness;
  readonly weight: Weight;
  readonly poopAfterMinutes?: number;
}

export const createPet = (seed: NewPet): Pet => {
  if (!Number.isInteger(seed.generation) || seed.generation < 1) {
    throw new RangeError(`generation debe ser un entero positivo; recibido ${seed.generation}`);
  }

  return {
    id: seed.id,
    generation: seed.generation,
    characterId: seed.characterId,
    stage: 'egg',
    activity: 'idle',
    bornAt: seed.bornAt,
    ageMinutes: AgeMinutesType.of(0),
    hunger: seed.hunger,
    happiness: seed.happiness,
    discipline: DisciplineType.of(0),
    weight: seed.weight,
    sick: false,
    poop: 0,
    careMistakes: 0,
    attentionSince: null,
    fakeCallUntil: null,
    lightsOff: false,
    deathCause: null,
    timers: createPetTimers(seed.poopAfterMinutes ?? 180),
  };
};
