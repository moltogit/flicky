export type Brand<T, B extends string> = T & { readonly __brand: B };

export interface BoundedType<T extends number> {
  readonly min: number;
  readonly max: number;
  /** Construye el valor y falla si está fuera de rango. Úsalo en fronteras. */
  of(value: number): T;
  /** Ajusta al rango (redondeando). Úsalo en la simulación. */
  clamp(value: number): T;
}

const bounded = <T extends number>(name: string, min: number, max: number): BoundedType<T> => {
  const of = (value: number): T => {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(`${name} debe ser un entero entre ${min} y ${max}; recibido ${value}`);
    }
    return value as unknown as T;
  };

  const clamp = (value: number): T => {
    if (!Number.isFinite(value)) {
      throw new RangeError(`${name} debe ser finito; recibido ${value}`);
    }
    return of(Math.min(max, Math.max(min, Math.round(value))));
  };

  return { min, max, of, clamp };
};

export type Hunger = Brand<number, 'Hunger'>;
/** Corazones de hambre: 0 (muerto de hambre) a 4 (lleno). */
export const Hunger = bounded<Hunger>('Hunger', 0, 4);

export type Happiness = Brand<number, 'Happiness'>;
/** Corazones de felicidad: 0 a 4. */
export const Happiness = bounded<Happiness>('Happiness', 0, 4);

export type Discipline = Brand<number, 'Discipline'>;
/** Disciplina en porcentaje: 0 a 100. */
export const Discipline = bounded<Discipline>('Discipline', 0, 100);

export type Weight = Brand<number, 'Weight'>;
/** Peso en unidades de juego: 1 a 99. */
export const Weight = bounded<Weight>('Weight', 1, 99);

export type AgeMinutes = Brand<number, 'AgeMinutes'>;
/** Edad en minutos de juego: nunca negativa. */
export const AgeMinutes = bounded<AgeMinutes>('AgeMinutes', 0, Number.MAX_SAFE_INTEGER);

export type PoopCount = 0 | 1 | 2 | 3;
export const POOP_MAX: PoopCount = 3;

export const poopCount = (value: number): PoopCount => {
  const clamped = Math.min(3, Math.max(0, Math.round(value)));
  return clamped as PoopCount;
};

export const isStarving = (hunger: Hunger): boolean => hunger === 0;
export const isMiserable = (happiness: Happiness): boolean => happiness === 0;
export const isOverweight = (weight: Weight, threshold: number): boolean => weight > threshold;
