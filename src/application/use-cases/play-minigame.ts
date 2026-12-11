import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import type { MinigameId } from '../../core/model/minigame';
import type { Save } from '../../core/model/save';
import { Happiness, Weight } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

export interface MinigameOutcome {
  readonly id: MinigameId;
  readonly wins: number;
}

/**
 * Cobra el resultado de un minijuego. El cap diario se comprueba aquí,
 * no en la UI, para que no se pueda saltar.
 */
export const finishMinigame =
  (deps: GameDeps) =>
  (outcome: MinigameOutcome): Promise<Result<Save, DomainError>> =>
    runCommand(deps, (save, now) => {
      const pet = save.pet;
      const config = deps.minigames.find((minigame) => minigame.id === outcome.id);

      if (config === undefined) {
        return err(fail('INVALID_ACTION', 'Minijuego desconocido'));
      }
      if (pet.stage === 'egg') {
        return err(fail('PET_NOT_HATCHED', 'El huevo todavía no ha eclosionado'));
      }
      if (pet.stage === 'dead') {
        return err(fail('INVALID_ACTION', 'La mascota ha muerto'));
      }
      if (pet.activity === 'sleeping') {
        return err(fail('PET_ASLEEP', 'La mascota está durmiendo'));
      }

      const day = Math.floor(pet.ageMinutes / (24 * 60));
      const plays = save.minigames.day === day ? save.minigames.plays : { guess: 0, catch: 0 };
      const played = plays[outcome.id] ?? 0;

      if (played >= config.dailyCap) {
        return err(fail('MINIGAME_CAP', 'Ya jugaste bastante hoy'));
      }

      const wins = Math.max(0, Math.min(config.rounds, Math.floor(outcome.wins)));
      const next: Save = {
        ...save,
        pet: {
          ...pet,
          happiness: Happiness.clamp(pet.happiness + wins * config.happinessPerWin),
          weight: Weight.clamp(pet.weight + wins * config.weightPerWin),
          timers: { ...pet.timers, happinessCarryMinutes: 0 },
        },
        stats: { ...save.stats, games: save.stats.games + 1 },
        minigames: {
          day,
          plays: { ...plays, [outcome.id]: played + 1 },
        },
      };

      deps.log.append(domainEvent('minigame', now, { id: outcome.id, wins }));

      return ok(next);
    });
