import type { Result } from '../../core/result';

export type LockErrorCode = 'HELD' | 'UNSUPPORTED';

export interface LockError {
  readonly code: LockErrorCode;
  readonly message: string;
}

export type ReleaseLock = () => void;

/**
 * Garantiza un único escritor entre pestañas.
 * Si no se puede adquirir, la pestaña entra en modo espectador.
 */
export interface SingleWriterLock {
  acquire(): Promise<Result<ReleaseLock, LockError>>;
}
