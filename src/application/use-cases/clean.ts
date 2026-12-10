import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { poopCount } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export const cleanPoop = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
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
    if (pet.poop === 0) {
      return err(fail('NO_POOP', 'No hay nada que limpiar'));
    }

    const next: Save = {
      ...save,
      pet: { ...pet, poop: poopCount(pet.poop - 1) },
    };

    deps.log.append(domainEvent('cleaned', now));

    return ok(next);
  });
