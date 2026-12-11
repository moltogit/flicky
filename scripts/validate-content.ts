import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { formatZodError } from '../src/schemas/format-error';
import { PackSchema } from '../src/schemas/pack';
import type { CharacterDto } from '../src/schemas/pack';

const INITIAL_CHARACTER_ID = 'egg-01';

const findDuplicates = (ids: readonly string[]): string[] => {
  const seen = new Set<string>();
  const duplicated = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) {
      duplicated.add(id);
    } else {
      seen.add(id);
    }
  }

  return [...duplicated];
};

const reachableFrom = (characters: readonly CharacterDto[], startId: string): Set<string> => {
  const reachable = new Set<string>();
  if (!characters.some((character) => character.id === startId)) {
    return reachable;
  }

  reachable.add(startId);
  let changed = true;
  while (changed) {
    changed = false;
    for (const character of characters) {
      if (reachable.has(character.id)) {
        continue;
      }
      if (character.evolution.from.some((from) => reachable.has(from))) {
        reachable.add(character.id);
        changed = true;
      }
    }
  }

  return reachable;
};

const missingLocaleKeys = (
  nameKeys: readonly string[],
  locales: Record<string, Record<string, string>>,
  label: string,
): string[] => {
  const errors: string[] = [];

  for (const [locale, catalog] of Object.entries(locales)) {
    for (const key of nameKeys) {
      const value = catalog[key];
      if (typeof value !== 'string' || value.trim().length === 0) {
        errors.push(`${label}: falta la clave "${key}" en el locale "${locale}"`);
      }
    }
  }

  return errors;
};

/**
 * Valida un pack de contenido contra el esquema y sus referencias cruzadas.
 * Devuelve una lista de errores legibles; vacía si el pack es válido.
 */
export const validatePack = (
  pack: unknown,
  locales: Record<string, Record<string, string>>,
): string[] => {
  const parsed = PackSchema.safeParse(pack);
  if (!parsed.success) {
    return [`pack: ${formatZodError(parsed.error)}`];
  }

  const data = parsed.data;
  const errors: string[] = [];

  const characterIds = data.characters.map((character) => character.id);
  for (const id of findDuplicates(characterIds)) {
    errors.push(`personaje duplicado: "${id}"`);
  }

  const foodIds = data.foods.map((food) => food.id);
  for (const id of findDuplicates(foodIds)) {
    errors.push(`comida duplicada: "${id}"`);
  }

  const minigameIds = data.minigames.map((minigame) => minigame.id);
  for (const id of findDuplicates(minigameIds)) {
    errors.push(`minijuego duplicado: "${id}"`);
  }

  const knownCharacters = new Set(characterIds);
  for (const character of data.characters) {
    for (const from of character.evolution.from) {
      if (!knownCharacters.has(from)) {
        errors.push(`personaje "${character.id}": evolución desde "${from}" no existe`);
      }
    }
  }

  if (!knownCharacters.has(INITIAL_CHARACTER_ID)) {
    errors.push(`no existe el personaje inicial "${INITIAL_CHARACTER_ID}"`);
  } else {
    const reachable = reachableFrom(data.characters, INITIAL_CHARACTER_ID);
    for (const adult of data.characters.filter((character) => character.stage === 'adult')) {
      if (!reachable.has(adult.id)) {
        errors.push(`adulto "${adult.id}" no es alcanzable desde "${INITIAL_CHARACTER_ID}"`);
      }
    }
  }

  for (const character of data.characters) {
    if (character.nameKey.trim().length === 0) {
      errors.push(`personaje "${character.id}": nameKey vacío`);
    }
    if (
      (character.stage === 'child' || character.stage === 'teen' || character.stage === 'adult') &&
      character.evolution.criteria === undefined
    ) {
      errors.push(`personaje "${character.id}": falta criteria de evolución`);
    }
  }

  for (const food of data.foods) {
    if (food.nameKey.trim().length === 0) {
      errors.push(`comida "${food.id}": nameKey vacío`);
    }
  }

  const nameKeys = [
    data.nameKey,
    ...data.characters.map((character) => character.nameKey),
    ...data.foods.map((food) => food.nameKey),
    ...data.minigames.map((minigame) => minigame.nameKey),
  ];
  errors.push(...missingLocaleKeys(nameKeys, locales, 'i18n'));

  return errors;
};

const DEFAULT_PACK_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'content',
  'packs',
  'default',
);

const readJsonFile = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

const readLocales = (i18nDir: string): Record<string, Record<string, string>> => {
  const locales: Record<string, Record<string, string>> = {};

  for (const file of readdirSync(i18nDir)) {
    if (!file.endsWith('.json')) {
      continue;
    }
    const locale = file.slice(0, -'.json'.length);
    locales[locale] = readJsonFile(join(i18nDir, file)) as Record<string, string>;
  }

  return locales;
};

const main = (): void => {
  const packDir = process.argv[2] ?? DEFAULT_PACK_DIR;

  try {
    const pack = readJsonFile(join(packDir, 'pack.json'));
    const locales = readLocales(join(packDir, 'i18n'));
    const errors = validatePack(pack, locales);

    if (errors.length > 0) {
      console.error(`Contenido inválido en ${packDir}:`);
      for (const error of errors) {
        console.error(` - ${error}`);
      }
      process.exitCode = 1;
      return;
    }

    console.log(`Contenido válido: ${packDir}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo validar ${packDir}: ${message}`);
    process.exitCode = 1;
  }
};

const entrypoint = process.argv[1];
if (entrypoint !== undefined && import.meta.url === pathToFileURL(entrypoint).href) {
  main();
}
