import type { Locale } from '../../core/model/settings';

export type TranslationParams = Readonly<Record<string, string | number>>;

export interface Translator {
  readonly locale: Locale;
  /** Devuelve la clave si falta la traducción; nunca lanza. */
  t(key: string, params?: TranslationParams): string;
}
