import { beforeEach, describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/adapters/clock/manual-clock';
import { MemoryEventLog } from '../../src/adapters/logging/memory-log';
import { MemoryPetRepository } from '../../src/adapters/persistence/memory-repo';
import { SeededRandom } from '../../src/adapters/random/seeded-random';
import type { GameDeps } from '../../src/application/game-context';
import { advanceTimeUseCase } from '../../src/application/use-cases/advance-time';
import { cleanPoop } from '../../src/application/use-cases/clean';
import { debugAdvance } from '../../src/application/use-cases/debug-advance';
import { feedPet } from '../../src/application/use-cases/feed-pet';
import { giveMedicine } from '../../src/application/use-cases/give-medicine';
import { startNewGeneration } from '../../src/application/use-cases/new-generation';
import { playWithPet } from '../../src/application/use-cases/play';
import { finishMinigame } from '../../src/application/use-cases/play-minigame';
import { scoldPet } from '../../src/application/use-cases/scold';
import { toggleLights } from '../../src/application/use-cases/toggle-lights';
import { epochMs, type EpochMs } from '../../src/core/model/epoch';
import { foodId, characterId } from '../../src/core/model/ids';
import type { Pet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { AgeMinutes, Discipline, Happiness, Hunger, Weight } from '../../src/core/model/values';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { validPack } from '../fixtures/pack';
import { makePet } from '../fixtures/pet';

const NOW = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());

const meal = {
  id: foodId('meal-basic'),
  kind: 'meal' as const,
  hunger: 1,
  happiness: 0,
  weight: 1,
};

const setup = async (
  options: {
    pet?: Pet;
    lastTick?: EpochMs;
    now?: EpochMs;
    save?: Partial<Save>;
  } = {},
): Promise<{
  deps: GameDeps;
  repository: MemoryPetRepository;
  log: MemoryEventLog;
  clock: ManualClock;
  save: Save;
}> => {
  const now = options.now ?? NOW;
  const pet = options.pet ?? makePet({ hunger: Hunger.of(2), happiness: Happiness.of(2) });
  const lastTick = options.lastTick ?? now;
  const repository = new MemoryPetRepository();
  const clock = new ManualClock(now);
  const log = new MemoryEventLog();

  const save: Save = {
    ...createSave({
      pet,
      now: lastTick,
      packId: 'default',
      packVersion: '1.0.0',
      settings: DEFAULT_SETTINGS,
    }),
    lastTick,
    ...options.save,
  };

  await repository.save(save);

  return {
    deps: {
      clock,
      random: new SeededRandom(1),
      repository,
      log,
      balance: testBalance(),
      catalog: testCatalog,
      minigames: validPack.minigames,
    },
    repository,
    log,
    clock,
    save,
  };
};

describe('casos de uso', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;

  beforeEach(async () => {
    ctx = await setup();
  });

  it('alimenta y actualiza hambre, felicidad, peso y estadísticas', async () => {
    const result = await feedPet(ctx.deps)(meal);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.hunger).toBe(3);
      expect(result.value.pet.weight).toBe(6);
      expect(result.value.stats.meals).toBe(1);
      expect(result.value.unlocked).toContain('pip');
      expect(result.value.achievements).toContain('hatched');
      expect(result.value.achievements).toContain('first-meal');
    }
  });

  it('rechaza comer en huevo, dormido o lleno', async () => {
    const egg = await setup({ pet: makePet({ stage: 'egg', characterId: characterId('egg-01') }) });
    const asleep = await setup({ pet: makePet({ activity: 'sleeping' }) });
    const full = await setup({ pet: makePet({ hunger: Hunger.of(4) }) });

    const eggResult = await feedPet(egg.deps)(meal);
    const asleepResult = await feedPet(asleep.deps)(meal);
    const fullResult = await feedPet(full.deps)(meal);

    expect(eggResult.ok).toBe(false);
    expect(asleepResult.ok).toBe(false);
    expect(fullResult.ok).toBe(false);
    if (!eggResult.ok) expect(eggResult.error.code).toBe('PET_NOT_HATCHED');
    if (!asleepResult.ok) expect(asleepResult.error.code).toBe('PET_ASLEEP');
    if (!fullResult.ok) expect(fullResult.error.code).toBe('TOO_FULL');
  });

  it('juega y descuenta peso', async () => {
    const result = await playWithPet(ctx.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.happiness).toBe(3);
      expect(result.value.pet.weight).toBe(4);
      expect(result.value.stats.games).toBe(1);
      expect(result.value.achievements).toContain('first-play');
    }
  });

  it('no juega enfermo ni ya feliz', async () => {
    const sick = await setup({ pet: makePet({ sick: true }) });
    const happy = await setup({ pet: makePet({ happiness: Happiness.of(4) }) });

    expect((await playWithPet(sick.deps)()).ok).toBe(false);
    const happyResult = await playWithPet(happy.deps)();
    expect(happyResult.ok).toBe(false);
    if (!happyResult.ok) expect(happyResult.error.code).toBe('TOO_HAPPY');
  });

  it('limpia caca y rechaza si no hay', async () => {
    const dirty = await setup({ pet: makePet({ poop: 2 }) });

    const cleaned = await cleanPoop(dirty.deps)();
    expect(cleaned.ok).toBe(true);
    if (cleaned.ok) expect(cleaned.value.pet.poop).toBe(1);

    const empty = await setup({ pet: makePet({ poop: 0 }) });
    const result = await cleanPoop(empty.deps)();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NO_POOP');
  });

  it('cura solo si está enferma', async () => {
    const sick = await setup({ pet: makePet({ sick: true }) });

    const healed = await giveMedicine(sick.deps)();
    expect(healed.ok).toBe(true);
    if (healed.ok) expect(healed.value.pet.sick).toBe(false);

    const result = await giveMedicine(ctx.deps)();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_SICK');
  });

  it('alterna las luces y el sueño', async () => {
    const result = await toggleLights(ctx.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.lightsOff).toBe(true);
      expect(result.value.pet.activity).toBe('sleeping');
    }

    const awake = await toggleLights(ctx.deps)();
    expect(awake.ok).toBe(true);
    if (awake.ok) {
      expect(awake.value.pet.lightsOff).toBe(false);
      expect(awake.value.pet.activity).toBe('idle');
    }
  });

  it('regaña una llamada falsa una vez por ciclo', async () => {
    const fake = await setup({
      pet: makePet({ ageMinutes: AgeMinutes.of(5), discipline: Discipline.of(0) }),
    });

    const first = await scoldPet(fake.deps)();
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.value.pet.discipline).toBe(25);

    const second = await scoldPet(fake.deps)();
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.value.pet.discipline).toBe(25);
  });

  it('regañar una necesidad real no da disciplina', async () => {
    const needy = await setup({ pet: makePet({ hunger: Hunger.of(0) }) });

    const result = await scoldPet(needy.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.pet.discipline).toBe(0);
  });

  it('aplica el tiempo transcurrido al cargar', async () => {
    const save = await setup({
      lastTick: epochMs(NOW - 60 * 60_000),
      pet: makePet({ hunger: Hunger.of(4), happiness: Happiness.of(4) }),
    });

    const result = await advanceTimeUseCase(save.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.hunger).toBe(3);
      expect(result.value.lastTick).toBe(NOW);
    }
  });

  it('no retrocede lastTick si el reloj del dispositivo va hacia atrás', async () => {
    const future = epochMs(NOW + 3 * 60 * 60_000);
    const save = await setup({ lastTick: future, now: NOW });

    const result = await advanceTimeUseCase(save.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.lastTick).toBe(future);
    }
  });

  it('el avance de debug registra desbloqueos y logros', async () => {
    const result = await debugAdvance(ctx.deps)(2);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.unlocked).toContain(result.value.pet.characterId);
      expect(result.value.achievements).toContain('hatched');
    }
  });

  it('cobra un minijuego y aplica recompensas', async () => {
    const minigame = await setup({
      pet: makePet({ happiness: Happiness.of(1), weight: Weight.of(5) }),
    });

    const result = await finishMinigame(minigame.deps)({ id: 'guess', wins: 3 });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.happiness).toBe(4);
      expect(result.value.stats.games).toBe(1);
      expect(result.value.minigames.plays.guess).toBe(1);
    }
  });

  it('respeta el cap diario y lo reinicia al cambiar de día', async () => {
    const capped = await setup({
      pet: makePet({ ageMinutes: AgeMinutes.of(10) }),
      save: { minigames: { day: 0, plays: { guess: 3, catch: 0 } } },
    });
    const blocked = await finishMinigame(capped.deps)({ id: 'guess', wins: 1 });

    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error.code).toBe('MINIGAME_CAP');
    }

    const nextDay = await setup({
      pet: makePet({ ageMinutes: AgeMinutes.of(1441) }),
      save: { minigames: { day: 0, plays: { guess: 3, catch: 0 } } },
    });
    const allowed = await finishMinigame(nextDay.deps)({ id: 'guess', wins: 1 });

    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(allowed.value.minigames.day).toBe(1);
      expect(allowed.value.minigames.plays.guess).toBe(1);
    }
  });

  it('el minijuego de atrapar descuenta peso', async () => {
    const minigame = await setup({ pet: makePet({ weight: Weight.of(5) }) });

    const result = await finishMinigame(minigame.deps)({ id: 'catch', wins: 2 });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.weight).toBe(3);
      expect(result.value.minigames.plays.catch).toBe(1);
    }
  });

  it('no permite minijuegos en huevo o dormida', async () => {
    const egg = await setup({
      pet: makePet({ stage: 'egg', characterId: characterId('egg-01') }),
    });
    const asleep = await setup({ pet: makePet({ activity: 'sleeping' }) });

    expect((await finishMinigame(egg.deps)({ id: 'guess', wins: 1 })).ok).toBe(false);
    expect((await finishMinigame(asleep.deps)({ id: 'guess', wins: 1 })).ok).toBe(false);
  });

  it('inicia una nueva generación solo si la anterior murió', async () => {
    const alive = await startNewGeneration(ctx.deps)();
    expect(alive.ok).toBe(false);

    const dead = await setup({
      pet: makePet({
        stage: 'dead',
        activity: 'dead',
        deathCause: 'sickness',
        ageMinutes: AgeMinutes.of(500),
        weight: Weight.of(12),
      }),
      save: { unlocked: [characterId('pip')] },
    });

    const result = await startNewGeneration(dead.deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.generation).toBe(2);
      expect(result.value.pet.stage).toBe('egg');
      expect(result.value.history).toHaveLength(1);
      expect(result.value.history[0]?.cause).toBe('sickness');
      expect(result.value.unlocked).toContain('pip');
      expect(result.value.achievements).toContain('perfect-care');
    }
  });
});
