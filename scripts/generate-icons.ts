import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Genera los iconos PNG de la PWA sin dependencias externas.
 * Dibuja un huevo sobre el fondo oscuro y lo escala con nearest neighbor.
 */

const SIZE = 64;

interface Color {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const hex = (value: string): Color => ({
  r: Number.parseInt(value.slice(1, 3), 16),
  g: Number.parseInt(value.slice(3, 5), 16),
  b: Number.parseInt(value.slice(5, 7), 16),
  a: 255,
});

const BG = hex('#0f1a12');
const EGG = hex('#c9d8b6');
const INK = hex('#0f1a12');
const TRANSPARENT: Color = { r: 0, g: 0, b: 0, a: 0 };

const inRoundedRect = (x: number, y: number, size: number, radius: number): boolean => {
  const dx = Math.min(x, size - 1 - x);
  const dy = Math.min(y, size - 1 - y);
  if (dx >= radius || dy >= radius) {
    return true;
  }
  return (radius - dx) ** 2 + (radius - dy) ** 2 <= radius ** 2;
};

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

const inCircle = (x: number, y: number, cx: number, cy: number, r: number): boolean =>
  (x - cx) ** 2 + (y - cy) ** 2 <= r ** 2;

const sample = (x: number, y: number): Color => {
  if (!inRoundedRect(x, y, SIZE, 13)) {
    return TRANSPARENT;
  }
  if (inEllipse(x, y, 32, 34, 16, 21)) {
    if (inCircle(x, y, 26, 30, 2.5) || inCircle(x, y, 37, 26, 2) || inCircle(x, y, 30, 41, 2)) {
      return INK;
    }
    return EGG;
  }
  return BG;
};

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer: Buffer): number => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type: string, data: Buffer): Buffer => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
};

const encodePng = (size: number): Buffer => {
  const raw = Buffer.alloc(size * (size * 4 + 1));

  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const sourceX = Math.floor((x * SIZE) / size);
      const sourceY = Math.floor((y * SIZE) / size);
      const color = sample(sourceX, sourceY);
      const offset = row + 1 + x * 4;
      raw[offset] = color.r;
      raw[offset + 1] = color.g;
      raw[offset + 2] = color.b;
      raw[offset + 3] = color.a;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const outputDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(outputDir, { recursive: true });

for (const size of [192, 512]) {
  const path = join(outputDir, `icon-${size}.png`);
  writeFileSync(path, encodePng(size));
  console.log(`icono ${size}x${size} → ${path}`);
}
