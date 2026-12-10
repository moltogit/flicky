import type { EpochMs } from '../../core/model/epoch';

/** Puerto de tiempo. El dominio nunca lee el reloj directamente. */
export interface Clock {
  now(): EpochMs;
}
