import type { Balance } from '../../src/core/model/balance';
import { validBalance } from './pack';

export const testBalance = (overrides: Partial<Balance> = {}): Balance => ({
  ...validBalance,
  ...overrides,
});
