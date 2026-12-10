declare const epochBrand: unique symbol;

/**
 * Marca temporal en milisegundos desde epoch Unix.
 * El tipo evita confundir milisegundos con minutos u otras magnitudes.
 */
export type EpochMs = number & { readonly [epochBrand]: 'EpochMs' };

const isFiniteNumber = (value: number): boolean => Number.isFinite(value);

/** Construye un EpochMs validando que sea un número finito. */
export const epochMs = (value: number): EpochMs => {
  if (!isFiniteNumber(value)) {
    throw new RangeError(`EpochMs debe ser finito, recibido: ${String(value)}`);
  }
  return value as EpochMs;
};
