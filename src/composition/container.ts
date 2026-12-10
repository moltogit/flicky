import type { Clock } from '../application/ports/clock';
import { BrowserClock } from '../adapters/clock/browser-clock';

export interface Container {
  readonly clock: Clock;
}

/** Composition root: único lugar que conoce implementaciones concretas. */
export const createContainer = (): Container => ({
  clock: new BrowserClock(),
});
