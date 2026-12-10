import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { Discipline } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { needsAttention } from '../../core/rules/needs-attention';
import { isFakeCallWindow } from '../../core/rules/tick';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

/**
 * Regañar solo sube disciplina durante una llamada falsa, una vez por ciclo.
 * Regañar una necesidad real no enseña nada y no da puntos.
 */
export const scoldPet = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
  runCommand(deps, (save, now) => {
    const pet = save.pet;

    if (pet.stage === 'egg') {
      return err(fail('PET_NOT_HATCHED', 'El huevo todavía no ha eclosionado'));
    }
    if (pet.stage === 'dead') {
      return err(fail('INVALID_ACTION', 'La mascota ha muerto'));
    }

    const needy = needsAttention(pet);
    const fake = !needy && isFakeCallWindow(pet.ageMinutes, deps.balance);

    if (!needy && !fake) {
      return err(fail('INVALID_ACTION', 'La mascota no está llamando la atención'));
    }

    if (needy) {
      deps.log.append(domainEvent('scolded', now, { effective: false }));
      return ok(save);
    }

    const cycle = Math.floor(pet.ageMinutes / deps.balance.fakeCallEveryMinutes);
    if (pet.timers.lastScoldedCycle === cycle) {
      deps.log.append(domainEvent('scolded', now, { effective: false }));
      return ok(save);
    }

    const next: Save = {
      ...save,
      pet: {
        ...pet,
        discipline: Discipline.clamp(
          Math.min(deps.balance.maxDiscipline, pet.discipline + deps.balance.disciplineScoldGain),
        ),
        timers: { ...pet.timers, lastScoldedCycle: cycle },
      },
    };

    deps.log.append(domainEvent('scolded', now, { effective: true }));

    return ok(next);
  });
