import { fail } from '../../core/errors';
import { epochMs } from '../../core/model/epoch';
import { petId } from '../../core/model/ids';
import { createPet } from '../../core/model/pet';
import { createSave, type Save } from '../../core/model/save';
import { DEFAULT_SETTINGS } from '../../core/model/settings';
import { Happiness, Hunger, Weight } from '../../core/model/values';
import { randomPoopDelay } from '../../core/rules/poop';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';

export interface PackMeta {
  readonly id: string;
  readonly version: string;
}

/** Crea la primera partida si no existe; si ya hay una, la devuelve. */
export const startNewGame =
  (deps: GameDeps, pack: PackMeta) => async (): Promise<Result<Save, DomainError>> => {
    const loaded = await deps.repository.load();
    if (!loaded.ok) {
      return err(fail('STORAGE_UNAVAILABLE', loaded.error.message));
    }
    if (loaded.value !== null) {
      return ok(loaded.value);
    }

    const egg = deps.catalog.find((character) => character.stage === 'egg');
    if (egg === undefined) {
      return err(fail('INVALID_PACK', 'El pack no define ningún huevo'));
    }

    const now = deps.clock.now();
    const pet = createPet({
      id: petId(`pet-1-${now}`),
      generation: 1,
      characterId: egg.id,
      bornAt: epochMs(now),
      hunger: Hunger.of(deps.balance.initialHunger),
      happiness: Happiness.of(deps.balance.initialHappiness),
      weight: Weight.of(deps.balance.initialWeight),
      poopAfterMinutes: randomPoopDelay(deps.balance, deps.random),
    });

    const save: Save = {
      ...createSave({
        pet,
        now,
        packId: pack.id,
        packVersion: pack.version,
        settings: DEFAULT_SETTINGS,
      }),
      unlocked: [egg.id],
    };

    const saved = await deps.repository.save(save);
    if (!saved.ok) {
      return err(fail('STORAGE_UNAVAILABLE', saved.error.message));
    }

    return ok(save);
  };
