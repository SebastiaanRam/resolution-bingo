// Regenerates the PWA icons: node scripts/make-icons.js
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const BG = rgb('#f8f8f4');
const FILLED = rgb('#7663b0');
const EMPTY = rgb('#e5edc2');

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** A 3x3 bingo grid with one diagonal filled. `margin` is the share left empty per side. */
function icon(size, margin) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const start = size * margin;
  const cell = (size - 2 * start) / 3;
  const gap = cell * 0.1;
  const radius = cell * 0.18;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = BG;
      const col = Math.floor((x - start) / cell);
      const row = Math.floor((y - start) / cell);
      if (col >= 0 && col < 3 && row >= 0 && row < 3) {
        const half = cell / 2 - gap / 2;
        const dx = Math.max(Math.abs(x - start - (col + 0.5) * cell) - (half - radius), 0);
        const dy = Math.max(Math.abs(y - start - (row + 0.5) * cell) - (half - radius), 0);
        if (Math.hypot(dx, dy) <= radius) color = row === col ? FILLED : EMPTY;
      }
      raw.set(color, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2], 8); // 8-bit RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

writeFileSync('static/icon-192.png', icon(192, 0.1));
writeFileSync('static/icon-512.png', icon(512, 0.1));
writeFileSync('static/icon-maskable.png', icon(512, 0.2));
writeFileSync('static/apple-touch-icon.png', icon(180, 0.12));
