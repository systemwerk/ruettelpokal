// Kleiner wiederholbarer Zufall: gleicher Startwert, gleiche Strecke auf jedem Handy.
export function rng(s) {
  s >>>= 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.zw = (a, b) => a + (b - a) * f();
  f.aus = l => l[f() * l.length | 0];
  return f;
}
export function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const weich = t => { t = klemm(t, 0, 1); return t * t * (3 - 2 * t); };
