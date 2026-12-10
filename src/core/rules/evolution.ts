import type { Balance } from '../model/balance';
import type { CharacterCatalog, EvolvableStage, EvolutionCriteria } from '../model/character';
import type { CharacterId } from '../model/ids';
import type { Pet, Stage } from '../model/pet';

export const nextStage = (stage: Stage): EvolvableStage | null => {
  switch (stage) {
    case 'egg':
      return 'baby';
    case 'baby':
      return 'child';
    case 'child':
      return 'teen';
    case 'teen':
      return 'adult';
    case 'adult':
    case 'dead':
      return null;
  }
};

/** Edad absoluta (minutos desde el nacimiento) a la que termina cada etapa. */
export const stageBoundaryMinutes = (stage: Stage, balance: Balance): number | null => {
  const baby = balance.eggHatchMinutes;
  const child = baby + balance.babyMinutes;
  const teen = child + balance.childMinutes;
  const adult = teen + balance.teenMinutes;

  switch (stage) {
    case 'egg':
      return baby;
    case 'baby':
      return child;
    case 'child':
      return teen;
    case 'teen':
      return adult;
    case 'adult':
    case 'dead':
      return null;
  }
};

export const adultEntryMinutes = (balance: Balance): number =>
  balance.eggHatchMinutes + balance.babyMinutes + balance.childMinutes + balance.teenMinutes;

/** Longevidad adulta: mejor cuidado, más días. */
export const adultLifespanMinutes = (pet: Pet, balance: Balance): number => {
  const care = Math.max(0, Math.min(1, 1 - pet.careMistakes / 10));
  const days = balance.adultMinDays + care * (balance.adultMaxDays - balance.adultMinDays);
  return days * 24 * 60;
};

export const isOldAge = (pet: Pet, balance: Balance): boolean =>
  pet.stage === 'adult' &&
  pet.ageMinutes >= adultEntryMinutes(balance) + adultLifespanMinutes(pet, balance);

export const meetsCriteria = (pet: Pet, criteria: EvolutionCriteria | undefined): boolean => {
  if (criteria === undefined) {
    return true;
  }
  if (criteria.maxCareMistakes !== undefined && pet.careMistakes > criteria.maxCareMistakes) {
    return false;
  }
  if (criteria.minDiscipline !== undefined && pet.discipline < criteria.minDiscipline) {
    return false;
  }
  if (criteria.maxWeight !== undefined && pet.weight > criteria.maxWeight) {
    return false;
  }
  return true;
};

/**
 * Elige el personaje de la siguiente etapa según la tabla del pack:
 * candidatos con `from` que incluya el personaje actual, evaluados por
 * prioridad ascendente. Si ninguno cumple, cae al último (peor cuidado).
 */
export const selectCharacter = (
  pet: Pet,
  target: EvolvableStage,
  catalog: CharacterCatalog,
): CharacterId | null => {
  const candidates = catalog.filter(
    (character) => character.stage === target && character.evolution.from.includes(pet.characterId),
  );

  if (candidates.length === 0) {
    return null;
  }

  const sorted = [...candidates].sort(
    (a, b) =>
      (a.evolution.criteria?.priority ?? Number.MAX_SAFE_INTEGER) -
      (b.evolution.criteria?.priority ?? Number.MAX_SAFE_INTEGER),
  );

  for (const candidate of sorted) {
    if (meetsCriteria(pet, candidate.evolution.criteria)) {
      return candidate.id;
    }
  }

  const fallback = sorted[sorted.length - 1];
  return fallback === undefined ? null : fallback.id;
};
