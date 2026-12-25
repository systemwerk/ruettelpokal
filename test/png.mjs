import zlib from 'node:zlib'; import fs from 'node:fs';
import { PAL, W, H } from '../js/gfx.js';
const T = PAL.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), 4 + b.length); return o; };
export function png(rgb, w, h, datei) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(datei, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
export function bogen(bilder, spalten, datei, k = 2) { // Bildspeicher-Kopien als Kontaktbogen
  const z = Math.ceil(bilder.length / spalten), w = (W * k + 6) * spalten, h = (H * k + 6) * z, rgb = Buffer.alloc(w * h * 3, 40);
  bilder.forEach((b, n) => { const ox = (n % spalten) * (W * k + 6), oy = (n / spalten | 0) * (H * k + 6);
    for (let y = 0; y < H * k; y++) for (let x = 0; x < W * k; x++) { const c = T[b[(y / k | 0) * W + (x / k | 0)]], o = ((oy + y) * w + ox + x) * 3; rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]; } });
  png(rgb, w, h, datei);
}
