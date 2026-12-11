import { fail } from '../../core/errors';
import { epochMs } from '../../core/model/epoch';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { advanceTime } from '../../core/rules/tick';
import type { GameDeps } from '../game-context';
import { logEvents, withProgress } from './run-command';

/**
 * Solo para el panel de debug: avanza el reloj de juego sin esperar.
 * Queda tras `?debug=1` en la UI y nunca se usa en producción.
 */
export const debugAdvance =
  (deps: GameDeps) =>
  async (hours: number): Promise<Result<Save, DomainError>> => {
    const loaded = await deps.repository.load();
    if (!loaded.ok) {
      return err(fail('STORAGE_UNAVAILABLE', loaded.error.message));
    }
    if (loaded.value === null) {
      return err(fail('INVALID_SAVE', 'No hay ninguna partida en curso'));
    }

    const save = loaded.value;
    const target = epochMs(Math.max(deps.clock.now(), save.lastTick) + hours * 3_600_000);
    const advanced = advanceTime(save.pet, target - save.lastTick, {
      balance: deps.balance,
      catalog: deps.catalog,
      random: deps.random,
      now: save.lastTick,
    });

    const next = withProgress({ ...save, pet: advanced.pet, lastTick: target }, deps, target);
    const saved = await deps.repository.save(next);
    if (!saved.ok) {
      return err(fail('STORAGE_UNAVAILABLE', saved.error.message));
    }

    logEvents(deps, advanced.events);

    return ok(next);
  };
