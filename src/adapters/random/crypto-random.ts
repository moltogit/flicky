import type { Random } from '../../application/ports/random';

/** Aleatoriedad criptográfica del navegador. */
export class CryptoRandom implements Random {
  next(): number {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    const value = buffer[0] ?? 0;
    return value / 4_294_967_296;
  }
}
