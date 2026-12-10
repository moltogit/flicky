import { describe, expect, it } from 'vitest';
import { epochMs } from '../../src/core/model/epoch';

describe('epochMs', () => {
  it('acepta marcas de tiempo finitas', () => {
    expect(epochMs(0)).toBe(0);
    expect(epochMs(1_700_000_000_000)).toBe(1_700_000_000_000);
  });

  it('rechaza valores no finitos', () => {
    expect(() => epochMs(Number.NaN)).toThrow(RangeError);
    expect(() => epochMs(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => epochMs(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
  });
});
