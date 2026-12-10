import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SAVE_KEY,
  LocalStoragePetRepository,
  type SaveStorage,
} from '../../src/adapters/persistence/local-storage-repo';
import { describePetRepositoryContract, makeSave } from '../contract/pet-repository.contract';

class MapStorage implements SaveStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  raw(key: string): string | null {
    return this.values.get(key) ?? null;
  }
}

const failingStorage = (error: unknown): SaveStorage => ({
  getItem: () => null,
  setItem: () => {
    throw error;
  },
  removeItem: () => undefined,
});

const expectCode = (
  result: Awaited<ReturnType<LocalStoragePetRepository['save']>>,
  code: string,
): void => {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error.code).toBe(code);
  }
};

describePetRepositoryContract(
  'LocalStoragePetRepository',
  () => new LocalStoragePetRepository(new MapStorage()),
);

describe('LocalStoragePetRepository: almacenamiento', () => {
  it('usa la clave flicky:save:v1 por defecto', async () => {
    const storage = new MapStorage();
    const repository = new LocalStoragePetRepository(storage);

    expect((await repository.save(makeSave())).ok).toBe(true);

    expect(storage.raw(DEFAULT_SAVE_KEY)).not.toBeNull();
  });

  it('respeta una clave personalizada', async () => {
    const storage = new MapStorage();
    const repository = new LocalStoragePetRepository(storage, 'custom:save');

    expect((await repository.save(makeSave())).ok).toBe(true);

    expect(storage.raw('custom:save')).not.toBeNull();
    expect(storage.raw(DEFAULT_SAVE_KEY)).toBeNull();
  });

  it('recarga la partida desde otra instancia sobre el mismo almacenamiento', async () => {
    const storage = new MapStorage();
    const save = makeSave();

    expect((await new LocalStoragePetRepository(storage).save(save)).ok).toBe(true);

    const loaded = await new LocalStoragePetRepository(storage).load();
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.value).toEqual(save);
    }
  });

  it('devuelve CORRUPT si el JSON almacenado no se puede parsear', async () => {
    const storage = new MapStorage();
    storage.setItem(DEFAULT_SAVE_KEY, '{"version":1,');

    const loaded = await new LocalStoragePetRepository(storage).load();

    expect(loaded.ok).toBe(false);
    if (!loaded.ok) {
      expect(loaded.error.code).toBe('CORRUPT');
    }
  });

  it('devuelve CORRUPT si el JSON es válido pero no es un save', async () => {
    const storage = new MapStorage();
    storage.setItem(DEFAULT_SAVE_KEY, JSON.stringify({ hello: 'world' }));

    const loaded = await new LocalStoragePetRepository(storage).load();

    expect(loaded.ok).toBe(false);
    if (!loaded.ok) {
      expect(loaded.error.code).toBe('CORRUPT');
    }
  });

  it('devuelve UNAVAILABLE si getItem lanza', async () => {
    const repository = new LocalStoragePetRepository({
      getItem: () => {
        throw new Error('sin acceso');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    });

    const loaded = await repository.load();

    expect(loaded.ok).toBe(false);
    if (!loaded.ok) {
      expect(loaded.error.code).toBe('UNAVAILABLE');
    }
  });

  it('mapea los errores de cuota a QUOTA_EXCEEDED', async () => {
    const quotaErrors = [
      Object.assign(new Error('lleno'), { name: 'QuotaExceededError' }),
      Object.assign(new Error('lleno'), { code: 22 }),
      Object.assign(new Error('lleno'), { code: 1014 }),
    ];

    for (const error of quotaErrors) {
      const repository = new LocalStoragePetRepository(failingStorage(error));
      expectCode(await repository.save(makeSave()), 'QUOTA_EXCEEDED');
    }
  });

  it('mapea un fallo de escritura desconocido a UNKNOWN', async () => {
    const repository = new LocalStoragePetRepository(failingStorage(new Error('boom')));

    expectCode(await repository.save(makeSave()), 'UNKNOWN');
  });

  it('mapea un almacenamiento inaccesible a UNAVAILABLE', async () => {
    const error = Object.assign(new Error('bloqueado'), { name: 'SecurityError' });
    const repository = new LocalStoragePetRepository(failingStorage(error));

    expectCode(await repository.save(makeSave()), 'UNAVAILABLE');
  });

  it('no lanza si la partida no se puede serializar', async () => {
    const save = makeSave();
    const pet = { ...save.pet } as Record<string, unknown>;
    pet['self'] = pet;
    const cyclic = { ...save, pet } as unknown as typeof save;

    const repository = new LocalStoragePetRepository(new MapStorage());
    const result = await repository.save(cyclic);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNKNOWN');
    }
  });

  it('clear elimina la clave y es idempotente', async () => {
    const storage = new MapStorage();
    const repository = new LocalStoragePetRepository(storage);
    await repository.save(makeSave());

    expect((await repository.clear()).ok).toBe(true);
    expect(storage.raw(DEFAULT_SAVE_KEY)).toBeNull();
    expect((await repository.clear()).ok).toBe(true);
  });

  it('devuelve UNAVAILABLE si removeItem lanza por falta de acceso', async () => {
    const error = Object.assign(new Error('bloqueado'), { name: 'SecurityError' });
    const repository = new LocalStoragePetRepository({
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => {
        throw error;
      },
    });

    const result = await repository.clear();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNAVAILABLE');
    }
  });
});
