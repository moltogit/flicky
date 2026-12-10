export type Locale = 'es' | 'en';

export interface Settings {
  readonly sound: boolean;
  readonly language: Locale;
  readonly reduceMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  language: 'es',
  reduceMotion: false,
};
