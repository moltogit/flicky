import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Food } from '../../core/model/food';
import type { Save } from '../../core/model/save';
import { Happiness, Hunger, Weight } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export const feedPet =
  (deps: GameDeps) =>
  (food: Food): Promise<Result<Save, DomainError>> =>
    runCommand(deps, (save, now) => {
      const pet = save.pet;

      if (pet.stage === 'egg') {
        return err(fail('PET_NOT_HATCHED', 'El huevo todavía no ha eclosionado'));
      }
      if (pet.stage === 'dead') {
        return err(fail('INVALID_ACTION', 'La mascota ha muerto'));
      }
      if (pet.activity === 'sleeping') {
        return err(fail('PET_ASLEEP', 'La mascota está durmiendo'));
      }
      if (pet.hunger >= Hunger.max) {
        return err(fail('TOO_FULL', 'La mascota está llena'));
      }

      const next: Save = {
        ...save,
        pet: {
          ...pet,
          hunger: Hunger.clamp(pet.hunger + food.hunger),
          happiness: Happiness.clamp(pet.happiness + food.happiness),
          weight: Weight.clamp(pet.weight + food.weight),
          timers: { ...pet.timers, hungerCarryMinutes: 0 },
        },
        stats: {
          ...save.stats,
          meals: save.stats.meals + (food.kind === 'meal' ? 1 : 0),
          snacks: save.stats.snacks + (food.kind === 'snack' ? 1 : 0),
        },
      };

      deps.log.append(domainEvent('fed', now, { foodId: food.id, kind: food.kind }));

      return ok(next);
    });
