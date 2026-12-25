// Aus dem Namen entsteht eine Flagge: 12x8 Felder, immer dieselbe fuer denselben Namen.
import { rect, rahmen, F } from './gfx.js';
import { rng, hash } from './zufall.js';
import { norm } from './font.js';
const TON = [[2, 1, 6], [6, 7, 1], [5, 1, 2], [0, 7, 2], [4, 7, 1], [3, 1, 6], [2, 7, 0], [6, 1, 10], [5, 7, 0], [14, 1, 2], [8, 7, 0], [4, 1, 3], [13, 6, 1], [10, 0, 1], [7, 2, 0], [3, 0, 7]];
const ZEICHEN = [ // 5x5
  ['..#..', '.###.', '#####', '.###.', '..#..'], ['..#..', '..#..', '#####', '..#..', '..#..'],
  ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], ['.#.#.', '#####', '#####', '.###.', '..#..'],
  ['#.#.#', '#####', '.###.', '.###.', '#####'], ['..#..', '.###.', '.###.', '#####', '..#..'],
  ['.###.', '#...#', '#...#', '#...#', '.###.'], ['###..', '#.#..', '#####', '..#.#', '..###'],
  ['.###.', '#.#.#', '#####', '#...#', '.###.'], ['....#', '...##', '#.##.', '.##..', '#.#..']
];
const lager = new Map();
export function flagge(name) {
  const n = norm(name).trim() || '?';
  if (lager.has(n)) return lager.get(n);
  const r = rng(hash(n) ^ 0x51d), [a, b, c] = r.aus(TON), art = r() * 8 | 0, z = [];
  for (let y = 0; y < 8; y++) { z.push([]); for (let x = 0; x < 12; x++) {
    let f = a;
    if (art === 0) f = x < 4 ? a : x < 8 ? b : c;
    if (art === 1) f = y < 3 ? a : y < 5 ? b : c;
    if (art === 2) f = (x === 3 || x === 4 || y === 3 || y === 4) ? b : a;
    if (art === 3) f = x <= Math.min(y, 7 - y) + 1 ? c : y < 4 ? a : b;
    if (art === 4) f = Math.abs(x * 7 / 11 - y) < 1.1 ? b : x * 7 / 11 > y ? a : c;
    if (art === 5) f = x < 6 === y < 4 ? a : b;
    if (art === 6) f = (y & 1) ? b : a;
    if (art === 7) f = (x === 0 || x === 11 || y === 0 || y === 7) ? b : a;
    z[y].push(f);
  } }
  if (art !== 0 && art !== 3 && art !== 4 || r() < .3) {
    const s = r.aus(ZEICHEN), ox = art === 6 ? 0 : art === 5 ? 4 : r() < .3 ? 1 : 4, oy = r() < .5 ? 1 : 2;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      if (art === 6 || art === 5) z[y + oy][x + ox] = a;
      if (s[y][x] === '#') z[y + oy][x + ox] = art === 2 ? c : art === 6 || art === 5 ? c : (r.c ??= r() < .5 ? b : c);
    }
  }
  const o = { z, farben: [a, b, c], hemd: a === 1 ? b : a, hemd2: b };
  lager.set(n, o); return o;
}
export function malFlagge(name, x, y, s = 2, welle = -1) {
  const { z } = flagge(name);
  if (welle < 0) rahmen(x - 2, y - 2, 12 * s + 4, 8 * s + 4, F.schwarz, 2);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const d = welle < 0 ? 0 : Math.round(Math.sin(welle * 5 - i * .6) * s * .45 * Math.min(1, i / 4));
    rect(x + i * s, y + j * s + d, s, s, z[j][i]);
  }
}
