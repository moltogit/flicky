import type { TranslationParams, Translator } from '../../application/ports/translator';
import type { Locale } from '../../core/model/settings';

export type Catalog = Readonly<Record<string, string>>;
export type Catalogs = Readonly<Record<Locale, Catalog>>;

const interpolate = (template: string, params: TranslationParams | undefined): string => {
  if (params === undefined) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
};

/** Traductor simple por catálogo; si falta la clave, devuelve la clave. */
export class CatalogTranslator implements Translator {
  readonly locale: Locale;
  readonly #catalogs: Catalogs;

  constructor(catalogs: Catalogs, locale: Locale) {
    this.#catalogs = catalogs;
    this.locale = locale;
  }

  t(key: string, params?: TranslationParams): string {
    const template = this.#catalogs[this.locale][key] ?? this.#catalogs.es[key] ?? key;
    return interpolate(template, params);
  }
}
