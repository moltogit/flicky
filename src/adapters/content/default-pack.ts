import en from '../../../content/packs/default/i18n/en.json';
import es from '../../../content/packs/default/i18n/es.json';
import packJson from '../../../content/packs/default/pack.json';
import { PackSchema, type PackDto } from '../../schemas/pack';
import type { Catalog, Catalogs } from '../i18n/catalog-translator';

export const defaultPack: PackDto = PackSchema.parse(packJson);

export const defaultCatalogs: Catalogs = {
  es: es as Catalog,
  en: en as Catalog,
};
