import type { AudioPort, SoundId } from '../../application/ports/audio';

interface Tone {
  readonly freq: number;
  readonly ms: number;
  readonly delay?: number;
  readonly type?: OscillatorType;
  readonly gain?: number;
}

const arpeggio = (freqs: readonly number[], ms: number, step: number): readonly Tone[] =>
  freqs.map((freq, index) => ({ freq, ms, delay: index * step }));

const SOUNDS: Readonly<Record<SoundId, readonly Tone[]>> = {
  select: [{ freq: 660, ms: 50 }],
  cancel: [{ freq: 330, ms: 60 }],
  eat: [
    { freq: 440, ms: 60 },
    { freq: 660, ms: 70, delay: 60 },
  ],
  happy: [
    { freq: 880, ms: 90 },
    { freq: 1108, ms: 90, delay: 90 },
  ],
  sad: [{ freq: 220, ms: 160, type: 'triangle' }],
  poop: [{ freq: 150, ms: 100, type: 'triangle' }],
  sick: [{ freq: 200, ms: 220, type: 'sawtooth', gain: 0.05 }],
  evolve: arpeggio([523, 659, 784, 1046], 100, 90),
  death: arpeggio([392, 330, 262], 180, 160),
  attention: [
    { freq: 988, ms: 70 },
    { freq: 988, ms: 70, delay: 120 },
  ],
};

const STORAGE_KEY = 'flicky:audio:muted';

const readMuted = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const persistMuted = (muted: boolean): void => {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // almacenamiento bloqueado: el estado vive solo en memoria
  }
};

type AudioContextConstructor = typeof AudioContext;

const resolveContextConstructor = (): AudioContextConstructor | null => {
  if (typeof window === 'undefined') {
    return null;
  }
  const candidate =
    window.AudioContext ??
    (window as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  return candidate ?? null;
};

/** Sintetizador WebAudio: sin assets, sin licencias, con envelope para evitar clics. */
export class WebAudioSynth implements AudioPort {
  #context: AudioContext | null = null;
  #muted: boolean;

  constructor() {
    this.#muted = readMuted();
  }

  play(sound: SoundId): void {
    if (this.#muted) {
      return;
    }

    const context = this.#ensureContext();
    if (context === null) {
      return;
    }

    const now = context.currentTime;

    for (const tone of SOUNDS[sound]) {
      const start = now + (tone.delay ?? 0) / 1000;
      const duration = tone.ms / 1000;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = tone.type ?? 'square';
      oscillator.frequency.value = tone.freq;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(tone.gain ?? 0.07, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }
  }

  setMuted(muted: boolean): void {
    this.#muted = muted;
    persistMuted(muted);
  }

  isMuted(): boolean {
    return this.#muted;
  }

  #ensureContext(): AudioContext | null {
    if (this.#context === null) {
      const Constructor = resolveContextConstructor();
      if (Constructor === null) {
        return null;
      }
      this.#context = new Constructor();
    }

    if (this.#context.state === 'suspended') {
      void this.#context.resume();
    }

    return this.#context;
  }
}
