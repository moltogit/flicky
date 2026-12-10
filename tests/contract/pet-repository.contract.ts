import { describe, expect, it } from 'vitest';
import type { PetRepository } from '../../src/application/ports/pet-repository';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { AgeMinutes, Happiness, Hunger, Weight } from '../../src/core/model/values';

/** Partida válida y autocontenida para reutilizar en toda la suite de contrato. */
export const makeSave = (): Save => {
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
    stats: { meals: 1, snacks: 2, games: 3 },
    unlocked: [characterId('pip')],
    achievements: ['first-day'],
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

const expectCorrupt = (result: Awaited<ReturnType<PetRepository['load']>>): void => {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error.code).toBe('CORRUPT');
  }
};

/**
 * Contrato compartido por todos los adaptadores de `PetRepository`.
 * Cada adaptador debe ejecutar esta misma suite con su propia factoría.
 */
export const describePetRepositoryContract = (
  name: string,
  createRepository: () => PetRepository,
): void => {
  describe(`PetRepository (${name})`, () => {
    it('load devuelve null cuando todavía no hay partida', async () => {
      const repository = createRepository();

      const loaded = await repository.load();

      expect(loaded.ok).toBe(true);
      if (loaded.ok) {
        expect(loaded.value).toBeNull();
      }
    });

    it('hace round-trip de save/load', async () => {
      const repository = createRepository();
      const save = makeSave();

      const saved = await repository.save(save);
      expect(saved.ok).toBe(true);

      const loaded = await repository.load();
      expect(loaded.ok).toBe(true);
      if (loaded.ok) {
        expect(loaded.value).toEqual(save);
      }
    });

    it('sobrescribe la partida anterior', async () => {
      const repository = createRepository();
      const first = makeSave();
      const second: Save = {
        ...first,
        lastTick: epochMs(3_000),
        stats: { meals: 9, snacks: 8, games: 7 },
      };

      expect((await repository.save(first)).ok).toBe(true);
      expect((await repository.save(second)).ok).toBe(true);

      const loaded = await repository.load();
      expect(loaded.ok).toBe(true);
      if (loaded.ok) {
        expect(loaded.value).toEqual(second);
      }
    });

    it('clear elimina la partida y es idempotente', async () => {
      const repository = createRepository();
      expect((await repository.save(makeSave())).ok).toBe(true);

      expect((await repository.clear()).ok).toBe(true);
      const cleared = await repository.load();
      expect(cleared.ok).toBe(true);
      if (cleared.ok) {
        expect(cleared.value).toBeNull();
      }

      expect((await repository.clear()).ok).toBe(true);
      const clearedAgain = await repository.load();
      expect(clearedAgain.ok).toBe(true);
      if (clearedAgain.ok) {
        expect(clearedAgain.value).toBeNull();
      }
    });

    it('devuelve CORRUPT si el payload guardado no es una partida válida', async () => {
      const repository = createRepository();
      const valid = makeSave();
      const corrupt = {
        ...valid,
        pet: { ...valid.pet, hunger: 9 },
      } as unknown as Save;

      expect((await repository.save(corrupt)).ok).toBe(true);

      expectCorrupt(await repository.load());
    });

    it('devuelve CORRUPT si la partida guardada tiene una versión desconocida', async () => {
      const repository = createRepository();
      const corrupt = { ...makeSave(), version: 99 } as unknown as Save;

      expect((await repository.save(corrupt)).ok).toBe(true);

      expectCorrupt(await repository.load());
    });
  });
};
