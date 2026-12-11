import { epochMs, type EpochMs } from '../model/epoch';

export const CLOCK_TOLERANCE_MS = 60_000;

/** El reloj del dispositivo parece haber retrocedido respecto al save. */
export const isClockBehind = (now: EpochMs, lastTick: EpochMs): boolean =>
  epochMs(now + CLOCK_TOLERANCE_MS) < lastTick;
