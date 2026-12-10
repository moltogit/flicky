import { fail } from '../../core/errors';
import type { DomainEvent } from '../../core/events/domain-events';
import type { EpochMs } from '../../core/model/epoch';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { advanceTime } from '../../core/rules/tick';
import type { GameDeps } from '../game-context';

export type Command = (save: Save, now: EpochMs) => Result<Save, DomainError>;

export const logEvents = (deps: GameDeps, events: readonly DomainEvent[]): void => {
  for (const event of events) {
    deps.log.append(event);
  }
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

  const current: Save = { ...base, pet: advanced.pet, lastTick: now };
  const result = command(current, now);
  const next = result.ok ? result.value : current;

  const saved = await deps.repository.save(next);
  if (!saved.ok) {
    return err(fail('STORAGE_UNAVAILABLE', saved.error.message));
  }

  return result.ok ? ok(next) : result;
};
