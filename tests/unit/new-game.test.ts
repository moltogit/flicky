import { describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/adapters/clock/manual-clock';
import { MemoryEventLog } from '../../src/adapters/logging/memory-log';
import { MemoryPetRepository } from '../../src/adapters/persistence/memory-repo';
import { SeededRandom } from '../../src/adapters/random/seeded-random';
import type { GameDeps } from '../../src/application/game-context';
import { startNewGame } from '../../src/application/use-cases/new-game';
import { epochMs } from '../../src/core/model/epoch';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { validPack } from '../fixtures/pack';

const NOW = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());

const emptyDeps = (): GameDeps => ({
  clock: new ManualClock(NOW),
  random: new SeededRandom(7),
  repository: new MemoryPetRepository(),
  log: new MemoryEventLog(),
  balance: testBalance(),
  catalog: testCatalog,
  minigames: validPack.minigames,
});

describe('nueva partida', () => {
  it('crea un huevo de generación 1 si no hay partida', async () => {
    const deps = emptyDeps();

    const result = await startNewGame(deps, { id: 'default', version: '1.0.0' })();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.stage).toBe('egg');
      expect(result.value.pet.generation).toBe(1);
      expect(result.value.packId).toBe('default');
      expect(result.value.pet.hunger).toBe(deps.balance.initialHunger);
      expect(result.value.unlocked).toContain('egg-01');
    }

    expect((await deps.repository.load()).ok).toBe(true);
  });

  it('devuelve la partida existente sin crear otra', async () => {
    const deps = emptyDeps();
    const create = startNewGame(deps, { id: 'default', version: '1.0.0' });

    const first = await create();
    const second = await create();

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.value.pet.id).toBe(first.value.pet.id);
      expect(second.value.createdAt).toBe(first.value.createdAt);
    }
  });
});
