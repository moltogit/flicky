import { describe, expect, it } from 'vitest';
import { err, isErr, isOk, mapResult, ok, unwrapOr } from '../../src/core/result';

describe('Result', () => {
  it('construye y distingue éxito y error', () => {
    const success = ok(42);
    const failure = err('boom');

    expect(isOk(success)).toBe(true);
    expect(isErr(success)).toBe(false);
    expect(isOk(failure)).toBe(false);
    expect(isErr(failure)).toBe(true);
  });

  it('unwrapOr usa el fallback solo en error', () => {
    expect(unwrapOr(ok(7), 0)).toBe(7);
    expect(unwrapOr(err('x'), 0)).toBe(0);
  });

  it('mapResult transforma el valor y preserva el error', () => {
    expect(mapResult(ok(2), (value) => value * 3)).toEqual(ok(6));

    const failure = err('x');
    expect(mapResult(failure, (value: number) => value * 3)).toBe(failure);
  });
});
