import type { AudioPort } from '../../application/ports/audio';

/** Silencio hasta que llegue la síntesis de audio en M5. */
export class NoopAudio implements AudioPort {
  #muted = true;

  play(): void {
    // intencionalmente vacío
  }

  setMuted(muted: boolean): void {
    this.#muted = muted;
  }

  isMuted(): boolean {
    return this.#muted;
  }
}
