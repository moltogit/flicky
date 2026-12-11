import { fail } from '../../core/errors';
import { domainEvent, type DomainEvent } from '../../core/events/domain-events';
import type { EpochMs } from '../../core/model/epoch';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { evaluateAchievements } from '../../core/rules/achievements';
import { advanceTime } from '../../core/rules/tick';
import type { GameDeps } from '../game-context';

export type Command = (save: Save, now: EpochMs) => Result<Save, DomainError>;

export const logEvents = (deps: GameDeps, events: readonly DomainEvent[]): void => {
  for (const event of events) {
    deps.log.append(event);
  }
};

/** Desbloquea el personaje actual y añade los logros recién cumplidos. */
export const withProgress = (save: Save, deps: GameDeps, now: EpochMs): Save => {
  const unlocked = save.unlocked.includes(save.pet.characterId)
    ? save.unlocked
    : [...save.unlocked, save.pet.characterId];

  const withCharacter: Save = unlocked === save.unlocked ? save : { ...save, unlocked };
  const earned = evaluateAchievements(withCharacter).filter(
    (id) => !withCharacter.achievements.includes(id),
  );

  if (earned.length === 0) {
    return withCharacter;
  }

  for (const id of earned) {
    deps.log.append(domainEvent('achievement', now, { id }));
  }

  return { ...withCharacter, achievements: [...withCharacter.achievements, ...earned] };
};

/**
 * Carga la partida, aplica el catch-up hasta `now`, ejecuta el comando y
 * persiste el resultado. Si el comando falla, el tiempo transcurrido se
 * guarda igualmente para no re-simularlo.
 */
export const runCommand = async (
  deps: GameDeps,
  command: Command,
): Promise<Result<Save, DomainError>> => {
  const now = deps.clock.now();

  const loaded = await deps.repository.load();
  if (!loaded.ok) {
    return err(fail('STORAGE_UNAVAILABLE', loaded.error.message));
  }

  const base = loaded.value;
  if (base === null) {
    return err(fail('INVALID_SAVE', 'No hay ninguna partida en curso'));
  }

  const advanced = advanceTime(base.pet, Math.max(0, now - base.lastTick), {
    balance: deps.balance,
    catalog: deps.catalog,
    random: deps.random,
    now: base.lastTick,
  });
  logEvents(deps, advanced.events);

  const safeNow = now < base.lastTick ? base.lastTick : now;
  const current: Save = withProgress(
    { ...base, pet: advanced.pet, lastTick: safeNow },
    deps,
    safeNow,
  );
  const result = command(current, safeNow);
  const next = result.ok ? withProgress(result.value, deps, now) : current;

  const saved = await deps.repository.save(next);
  if (!saved.ok) {
    return err(fail('STORAGE_UNAVAILABLE', saved.error.message));
  }

  return result.ok ? ok(next) : result;
};
