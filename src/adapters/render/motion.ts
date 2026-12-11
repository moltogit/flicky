export type Mood = 'idle' | 'happy' | 'sad' | 'sleep' | 'sick' | 'dead';

/** Desplazamiento horizontal determinista para el paseo en pantalla. */
export const wanderX = (frame: number, amplitude: number): number =>
  Math.round(Math.sin(frame / 36) * amplitude);

/** Rebote vertical por estado; el sueño respira despacio. */
export const bobY = (frame: number, mood: Mood): number => {
  if (mood === 'happy') {
    return frame % 12 < 6 ? 0 : -2;
  }
  if (mood === 'idle') {
    return frame % 16 < 8 ? 0 : -1;
  }
  if (mood === 'sleep') {
    return frame % 48 < 24 ? 0 : -1;
  }
  return 0;
};

/** Parpadeo breve en estados despiertos. */
export const isBlinking = (frame: number, mood: Mood): boolean =>
  (mood === 'idle' || mood === 'happy') && frame % 64 >= 58;

/** Amplitud del paseo según escala y estado. */
export const walkAmplitude = (scale: number, mood: Mood): number => {
  if (mood === 'sick' || mood === 'sleep' || mood === 'dead') {
    return 0;
  }
  if (mood === 'sad') {
    return 2;
  }
  switch (scale) {
    case 0:
      return 2;
    case 2:
      return 3;
    case 3:
      return 7;
    case 1:
    default:
      return 6;
  }
};
