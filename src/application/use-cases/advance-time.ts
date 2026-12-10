import { ok, type DomainError, type Result } from '../../core/result';
import type { Save } from '../../core/model/save';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

/** Aplica el tiempo transcurrido y persiste el estado resultante. */
export const advanceTimeUseCase = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
  runCommand(deps, (save) => ok(save));
