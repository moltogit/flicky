import type { RandomSource } from '../../src/core/random';

/** mulberry32: determinista y suficiente para escenarios. */
export const seededRandom = (seed: number): RandomSource => {
  let state = seed >>> 0;

  return {
    next: (): number => {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    },
  };
};

export const fixedRandom = (value: number): RandomSource => ({ next: () => value });
