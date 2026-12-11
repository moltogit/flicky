import type {
  LockError,
  ReleaseLock,
  SingleWriterLock,
} from '../../application/ports/single-writer-lock';
import { err, ok, type Result } from '../../core/result';

const LOCK_NAME = 'flicky-writer';

/**
 * Web Locks: la primera pestaña mantiene el lock mientras vive.
 * La segunda recibe HELD y entra en modo espectador.
 */
export class WebLocksAdapter implements SingleWriterLock {
  acquire(): Promise<Result<ReleaseLock, LockError>> {
    if (typeof navigator === 'undefined' || navigator.locks === undefined) {
      return Promise.resolve(err({ code: 'UNSUPPORTED', message: 'Web Locks no está disponible' }));
    }

    return new Promise((resolve) => {
      let release: (() => void) | null = null;

      navigator.locks
        .request(LOCK_NAME, { ifAvailable: true }, (lock) => {
          if (lock === null) {
            resolve(err({ code: 'HELD', message: 'Flicky está abierto en otra pestaña' }));
            return Promise.resolve();
          }

          const held = new Promise<void>((done) => {
            release = done;
          });
          resolve(ok(() => release?.()));
          return held;
        })
        .catch((error: unknown) => {
          resolve(
            err({
              code: 'UNSUPPORTED',
              message: error instanceof Error ? error.message : 'Web Locks falló',
            }),
          );
        });
    });
  }
}
