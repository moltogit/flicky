import type { PetRepository, StorageError } from '../../application/ports/pet-repository';
import type { Save } from '../../core/model/save';
import { err, ok, type Result } from '../../core/result';
import { decodeSave } from './save-codec';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Error desconocido al acceder a la partida';

/**
 * Repositorio en memoria. Guarda una copia profunda de cada partida para que
 * quien escribe o lee no pueda alterar el estado interno del repositorio.
 *
 * Valida al cargar, igual que un adaptador de disco, para que el contrato de
 * `PetRepository` se comporte de la misma forma en ambos entornos.
 */
export class MemoryPetRepository implements PetRepository {
  #current: Save | null = null;

  async load(): Promise<Result<Save | null, StorageError>> {
    if (this.#current === null) {
      return ok(null);
    }

    try {
      const decoded = decodeSave(this.#current);
      if (!decoded.ok) {
        return err({ code: 'CORRUPT', message: decoded.error.message });
      }
      return ok(decoded.value);
    } catch (error) {
      return err({ code: 'CORRUPT', message: messageOf(error) });
    }
  }

  async save(save: Save): Promise<Result<void, StorageError>> {
    try {
      this.#current = structuredClone(save);
      return ok(undefined);
    } catch (error) {
      return err({ code: 'UNKNOWN', message: messageOf(error) });
    }
  }

  async clear(): Promise<Result<void, StorageError>> {
    this.#current = null;
    return ok(undefined);
  }
}
