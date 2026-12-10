/** Fuente de aleatoriedad pura; el dominio nunca usa Math.random(). */
export interface RandomSource {
  next(): number;
}
