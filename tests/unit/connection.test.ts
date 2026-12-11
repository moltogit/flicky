import { describe, expect, it } from 'vitest';
import { ManualClock } from '../../src/adapters/clock/manual-clock';
import { MemoryEventLog } from '../../src/adapters/logging/memory-log';
import { MemoryPetRepository } from '../../src/adapters/persistence/memory-repo';
import { exportSaveCode, importSaveCode } from '../../src/adapters/persistence/transfer';
import { SeededRandom } from '../../src/adapters/random/seeded-random';
import type { GameDeps } from '../../src/application/game-context';
import { connectPartner } from '../../src/application/use-cases/connect-partner';
import { startNewGeneration } from '../../src/application/use-cases/new-generation';
import { epochMs } from '../../src/core/model/epoch';
import { characterId } from '../../src/core/model/ids';
import type { Pet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { AgeMinutes, Discipline, Happiness, Hunger, Weight } from '../../src/core/model/values';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { validPack } from '../fixtures/pack';
import { makePet } from '../fixtures/pet';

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

const makeSave = (pet: Pet, overrides: Partial<Save> = {}): Save => ({
  ...createSave({
    pet,
    now: NOW,
    packId: 'default',
    packVersion: '1.1.0',
    settings: DEFAULT_SETTINGS,
  }),
  ...overrides,
});

const adultPet = (character: string, overrides: Partial<Pet> = {}): Pet =>
  makePet({
    stage: 'adult',
    characterId: characterId(character),
    ageMinutes: AgeMinutes.of(5_000),
    hunger: Hunger.of(4),
    happiness: Happiness.of(4),
    weight: Weight.of(10),
    discipline: Discipline.of(100),
    sick: false,
    ...overrides,
  });

const setup = async (save: Save): Promise<{ deps: GameDeps; repository: MemoryPetRepository }> => {
  const repository = new MemoryPetRepository();
  await repository.save(save);
  return { deps: makeDeps(repository), repository };
};

describe('Connection', () => {
  it('forma pareja con una mascota adulta de otro código', async () => {
    const partnerCode = exportSaveCode(makeSave(adultPet('lumi')));
    const { deps } = await setup(makeSave(adultPet('nilo')));

    const result = await connectPartner(deps, importSaveCode)(partnerCode);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.partner?.characterId).toBe('lumi');
      expect(result.value.partner?.careScore).toBe(100);
      expect(result.value.partner?.generation).toBe(1);
    }
  });

  it('rechaza si tu mascota no es adulta', async () => {
    const partnerCode = exportSaveCode(makeSave(adultPet('lumi')));
    const { deps } = await setup(makeSave(makePet()));

    const result = await connectPartner(deps, importSaveCode)(partnerCode);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('PET_NOT_ADULT');
    }
  });

  it('rechaza un código sin mascota adulta', async () => {
    const babyCode = exportSaveCode(makeSave(makePet()));
    const { deps } = await setup(makeSave(adultPet('nilo')));

    const result = await connectPartner(deps, importSaveCode)(babyCode);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('PARTNER_NOT_ADULT');
    }
  });

  it('rechaza un código inválido', async () => {
    const { deps } = await setup(makeSave(adultPet('nilo')));

    const result = await connectPartner(deps, importSaveCode)('FLICKY1.00000000.bad');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_SAVE');
    }
  });

  it('al criar, registra el linaje y desbloquea a la pareja', async () => {
    const dead = makePet({
      stage: 'dead',
      activity: 'dead',
      characterId: characterId('nilo'),
      ageMinutes: AgeMinutes.of(5_000),
      deathCause: 'old-age',
    });
    const partner = {
      characterId: characterId('lumi'),
      generation: 1,
      careScore: 80,
      metAt: NOW,
    };
    const { deps } = await setup(makeSave(dead, { partner }));

    const result = await startNewGeneration(deps)();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.pet.stage).toBe('egg');
      expect(result.value.lineage).toEqual(['nilo', 'lumi']);
      expect(result.value.partner).toBeNull();
      expect(result.value.unlocked).toContain('lumi');
    }
  });
});
