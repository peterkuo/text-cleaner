// Minimalist geometric text-cleaner emblem (zero external assets).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function roundedBar(px, py, x0, y0, x1, y1, r) {
  const cx = Math.max(x0 + r, Math.min(x1 - r, px));
  const cy = Math.max(y0 + r, Math.min(y1 - r, py));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const len2 = abx * abx + aby * aby;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / len2));
  const dx = px - (ax + t * abx);
  const dy = py - (ay + t * aby);
  return Math.hypot(dx, dy);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const r = n * 0.042;
  const barH = n * 0.084;
  const left = n * 0.21;
  const bars = [
    { y: n * 0.30, x1: n * 0.79, color: 0xf5f3ec },
    { y: n * 0.50, x1: n * 0.67, color: 0xf5f3ec },
    { y: n * 0.70, x1: n * 0.53, color: 0xbfd0c5 }
  ];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let rgb = 0x2e5746; // deep calm forest background
      for (const b of bars) {
        if (roundedBar(px, py, left, b.y - barH / 2, b.x1, b.y + barH / 2, r)) {
          rgb = b.color;
          break;
        }
      }
      // Subtle crisp checkmark accent in lower-right indicating cleaned output.
      if (
        distToSegment(px, py, n * 0.62, n * 0.69, n * 0.69, n * 0.76) <= n * 0.036 ||
        distToSegment(px, py, n * 0.69, n * 0.76, n * 0.81, n * 0.62) <= n * 0.036
      ) {
        rgb = 0xf5f3ec;
      }
      data.writeUIntBE(rgb, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
