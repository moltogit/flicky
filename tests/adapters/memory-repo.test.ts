import { describe, expect, it } from 'vitest';
import { MemoryPetRepository } from '../../src/adapters/persistence/memory-repo';
import { describePetRepositoryContract, makeSave } from '../contract/pet-repository.contract';

describePetRepositoryContract('MemoryPetRepository', () => new MemoryPetRepository());

describe('MemoryPetRepository: copias defensivas', () => {
  it('no comparte la referencia guardada con quien la escribió', async () => {
    const repository = new MemoryPetRepository();
    const save = makeSave();
    await repository.save(save);

    (save as unknown as { stats: { meals: number } }).stats.meals = 99;

    const loaded = await repository.load();
    expect(loaded.ok).toBe(true);
    if (loaded.ok && loaded.value !== null) {
      expect(loaded.value.stats.meals).toBe(1);
    }
  });

  it('no deja mutar el estado interno desde una partida cargada', async () => {
    const repository = new MemoryPetRepository();
    await repository.save(makeSave());

    const first = await repository.load();
    if (first.ok && first.value !== null) {
      (first.value as unknown as { stats: { meals: number } }).stats.meals = 42;
    }

    const second = await repository.load();
    expect(second.ok).toBe(true);
    if (second.ok && second.value !== null) {
      expect(second.value.stats.meals).toBe(1);
    }
  });
});
