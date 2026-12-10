import type { Clock } from '../../application/ports/clock';
import { epochMs, type EpochMs } from '../../core/model/epoch';

/** Adaptador de reloj basado en el reloj del navegador. */
export class BrowserClock implements Clock {
  now(): EpochMs {
    return epochMs(Date.now());
  }
}
