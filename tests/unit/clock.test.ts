import { describe, expect, it } from 'vitest';
import { epochMs } from '../../src/core/model/epoch';
import { CLOCK_TOLERANCE_MS, isClockBehind } from '../../src/core/rules/clock';

describe('reloj del dispositivo', () => {
  it('detecta un retroceso mayor que la tolerancia', () => {
    const now = epochMs(1_000_000);

    expect(isClockBehind(now, epochMs(1_000_000 + CLOCK_TOLERANCE_MS + 1))).toBe(true);
  });

  it('tolera pequeñas diferencias y relojes adelantados', () => {
    const now = epochMs(1_000_000);

    expect(isClockBehind(now, epochMs(1_000_000 + CLOCK_TOLERANCE_MS))).toBe(false);
    expect(isClockBehind(now, epochMs(1_000_000 - 60_000))).toBe(false);
  });
});
