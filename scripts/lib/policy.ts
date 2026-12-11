import type { Balance } from '../../src/core/model/balance';
import type { EpochMs } from '../../src/core/model/epoch';
import type { Pet } from '../../src/core/model/pet';
import { Discipline, Happiness, Hunger, Weight, poopCount } from '../../src/core/model/values';
import { needsAttention } from '../../src/core/rules/needs-attention';

export type PolicyName = 'good' | 'average' | 'bad';

export interface Policy {
  readonly interval: number;
  readonly feedAt: number;
  readonly playAt: number;
  readonly clean: boolean;
  readonly cure: boolean;
  readonly scoldFake: boolean;
}

export const POLICIES: Record<PolicyName, Policy> = {
  good: { interval: 10, feedAt: 4, playAt: 4, clean: true, cure: true, scoldFake: true },
  average: { interval: 15, feedAt: 3, playAt: 2, clean: true, cure: true, scoldFake: false },
  bad: { interval: 120, feedAt: 0, playAt: 0, clean: false, cure: false, scoldFake: false },
};

/** Aplica una política de cuidado sintética sobre el estado tras un minuto. */
export const applyPolicy = (
  current: Pet,
  minute: number,
  start: EpochMs,
  balance: Balance,
  policy: Policy,
): Pet => {
  if (current.stage === 'egg' || current.stage === 'dead') {
    return current;
  }

  const hour = new Date(start + minute * 60_000).getHours();
  const lightsOff = hour >= balance.sleepStartHour || hour < balance.sleepEndHour;
  let next: Pet = current;

  if (next.lightsOff !== lightsOff) {
    next = { ...next, lightsOff };
  }

  if (minute % policy.interval !== 0) {
    return next;
  }

  if (next.sick && policy.cure) {
    next = { ...next, sick: false, timers: { ...next.timers, sickMinutes: 0 } };
  }
  if (next.hunger <= policy.feedAt) {
    next = {
      ...next,
      hunger: Hunger.clamp(next.hunger + 1),
      timers: { ...next.timers, hungerCarryMinutes: 0 },
    };
  }
  if (next.happiness <= policy.playAt) {
    next = {
      ...next,
      happiness: Happiness.clamp(next.happiness + 1),
      weight: Weight.clamp(next.weight + balance.weightPerGame),
    };
  }
  if (next.poop > 0 && policy.clean) {
    next = { ...next, poop: poopCount(next.poop - 1) };
  }
  if (policy.scoldFake && next.attentionSince !== null && !needsAttention(next)) {
    const cycle = Math.floor(next.ageMinutes / balance.fakeCallEveryMinutes);
    if (next.timers.lastScoldedCycle !== cycle) {
      next = {
        ...next,
        discipline: Discipline.clamp(next.discipline + balance.disciplineScoldGain),
        timers: { ...next.timers, lastScoldedCycle: cycle },
      };
    }
  }

  return next;
};
