import type { Clock } from '../../application/ports/clock';
import { epochMs, type EpochMs } from '../../core/model/epoch';

/** Reloj controlable para tests, simulación y modo debug. */
export class ManualClock implements Clock {
  #now: EpochMs;

  constructor(initial: EpochMs) {
    this.#now = initial;
  }

  now(): EpochMs {
    return this.#now;
  }

  set(now: EpochMs): void {
    this.#now = now;
  }

  advance(ms: number): void {
    this.#now = epochMs(this.#now + ms);
  }
}
