import { fail } from '../errors';
import type { Activity, Pet } from '../model/pet';
import { err, ok, type DomainError, type Result } from '../result';

const TRANSITIONS: Record<Activity, readonly Activity[]> = {
  idle: ['eating', 'playing', 'refusing', 'sleeping', 'sick', 'evolving', 'dead'],
  eating: ['idle'],
  playing: ['idle'],
  refusing: ['idle'],
  sleeping: ['idle', 'sick', 'dead'],
  sick: ['idle', 'dead'],
  evolving: ['idle'],
  dead: [],
};

export const canTransition = (from: Activity, to: Activity): boolean =>
  from === to || TRANSITIONS[from].includes(to);

/** Cambia la actividad validando la tabla de transiciones. */
export const transition = (pet: Pet, to: Activity): Result<Pet, DomainError> => {
  if (!canTransition(pet.activity, to)) {
    return err(fail('INVALID_ACTION', `Transición no permitida: ${pet.activity} → ${to}`));
  }
  return ok({ ...pet, activity: to });
};
