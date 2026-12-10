import type { Save } from '../../core/model/save';
import type { Result } from '../../core/result';

export type StorageErrorCode = 'UNAVAILABLE' | 'CORRUPT' | 'QUOTA_EXCEEDED' | 'UNKNOWN';

export interface StorageError {
  readonly code: StorageErrorCode;
  readonly message: string;
}

/**
 * Persistencia de la partida activa.
 * `load()` devuelve `null` cuando todavía no existe una partida.
 */
export interface PetRepository {
  load(): Promise<Result<Save | null, StorageError>>;
  save(save: Save): Promise<Result<void, StorageError>>;
  clear(): Promise<Result<void, StorageError>>;
}
