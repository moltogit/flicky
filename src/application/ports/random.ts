/** Generador de números pseudoaleatorios en [0, 1). */
export interface Random {
  next(): number;
}
