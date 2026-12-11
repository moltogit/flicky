import { describe, expect, it } from 'vitest';
import { bobY, isBlinking, walkAmplitude, wanderX } from '../../src/adapters/render/motion';

describe('movimiento de la mascota', () => {
  it('el paseo es determinista y respeta la amplitud', () => {
    expect(wanderX(0, 0)).toBe(0);

    for (let frame = 0; frame < 400; frame += 7) {
      expect(Math.abs(wanderX(frame, 6))).toBeLessThanOrEqual(6);
    }

    expect(wanderX(0, 6)).not.toBe(wanderX(54, 6));
  });

  it('respira, rebota y parpadea', () => {
    expect(bobY(0, 'idle')).toBe(0);
    expect(bobY(10, 'idle')).toBe(-1);
    expect(bobY(6, 'happy')).toBe(-2);
    expect(bobY(0, 'sleep')).toBe(0);
    expect(bobY(25, 'sleep')).toBe(-1);
    expect(bobY(0, 'sick')).toBe(0);

    expect(isBlinking(0, 'idle')).toBe(false);
    expect(isBlinking(60, 'idle')).toBe(true);
    expect(isBlinking(60, 'sick')).toBe(false);
  });

  it('no pasea dormida, enferma o muerta y modula por escala', () => {
    expect(walkAmplitude(1, 'sleep')).toBe(0);
    expect(walkAmplitude(1, 'sick')).toBe(0);
    expect(walkAmplitude(1, 'dead')).toBe(0);
    expect(walkAmplitude(1, 'sad')).toBe(2);
    expect(walkAmplitude(0, 'idle')).toBe(2);
    expect(walkAmplitude(1, 'idle')).toBe(6);
    expect(walkAmplitude(2, 'idle')).toBe(3);
    expect(walkAmplitude(3, 'idle')).toBe(7);
  });
});
