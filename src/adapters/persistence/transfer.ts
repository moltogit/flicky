import { fail } from '../../core/errors';
import type { Save } from '../../core/model/save';
import { err, type DomainError, type Result } from '../../core/result';
import { migrateSave } from './migrations';
import { decodeSave, encodeSave } from './save-codec';

const PREFIX = 'FLICKY1';
const MAX_CODE_LENGTH = 200_000;

const TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

const crc32 = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
};

const toBase64Url = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (value: string): string => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '==='.slice((normalized.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

/** Serializa la partida como código portable con checksum. */
export const exportSaveCode = (save: Save): string => {
  const json = JSON.stringify(encodeSave(save));
  return `${PREFIX}.${crc32(json)}.${toBase64Url(json)}`;
};

/** Valida checksum, migra versiones antiguas y decodifica el save. */
export const importSaveCode = (code: string): Result<Save, DomainError> => {
  const trimmed = code.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_CODE_LENGTH) {
    return err(fail('INVALID_SAVE', 'El código de partida está vacío o es demasiado largo'));
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== PREFIX) {
    return err(fail('INVALID_SAVE', 'El código de partida no tiene el formato esperado'));
  }

  const checksum = parts[1] ?? '';
  const payload = parts[2] ?? '';

  let json: string;
  try {
    json = fromBase64Url(payload);
  } catch {
    return err(fail('INVALID_SAVE', 'El código de partida está corrupto'));
  }

  if (crc32(json) !== checksum) {
    return err(fail('INVALID_SAVE', 'El checksum del código no coincide'));
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    return err(fail('INVALID_SAVE', 'El código no contiene una partida válida'));
  }

  return decodeSave(migrateSave(parsed));
};
