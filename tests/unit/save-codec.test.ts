import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../../src/adapters/persistence/save-codec';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { AgeMinutes, Happiness, Hunger, Weight } from '../../src/core/model/values';

const makeSave = (): Save => {
  const pet = createPet({
    id: petId('pet-1'),
    generation: 1,
    characterId: characterId('pip'),
    bornAt: epochMs(1_000),
    hunger: Hunger.of(4),
    happiness: Happiness.of(4),
    weight: Weight.of(5),
  });

  const save = createSave({
    pet,
    now: epochMs(2_000),
    packId: 'default',
    packVersion: '1.0.0',
    settings: DEFAULT_SETTINGS,
  });

  return {
    ...save,
    unlocked: [characterId('pip')],
    history: [
      {
        characterId: characterId('pip'),
        generation: 1,
        ageMinutes: AgeMinutes.of(120),
        cause: 'old-age',
        careScore: 92,
        endedAt: epochMs(9_000),
      },
    ],
  };
};

describe('save codec', () => {
  it('hace round-trip de una partida válida', () => {
    const save = makeSave();
    const encoded = encodeSave(save);
    const decoded = decodeSave(encoded);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.value).toEqual(save);
    }
  });

  it('rechaza versiones desconocidas', () => {
    const decoded = decodeSave({ ...encodeSave(makeSave()), version: 2 });

    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error.code).toBe('INVALID_SAVE');
    }
  });

  it('rechaza valores fuera de rango', () => {
    const encoded = encodeSave(makeSave());
    const decoded = decodeSave({
      ...encoded,
      pet: { ...encoded.pet, hunger: 9 },
    });

    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error.message).toContain('pet.hunger');
    }
  });

  it('rechaza payloads incompletos', () => {
    const decoded = decodeSave({});

    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error.code).toBe('INVALID_SAVE');
    }
  });
});
