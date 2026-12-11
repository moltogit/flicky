import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import type { GameDeps } from '../game-context';

export type SaveEncoder = (save: Save) => string;
export type SaveDecoder = (code: string) => Result<Save, DomainError>;

export const exportSaveUseCase =
  (deps: GameDeps, encode: SaveEncoder) => async (): Promise<Result<string, DomainError>> => {
    const loaded = await deps.repository.load();
    if (!loaded.ok) {
      return err(fail('STORAGE_UNAVAILABLE', loaded.error.message));
    }
    if (loaded.value === null) {
      return err(fail('INVALID_SAVE', 'No hay ninguna partida en curso'));
    }
    return ok(encode(loaded.value));
  };

export const importSaveUseCase =
  (deps: GameDeps, decode: SaveDecoder) =>
  async (code: string): Promise<Result<Save, DomainError>> => {
    const decoded = decode(code);
    if (!decoded.ok) {
      return decoded;
    }

    const saved = await deps.repository.save(decoded.value);
    if (!saved.ok) {
      return err(fail('STORAGE_UNAVAILABLE', saved.error.message));
    }

    return ok(decoded.value);
  };
