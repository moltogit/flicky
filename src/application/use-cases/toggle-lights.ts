import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export const toggleLights = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
  runCommand(deps, (save, now) => {
    if (save.pet.stage === 'dead') {
      return err(fail('INVALID_ACTION', 'La mascota ha muerto'));
    }

    const lightsOff = !save.pet.lightsOff;
    const next: Save = { ...save, pet: { ...save.pet, lightsOff } };

    deps.log.append(domainEvent('lights-toggled', now, { lightsOff }));

    return ok(next);
  });
