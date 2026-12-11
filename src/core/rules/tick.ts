import { domainEvent, type DomainEvent } from '../events/domain-events';
import type { Balance } from '../model/balance';
import type { CharacterCatalog } from '../model/character';
import { epochMs, type EpochMs } from '../model/epoch';
import type { Pet } from '../model/pet';
import { AgeMinutes, Happiness, Hunger, poopCount } from '../model/values';
import type { RandomSource } from '../random';
import { isOldAge, nextStage, selectCharacter, stageBoundaryMinutes } from './evolution';
import { needsAttention } from './needs-attention';

export const MINUTE_MS = 60_000;

export interface AdvanceOptions {
  readonly balance: Balance;
  readonly catalog: CharacterCatalog;
  readonly random: RandomSource;
  /** Marca temporal del primer minuto simulado. */
  readonly now: EpochMs;
}

export interface AdvanceResult {
  readonly pet: Pet;
  readonly events: readonly DomainEvent[];
}

const randomBetween = (min: number, max: number, random: RandomSource): number => {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  if (high <= low) {
    return Math.max(1, low);
  }
  return low + Math.floor(random.next() * (high - low + 1));
};

export const isSleepingHour = (at: EpochMs, balance: Balance): boolean => {
  const hour = new Date(at).getHours();
  if (balance.sleepStartHour === balance.sleepEndHour) {
    return false;
  }
  return balance.sleepStartHour < balance.sleepEndHour
    ? hour >= balance.sleepStartHour && hour < balance.sleepEndHour
    : hour >= balance.sleepStartHour || hour < balance.sleepEndHour;
};

export const isFakeCallWindow = (ageMinutes: number, balance: Balance): boolean =>
  balance.fakeCallEveryMinutes > 0 &&
  balance.fakeCallWindowMinutes > 0 &&
  ageMinutes % balance.fakeCallEveryMinutes < balance.fakeCallWindowMinutes;

const evolveIfDue = (pet: Pet, at: EpochMs, options: AdvanceOptions): AdvanceResult | null => {
  if (pet.stage === 'dead') {
    return null;
  }

  const boundary = stageBoundaryMinutes(pet.stage, options.balance);
  if (boundary === null || pet.ageMinutes < boundary) {
    return null;
  }

  const target = nextStage(pet.stage);
  if (target === null) {
    return null;
  }

  const character = selectCharacter(pet, target, options.catalog);
  if (character === null) {
    return null;
  }

  return {
    pet: { ...pet, stage: target, characterId: character, activity: 'idle' },
    events: [domainEvent('evolved', at, { stage: target, character })],
  };
};

const applySleep = (pet: Pet, at: EpochMs): AdvanceResult | null => {
  if (pet.stage === 'egg' || pet.stage === 'dead') {
    return null;
  }

  const shouldSleep = pet.lightsOff;

  if (shouldSleep && pet.activity !== 'sleeping') {
    return {
      pet: { ...pet, activity: 'sleeping' },
      events: [domainEvent('slept', at)],
    };
  }

  if (!shouldSleep && pet.activity === 'sleeping') {
    return { pet: { ...pet, activity: 'idle' }, events: [domainEvent('woke', at)] };
  }

  return null;
};

const applyDecay = (pet: Pet, at: EpochMs, balance: Balance): Pet => {
  const sleeping = pet.activity === 'sleeping';
  const night = isSleepingHour(at, balance);
  const hungerRate = sleeping ? balance.sleepDecayMultiplier : 1;
  const happinessRate = sleeping ? balance.sleepDecayMultiplier : night && !pet.lightsOff ? 1.5 : 1;

  let hungerCarry = pet.timers.hungerCarryMinutes + hungerRate;
  let happinessCarry = pet.timers.happinessCarryMinutes + happinessRate;
  let hunger = pet.hunger;
  let happiness = pet.happiness;

  while (hungerCarry >= balance.hungerDecayMinutes) {
    hunger = Hunger.clamp(hunger - 1);
    hungerCarry -= balance.hungerDecayMinutes;
  }

  while (happinessCarry >= balance.happinessDecayMinutes) {
    happiness = Happiness.clamp(happiness - 1);
    happinessCarry -= balance.happinessDecayMinutes;
  }

  return {
    ...pet,
    hunger,
    happiness,
    timers: {
      ...pet.timers,
      hungerCarryMinutes: hungerCarry,
      happinessCarryMinutes: happinessCarry,
    },
  };
};

const applyPoop = (pet: Pet, at: EpochMs, options: AdvanceOptions): AdvanceResult => {
  const minutes = pet.timers.minutesUntilPoop - 1;

  if (minutes > 0) {
    return {
      pet: { ...pet, timers: { ...pet.timers, minutesUntilPoop: minutes } },
      events: [],
    };
  }

  const nextPoop = poopCount(pet.poop + 1);
  const reset = randomBetween(
    options.balance.poopIntervalMinutesMin,
    options.balance.poopIntervalMinutesMax,
    options.random,
  );

  const next: Pet = {
    ...pet,
    poop: nextPoop,
    timers: { ...pet.timers, minutesUntilPoop: reset },
  };

  return nextPoop === pet.poop
    ? { pet: next, events: [] }
    : { pet: next, events: [domainEvent('pooped', at, { total: nextPoop })] };
};

const applySickness = (pet: Pet, at: EpochMs, options: AdvanceOptions): AdvanceResult => {
  if (pet.sick) {
    return {
      pet: { ...pet, timers: { ...pet.timers, sickMinutes: pet.timers.sickMinutes + 1 } },
      events: [],
    };
  }

  const ratePerHour = Math.min(
    options.balance.sicknessMaxPerHour,
    options.balance.sicknessBasePerHour +
      options.balance.sicknessPerPoopPerHour * pet.poop +
      (pet.hunger === 0 ? options.balance.sicknessHungerPerHour : 0),
  );

  if (options.random.next() < ratePerHour / 60) {
    return {
      pet: { ...pet, sick: true, timers: { ...pet.timers, sickMinutes: 0 } },
      events: [domainEvent('got-sick', at)],
    };
  }

  return { pet, events: [] };
};

const applyAttention = (
  pet: Pet,
  at: EpochMs,
  options: AdvanceOptions,
  absence: boolean,
): AdvanceResult => {
  const needy = needsAttention(pet);
  const fake = !needy && isFakeCallWindow(pet.ageMinutes, options.balance);

  if (!needy && !fake) {
    return pet.attentionSince === null
      ? { pet, events: [] }
      : { pet: { ...pet, attentionSince: null }, events: [] };
  }

  if (pet.attentionSince === null) {
    return {
      pet: { ...pet, attentionSince: at },
      events: [domainEvent('attention', at, { kind: needy ? 'need' : 'fake' })],
    };
  }

  const waited = at - pet.attentionSince;
  if (waited < options.balance.careMistakeAfterMinutes * MINUTE_MS) {
    return { pet, events: [] };
  }

  const cap = absence ? options.balance.absenceMaxCareMistakes : Number.MAX_SAFE_INTEGER;
  const mistakes = Math.min(cap, pet.careMistakes + 1);
  const events =
    mistakes > pet.careMistakes ? [domainEvent('care-mistake', at, { total: mistakes })] : [];

  return {
    pet: { ...pet, careMistakes: mistakes, attentionSince: at },
    events,
  };
};

const die = (pet: Pet, at: EpochMs, cause: 'neglect' | 'sickness' | 'old-age'): AdvanceResult => ({
  pet: {
    ...pet,
    stage: 'dead',
    activity: 'dead',
    sick: false,
    attentionSince: null,
    fakeCallUntil: null,
    deathCause: cause,
  },
  events: [domainEvent('died', at, { cause })],
});

const applyDeath = (
  pet: Pet,
  at: EpochMs,
  options: AdvanceOptions,
  absence: boolean,
): AdvanceResult => {
  const bothEmpty = pet.hunger === 0 && pet.happiness === 0;
  const neglectMinutes = bothEmpty ? pet.timers.neglectMinutes + 1 : 0;
  const sickMinutes = pet.sick ? pet.timers.sickMinutes + 1 : 0;

  const neglectLimit = options.balance.neglectDeathHours * 60;
  const sicknessLimit = options.balance.sicknessDeathHours * 60;

  if (!absence) {
    if (neglectMinutes >= neglectLimit) {
      return die(pet, at, 'neglect');
    }
    if (sickMinutes >= sicknessLimit) {
      return die(pet, at, 'sickness');
    }
  }

  const cappedNeglect = absence
    ? Math.min(neglectMinutes, Math.max(0, neglectLimit - 1))
    : neglectMinutes;
  const cappedSick = absence ? Math.min(sickMinutes, Math.max(0, sicknessLimit - 1)) : sickMinutes;

  const next: Pet = {
    ...pet,
    timers: {
      ...pet.timers,
      neglectMinutes: cappedNeglect,
      sickMinutes: cappedSick,
    },
  };

  if (isOldAge(next, options.balance)) {
    return die(next, at, 'old-age');
  }

  return { pet: next, events: [] };
};

const tickMinute = (
  pet: Pet,
  at: EpochMs,
  options: AdvanceOptions,
  absence: boolean,
): AdvanceResult => {
  if (pet.stage === 'dead') {
    return { pet, events: [] };
  }

  const events: DomainEvent[] = [];
  let next: Pet = { ...pet, ageMinutes: AgeMinutes.clamp(pet.ageMinutes + 1) };

  const evolution = evolveIfDue(next, at, options);
  if (evolution !== null) {
    next = evolution.pet;
    events.push(...evolution.events);
  }

  if (next.stage === 'egg') {
    return { pet: next, events };
  }

  const sleep = applySleep(next, at);
  if (sleep !== null) {
    next = sleep.pet;
    events.push(...sleep.events);
  }

  next = applyDecay(next, at, options.balance);

  const poop = applyPoop(next, at, options);
  next = poop.pet;
  events.push(...poop.events);

  const sickness = applySickness(next, at, options);
  next = sickness.pet;
  events.push(...sickness.events);

  const attention = applyAttention(next, at, options, absence);
  next = attention.pet;
  events.push(...attention.events);

  const death = applyDeath(next, at, options, absence);
  next = death.pet;
  events.push(...death.events);

  return { pet: next, events };
};

/**
 * Avanza la simulación en pasos de un minuto de juego.
 * El tiempo se acota a la ventana de ausencia configurada.
 */
export const advanceTime = (
  pet: Pet,
  elapsedMs: number,
  options: AdvanceOptions,
): AdvanceResult => {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || pet.stage === 'dead') {
    return { pet, events: [] };
  }

  const totalMinutes = Math.floor(elapsedMs / MINUTE_MS);
  const capMinutes = Math.max(0, Math.floor(options.balance.absenceCapHours * 60));
  const minutes = Math.min(totalMinutes, capMinutes);
  const absence = totalMinutes > capMinutes;

  let current = pet;
  const events: DomainEvent[] = [];

  for (let minute = 0; minute < minutes && current.stage !== 'dead'; minute += 1) {
    const at = epochMs(options.now + minute * MINUTE_MS);
    const result = tickMinute(current, at, options, absence);
    current = result.pet;
    events.push(...result.events);
  }

  return { pet: current, events };
};
