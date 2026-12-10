import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { Happiness, Weight } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export const playWithPet = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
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
    if (pet.sick) {
      return err(fail('INVALID_ACTION', 'La mascota está enferma y no quiere jugar'));
    }
    if (pet.happiness >= Happiness.max) {
      return err(fail('TOO_HAPPY', 'La mascota ya está muy feliz'));
    }

    const next: Save = {
      ...save,
      pet: {
        ...pet,
        happiness: Happiness.clamp(pet.happiness + 1),
        weight: Weight.clamp(pet.weight + deps.balance.weightPerGame),
        timers: { ...pet.timers, happinessCarryMinutes: 0 },
      },
      stats: { ...save.stats, games: save.stats.games + 1 },
    };

    deps.log.append(domainEvent('played', now));

    return ok(next);
  });
