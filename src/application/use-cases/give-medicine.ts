import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export const giveMedicine = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
  runCommand(deps, (save, now) => {
    const pet = save.pet;

    if (pet.stage === 'egg') {
      return err(fail('PET_NOT_HATCHED', 'El huevo todavía no ha eclosionado'));
    }
    if (pet.stage === 'dead') {
      return err(fail('INVALID_ACTION', 'La mascota ha muerto'));
    }
    if (!pet.sick) {
      return err(fail('NOT_SICK', 'La mascota no está enferma'));
    }

    const next: Save = {
      ...save,
      pet: {
        ...pet,
        sick: false,
        timers: { ...pet.timers, sickMinutes: 0 },
      },
    };

    deps.log.append(domainEvent('healed', now));

    return ok(next);
  });
