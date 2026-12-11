import { describe, expect, it } from 'vitest';
import { migrateSave } from '../../src/adapters/persistence/migrations';
import { decodeSave } from '../../src/adapters/persistence/save-codec';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';

type JsonRecord = Record<string, unknown>;

const currentSave = (): JsonRecord =>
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
  ) as JsonRecord;

const toV3 = (save: JsonRecord): JsonRecord => {
  const copy: JsonRecord = { ...save, version: 3 };
  delete copy['partner'];
  delete copy['lineage'];
  return copy;
};

const toV2 = (save: JsonRecord): JsonRecord => {
  const copy: JsonRecord = { ...toV3(save), version: 2 };
  delete copy['minigames'];
  return copy;
};

const toV1 = (save: JsonRecord): JsonRecord => {
  const v2 = toV2(save);
  const pet = { ...(v2['pet'] as JsonRecord) };
  delete pet['timers'];
  delete pet['deathCause'];
  return { ...v2, version: 1, pet };
};

describe('migraciones de save', () => {
  it('actualiza v1 a v4 con temporizadores, minijuegos y pareja', () => {
    const decoded = decodeSave(migrateSave(toV1(currentSave())));

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.value.version).toBe(4);
      expect(decoded.value.pet.timers).toEqual({
        hungerCarryMinutes: 0,
        happinessCarryMinutes: 0,
        minutesUntilPoop: 180,
        sickMinutes: 0,
        neglectMinutes: 0,
        lastScoldedCycle: null,
      });
      expect(decoded.value.minigames).toEqual({
        day: 0,
        plays: { guess: 0, catch: 0 },
      });
      expect(decoded.value.partner).toBeNull();
      expect(decoded.value.lineage).toEqual([]);
    }
  });

  it('actualiza v3 a v4 añadiendo pareja y linaje', () => {
    const decoded = decodeSave(migrateSave(toV3(currentSave())));

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.value.version).toBe(4);
      expect(decoded.value.partner).toBeNull();
      expect(decoded.value.lineage).toEqual([]);
    }
  });

  it('deja intacta una versión desconocida', () => {
    const future = { ...currentSave(), version: 99 };

    expect(migrateSave(future)).toEqual(future);
    expect(decodeSave(migrateSave(future)).ok).toBe(false);
  });

  it('no toca un save actual válido', () => {
    const save = currentSave();

    expect(migrateSave(save)).toEqual(save);
    expect(decodeSave(migrateSave(save)).ok).toBe(true);
  });
});
