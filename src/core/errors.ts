import type { DomainError, DomainErrorCode } from './result';

export const fail = (code: DomainErrorCode, message: string): DomainError => ({ code, message });
