export type HapticPattern = number | readonly number[];

export interface Haptics {
  vibrate(pattern: HapticPattern): void;
  isSupported(): boolean;
}
