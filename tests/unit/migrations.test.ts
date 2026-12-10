import { describe, expect, it } from 'vitest';
import { migrateSave } from '../../src/adapters/persistence/migrations';
import { decodeSave } from '../../src/adapters/persistence/save-codec';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';

const v2Save = (): Record<string, unknown> =>
  JSON.parse(
    JSON.stringify(
      createSave({
        pet: createPet({
          id: petId('pet-1'),
          generation: 1,
          characterId: characterId('pip'),
          bornAt: epochMs(1_000),
          hunger: Hunger.of(3),
          happiness: Happiness.of(3),
          weight: Weight.of(5),
        }),
        now: epochMs(2_000),
        packId: 'default',
        packVersion: '1.0.0',
        settings: DEFAULT_SETTINGS,
      }),
    ),
  ) as Record<string, unknown>;

const toV1 = (save: Record<string, unknown>): Record<string, unknown> => {
  const pet = { ...(save['pet'] as Record<string, unknown>) };
  delete pet['timers'];
  return { ...save, version: 1, pet };
};

describe('migraciones de save', () => {
  it('actualiza v1 a v2 añadiendo temporizadores por defecto', () => {
    const migrated = migrateSave(toV1(v2Save()));
    const decoded = decodeSave(migrated);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.value.version).toBe(2);
      expect(decoded.value.pet.timers).toEqual({
        hungerCarryMinutes: 0,
        happinessCarryMinutes: 0,
        minutesUntilPoop: 180,
        sickMinutes: 0,
        neglectMinutes: 0,
        lastScoldedCycle: null,
      });
    }
  });

  it('deja intacta una versión desconocida', () => {
    const future = { ...v2Save(), version: 99 };

    expect(migrateSave(future)).toEqual(future);
    expect(decodeSave(migrateSave(future)).ok).toBe(false);
  });

  it('no toca un save v2 válido', () => {
    const save = v2Save();

    expect(migrateSave(save)).toEqual(save);
    expect(decodeSave(migrateSave(save)).ok).toBe(true);
  });
});
