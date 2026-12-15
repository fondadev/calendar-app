// アプリのアイコン（PNG）を作るスクリプト。外部ライブラリを使わず Node だけで描く。
// 使い方: npm run icons  → public/ に apple-touch-icon.png, icon-192.png, icon-512.png を書き出す
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [247, 244, 239]; // 背景（生成り色）
const ACCENT = [232, 138, 108]; // 上部の帯（やわらかいコーラル）
const CARD = [255, 255, 255]; // カード本体
const DOT = [120, 170, 160]; // 予定の点（くすんだ緑）

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function draw(size) {
  const s = size / 100; // 100 単位の座標で描く
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5) / s;
      const y = (py + 0.5) / s;
      let c = BG;
      if (inRoundRect(x, y, 18, 22, 82, 82, 10)) {
        c = y < 38 ? ACCENT : CARD;
        // 予定の点（3x2）
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 2; j++) {
            const cx = 33 + i * 17;
            const cy = 52 + j * 16;
            if ((x - cx) ** 2 + (y - cy) ** 2 <= 16) c = i === 2 && j === 1 ? ACCENT : DOT;
          }
        }
      }
      // 留め具
      if (inRoundRect(x, y, 32, 15, 38, 29, 3) || inRoundRect(x, y, 62, 15, 68, 29, 3)) c = [90, 90, 90];
      const o = py * (size * 3 + 1) + 1 + px * 3;
      raw[o] = c[0];
      raw[o + 1] = c[1];
      raw[o + 2] = c[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/', import.meta.url);
for (const [name, size] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  writeFileSync(new URL(name, out), draw(size));
  console.log('wrote public/' + name);
}
