import { describe, expect, it } from 'vitest';
import { epochMs } from '../../src/core/model/epoch';
import { characterId } from '../../src/core/model/ids';
import type { Pet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { Discipline, AgeMinutes } from '../../src/core/model/values';
import { ACHIEVEMENT_IDS, evaluateAchievements } from '../../src/core/rules/achievements';
import { makePet } from '../fixtures/pet';

const makeSave = (petOverrides: Partial<Pet> = {}, saveOverrides: Partial<Save> = {}): Save => {
  const pet = makePet(petOverrides);
  const base = createSave({
    pet,
    now: epochMs(1_000),
    packId: 'default',
    packVersion: '1.0.0',
    settings: DEFAULT_SETTINGS,
  });

  return { ...base, ...saveOverrides };
};

describe('logros', () => {
  it('un huevo recién puesto no tiene logros', () => {
    const save = makeSave({ stage: 'egg' });

    expect(evaluateAchievements(save)).toEqual([]);
  });

  it('un bebé ya eclosionó', () => {
    expect(evaluateAchievements(makeSave({ stage: 'baby' }))).toContain('hatched');
  });

  it('registra la primera comida y el primer juego', () => {
    const save = makeSave({}, { stats: { meals: 1, snacks: 0, games: 1 } });
    const earned = evaluateAchievements(save);

    expect(earned).toContain('first-meal');
    expect(earned).toContain('first-play');
  });

  it('reconoce disciplina, generación y colección', () => {
    const save = makeSave(
      { stage: 'adult', discipline: Discipline.of(100), generation: 3 },
      {
        unlocked: [
          characterId('egg-01'),
          characterId('pip'),
          characterId('bolo'),
          characterId('tizo'),
          characterId('nilo'),
          characterId('lumi'),
        ],
      },
    );
    const earned = evaluateAchievements(save);

    expect(earned).toContain('adult');
    expect(earned).toContain('discipline-100');
    expect(earned).toContain('generation-3');
    expect(earned).toContain('collector');
  });

  it('reconoce una vida con cuidado perfecto en el historial', () => {
    const save = makeSave(
      { stage: 'egg' },
      {
        history: [
          {
            characterId: characterId('nilo'),
            generation: 1,
            ageMinutes: AgeMinutes.of(100),
            cause: 'old-age',
            careScore: 100,
            endedAt: epochMs(2_000),
          },
        ],
      },
    );

    expect(evaluateAchievements(save)).toContain('perfect-care');
  });

  it('la lista de logros es estable y tiene ocho elementos', () => {
    expect(ACHIEVEMENT_IDS).toHaveLength(8);
    expect(new Set(ACHIEVEMENT_IDS).size).toBe(8);
  });
});
