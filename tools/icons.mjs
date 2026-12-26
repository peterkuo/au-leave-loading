// Custom minimalist stacked leave-loading icon for au-leave-loading (#f5f3ec & #d9a441 on #2f5746 sage).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundRect(x, y, rx, ry, rw, rh, r) {
  const cx = Math.max(rx + r, Math.min(x, rx + rw - r));
  const cy = Math.max(ry + r, Math.min(y, ry + rh - r));
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh &&
    Math.hypot(x - cx, y - cy) <= r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const r = n * 0.04;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Calendar frame / leave bar + 17.5% gold loading cap + super accent bar
      const topTabL = inRoundRect(u, v, n * 0.30, n * 0.17, n * 0.07, n * 0.11, r * 0.6);
      const topTabR = inRoundRect(u, v, n * 0.63, n * 0.17, n * 0.07, n * 0.11, r * 0.6);
      const header = inRoundRect(u, v, n * 0.20, n * 0.24, n * 0.60, n * 0.12, r);
      const barBase = inRoundRect(u, v, n * 0.20, n * 0.43, n * 0.41, n * 0.14, r);
      const barLoad = inRoundRect(u, v, n * 0.64, n * 0.43, n * 0.16, n * 0.14, r);
      const barTerm = inRoundRect(u, v, n * 0.20, n * 0.64, n * 0.49, n * 0.14, r);
      let color = 0x2f5746;
      if (barLoad) color = 0xd9a441;
      else if (topTabL || topTabR || header || barBase || barTerm) color = 0xf5f3ec;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
