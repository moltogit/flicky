import { describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/adapters/clock/manual-clock';
import { MemoryEventLog } from '../../src/adapters/logging/memory-log';
import { MemoryPetRepository } from '../../src/adapters/persistence/memory-repo';
import { exportSaveCode, importSaveCode } from '../../src/adapters/persistence/transfer';
import { SeededRandom } from '../../src/adapters/random/seeded-random';
import type { GameDeps } from '../../src/application/game-context';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';
import {
  exportSaveUseCase,
  importSaveUseCase,
} from '../../src/application/use-cases/transfer-save';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { validPack } from '../fixtures/pack';

const NOW = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());

const makeDeps = (repository: MemoryPetRepository): GameDeps => ({
  clock: new ManualClock(NOW),
  random: new SeededRandom(1),
  repository,
  log: new MemoryEventLog(),
  balance: testBalance(),
  catalog: testCatalog,
  minigames: validPack.minigames,
});

const makeSave = (): Save =>
  createSave({
    pet: createPet({
      id: petId('pet-1'),
      generation: 2,
      characterId: characterId('pip'),
      bornAt: epochMs(1_000),
      hunger: Hunger.of(3),
      happiness: Happiness.of(2),
      weight: Weight.of(5),
    }),
    now: NOW,
    packId: 'default',
    packVersion: '1.5.0',
    settings: DEFAULT_SETTINGS,
  });

describe('exportar e importar partida', () => {
  it('exporta la partida activa a un código portable', async () => {
    const repository = new MemoryPetRepository();
    await repository.save(makeSave());

    const result = await exportSaveUseCase(makeDeps(repository), exportSaveCode)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.startsWith('FLICKY1.')).toBe(true);
    }
  });

  it('importa el código en otro repositorio y guarda la partida', async () => {
    const source = new MemoryPetRepository();
    const save = makeSave();
    await source.save(save);

    const exported = await exportSaveUseCase(makeDeps(source), exportSaveCode)();
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const target = new MemoryPetRepository();
    const imported = await importSaveUseCase(makeDeps(target), importSaveCode)(exported.value);

    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.value.pet.id).toBe(save.pet.id);
      expect(imported.value.pet.generation).toBe(2);
    }

    const loaded = await target.load();
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.value?.pet.characterId).toBe('pip');
    }
  });

  it('falla al exportar si no hay partida', async () => {
    const repository = new MemoryPetRepository();

    const result = await exportSaveUseCase(makeDeps(repository), exportSaveCode)();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_SAVE');
    }
  });

  it('no guarda nada si el código es inválido', async () => {
    const repository = new MemoryPetRepository();

    const result = await importSaveUseCase(makeDeps(repository), importSaveCode)('FLICKY1.bad');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_SAVE');
    }

    expect((await repository.load()).ok).toBe(true);

    const loaded = await repository.load();
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.value).toBeNull();
    }
  });
});
