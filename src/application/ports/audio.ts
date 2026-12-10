export type SoundId =
  | 'select'
  | 'cancel'
  | 'eat'
  | 'happy'
  | 'sad'
  | 'poop'
  | 'sick'
  | 'evolve'
  | 'death'
  | 'attention';

export interface AudioPort {
  play(sound: SoundId): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
}
