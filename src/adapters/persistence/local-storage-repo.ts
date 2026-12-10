import type { PetRepository, StorageError } from '../../application/ports/pet-repository';
import type { Save } from '../../core/model/save';
import { err, ok, type Result } from '../../core/result';
import { decodeSave, encodeSave } from './save-codec';
import { migrateSave } from './migrations';

export const DEFAULT_SAVE_KEY = 'flicky:save:v1';

/** Subconjunto de `Storage` necesario para persistir la partida. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface ErrorLike {
  readonly name?: unknown;
  readonly code?: unknown;
  readonly message?: unknown;
}

const asErrorLike = (error: unknown): ErrorLike | null =>
  typeof error === 'object' && error !== null ? (error as ErrorLike) : null;

const messageOf = (error: unknown): string => {
  const info = asErrorLike(error);
  if (info !== null && typeof info.message === 'string' && info.message.length > 0) {
    return info.message;
  }
  return 'Error desconocido al acceder al almacenamiento';
};

const isQuotaError = (error: unknown): boolean => {
  const info = asErrorLike(error);
  if (info === null) {
    return false;
  }
  return (
    info.name === 'QuotaExceededError' ||
    info.code === 22 ||
    info.code === 1014 ||
    info.code === '22' ||
    info.code === '1014'
  );
};

const isUnavailableError = (error: unknown): boolean => {
  const info = asErrorLike(error);
  if (info === null) {
    return false;
  }
  return (
    info.name === 'SecurityError' ||
    info.name === 'InvalidStateError' ||
    info.name === 'NotSupportedError'
  );
};

const storageFailure = (error: unknown): StorageError => {
  if (isQuotaError(error)) {
    return { code: 'QUOTA_EXCEEDED', message: messageOf(error) };
  }
  if (isUnavailableError(error)) {
    return { code: 'UNAVAILABLE', message: messageOf(error) };
  }
  return { code: 'UNKNOWN', message: messageOf(error) };
};

/** Adaptador de `PetRepository` sobre `localStorage` (o cualquier Storage compatible). */
export class LocalStoragePetRepository implements PetRepository {
  private readonly storage: SaveStorage;
  private readonly key: string;

  constructor(storage: SaveStorage, key: string = DEFAULT_SAVE_KEY) {
    this.storage = storage;
    this.key = key;
  }

  async load(): Promise<Result<Save | null, StorageError>> {
    let raw: string | null;
    try {
      raw = this.storage.getItem(this.key);
    } catch (error) {
      return err({ code: 'UNAVAILABLE', message: messageOf(error) });
    }

    if (raw === null) {
      return ok(null);
    }

    let parsed: unknown;
    try {
      parsed = migrateSave(JSON.parse(raw) as unknown);
    } catch (error) {
      return err({ code: 'CORRUPT', message: messageOf(error) });
    }

    const decoded = decodeSave(parsed);
    if (!decoded.ok) {
      return err({ code: 'CORRUPT', message: decoded.error.message });
    }

    return ok(decoded.value);
  }

  async save(save: Save): Promise<Result<void, StorageError>> {
    let payload: string | undefined;
    try {
      payload = JSON.stringify(encodeSave(save));
    } catch (error) {
      return err({ code: 'UNKNOWN', message: messageOf(error) });
    }

    if (payload === undefined) {
      return err({ code: 'UNKNOWN', message: 'La partida no se pudo serializar' });
    }

    try {
      this.storage.setItem(this.key, payload);
    } catch (error) {
      return err(storageFailure(error));
    }

    return ok(undefined);
  }

  async clear(): Promise<Result<void, StorageError>> {
    try {
      this.storage.removeItem(this.key);
    } catch (error) {
      return err(storageFailure(error));
    }

    return ok(undefined);
  }
}
