export type MinigameId = 'guess' | 'catch';

export interface MinigameConfig {
  readonly id: MinigameId;
  readonly nameKey: string;
  readonly rounds: number;
  readonly happinessPerWin: number;
  readonly weightPerWin: number;
  readonly dailyCap: number;
}

export interface MinigameProgress {
  readonly day: number;
  readonly plays: Readonly<Record<MinigameId, number>>;
}

export const EMPTY_MINIGAME_PROGRESS: MinigameProgress = {
  day: 0,
  plays: { guess: 0, catch: 0 },
};
