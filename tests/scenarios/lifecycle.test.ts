import { describe, expect, it } from 'vitest';
import { epochMs } from '../../src/core/model/epoch';
import { characterId } from '../../src/core/model/ids';
import { AgeMinutes, Discipline, Happiness, Hunger, poopCount } from '../../src/core/model/values';
import { needsAttention } from '../../src/core/rules/needs-attention';
import { advanceTime } from '../../src/core/rules/tick';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { makePet } from '../fixtures/pet';
import { seededRandom } from '../fixtures/random';

const balance = testBalance();
const start = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());

describe('escenario: vida completa', () => {
  it('un cuidado constante llega a adulto sin morir', () => {
    const random = seededRandom(7);
    let pet = makePet({
      stage: 'egg',
      characterId: characterId('egg-01'),
      ageMinutes: AgeMinutes.of(0),
      hunger: Hunger.of(3),
      happiness: Happiness.of(3),
    });

    const minutes = 4 * 24 * 60;

    for (let minute = 0; minute < minutes && pet.stage !== 'dead'; minute += 1) {
      const now = epochMs(start + minute * 60_000);
      pet = advanceTime(pet, 60_000, { balance, catalog: testCatalog, random, now }).pet;

      if (pet.stage === 'egg' || minute % 10 !== 0) {
        continue;
      }

      if (pet.sick) {
        pet = { ...pet, sick: false, timers: { ...pet.timers, sickMinutes: 0 } };
      }
      if (pet.hunger < 4) {
        pet = {
          ...pet,
          hunger: Hunger.clamp(pet.hunger + 1),
          timers: { ...pet.timers, hungerCarryMinutes: 0 },
        };
      }
      if (pet.happiness < 4) {
        pet = { ...pet, happiness: Happiness.clamp(pet.happiness + 1) };
      }
      if (pet.poop > 0) {
        pet = { ...pet, poop: poopCount(pet.poop - 1) };
      }

      const hour = new Date(now).getHours();
      const lightsOff = hour >= balance.sleepStartHour || hour < balance.sleepEndHour;
      if (pet.lightsOff !== lightsOff) {
        pet = { ...pet, lightsOff };
      }

      if (pet.attentionSince !== null && !needsAttention(pet)) {
        const cycle = Math.floor(pet.ageMinutes / balance.fakeCallEveryMinutes);
        if (pet.timers.lastScoldedCycle !== cycle) {
          pet = {
            ...pet,
            discipline: Discipline.clamp(pet.discipline + balance.disciplineScoldGain),
            timers: { ...pet.timers, lastScoldedCycle: cycle },
          };
        }
      }
    }

    expect(pet.stage).toBe('adult');
    expect(pet.stage).not.toBe('dead');
    expect(pet.characterId).toBe('nilo');
    expect(pet.careMistakes).toBe(0);
  });
});
