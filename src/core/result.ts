export type DomainErrorCode =
  | 'INVALID_VALUE'
  | 'INVALID_SAVE'
  | 'INVALID_PACK'
  | 'PET_NOT_HATCHED'
  | 'PET_ASLEEP'
  | 'PET_NOT_ADULT'
  | 'PARTNER_NOT_ADULT'
  | 'TOO_FULL'
  | 'TOO_HAPPY'
  | 'MINIGAME_CAP'
  | 'NO_POOP'
  | 'NOT_SICK'
  | 'INVALID_ACTION'
  | 'LOCKED'
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_CORRUPT'
  | 'STORAGE_QUOTA'
  | 'STORAGE_UNKNOWN';

export interface DomainError {
  readonly code: DomainErrorCode;
  readonly message: string;
}

export type Result<T, E = DomainError> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export const isOk = <T, E>(
  result: Result<T, E>,
): result is { readonly ok: true; readonly value: T } => result.ok;

export const isErr = <T, E>(
  result: Result<T, E>,
): result is { readonly ok: false; readonly error: E } => !result.ok;

export const unwrapOr = <T, E>(result: Result<T, E>, fallback: T): T =>
  result.ok ? result.value : fallback;

export const mapResult = <T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> =>
  result.ok ? ok(fn(result.value)) : result;
