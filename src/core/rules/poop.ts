import type { Balance } from '../model/balance';
import type { RandomSource } from '../random';

/** Intervalo aleatorio hasta la siguiente caca, acotado al rango del pack. */
export const randomPoopDelay = (balance: Balance, random: RandomSource): number => {
  const min = Math.ceil(balance.poopIntervalMinutesMin);
  const max = Math.floor(balance.poopIntervalMinutesMax);

  if (max <= min) {
    return Math.max(1, min);
  }

  return min + Math.floor(random.next() * (max - min + 1));
};
