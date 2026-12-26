// Bildspeicher wie beim C64: 16 feste Farben, Zeichnungen in doppelt breiten
// Pixeln (Multicolor), Schrift in feinen Pixeln (Hires).
import { BITS, norm } from './font.js';

export const W = 320, H = 240;
export const buf = new Uint8Array(W * H);
export const PAL = ['#000000','#ffffff','#813338','#75cec8','#8e3c97','#56ac4d','#2e2c9b','#edf171',
  '#8e5029','#553800','#c46c71','#4a4a4a','#7b7b7b','#a9ff9f','#706deb','#b2b2b2'];
export const F = { schwarz:0, weiss:1, rot:2, tuerkis:3, lila:4, gruen:5, blau:6, gelb:7,
  orange:8, braun:9, hellrot:10, dgrau:11, grau:12, hellgruen:13, hellblau:14, hellgrau:15 };
const RGBA = new Uint32Array(PAL.map(h => {
  const n = parseInt(h.slice(1), 16);
  return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
}));

let cv, cx, klein, kx, bild, bild32, teile = 1;
export function init(canvas) {
  cv = canvas; cx = cv.getContext('2d', { alpha: false });
  klein = document.createElement('canvas'); klein.width = W; klein.height = H;
  kx = klein.getContext('2d', { alpha: false });
  bild = kx.createImageData(W, H); bild32 = new Uint32Array(bild.data.buffer);
  groesse();
}
// Doppelbild: zwei Bilder nebeneinander, fuer zwei Spieler gleichzeitig
export function teilen(n) { teile = n; groesse(); }
export function groesse() {
  if (!cv) return;
  const br = cv.getBoundingClientRect().width || W;
  const k = Math.max(1, Math.min(6, Math.ceil(br * (window.devicePixelRatio || 1) / (W * teile) - 0.05)));
  if (cv.width !== W * k * teile || cv.height !== H * k) { cv.width = W * k * teile; cv.height = H * k; }
}
export function zeigen(teil = 0) {
  for (let i = 0; i < buf.length; i++) bild32[i] = RGBA[buf[i]];
  kx.putImageData(bild, 0, 0);
  cx.imageSmoothingEnabled = false;
  const k = cv.height / H, x0 = teil * W * k;
  cx.drawImage(klein, x0, 0, W * k, H * k);
  if (teil) { cx.fillStyle = '#000'; cx.fillRect(x0 - k, 0, 2 * k, cv.height); }
  if (k >= 3) { // dezente Bildzeilen der Roehre
    cx.fillStyle = 'rgba(0,0,0,.13)';
    for (let y = 0; y < H; y++) cx.fillRect(x0, (y + 1) * k - 1, W * k, 1);
  }
}

// ---------- Grundformen ----------
export function cls(c) { buf.fill(c); }
export function px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c; }
export function hl(x0, x1, y, c) { // waagerecht, x1 ausschliesslich
  y |= 0; if (y < 0 || y >= H) return;
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1));
  if (x1 > x0) buf.fill(c, y * W + x0, y * W + x1);
}
export function rect(x, y, w, h, c) {
  const y0 = Math.max(0, Math.round(y)), y1 = Math.min(H, Math.round(y + h));
  const x0 = Math.max(0, Math.round(x)), x1 = Math.min(W, Math.round(x + w));
  if (x1 > x0) for (let i = y0; i < y1; i++) buf.fill(c, i * W + x0, i * W + x1);
}
const G2 = v => Math.round(v / 2) * 2;
export function mrect(x, y, w, h, c) { const a = G2(x), b = G2(x + w); rect(a, y, Math.max(2, b - a), h, c); }
export function rahmen(x, y, w, h, c, d = 2) {
  rect(x, y, w, d, c); rect(x, y + h - d, w, d, c); rect(x, y, d, h, c); rect(x + w - d, y, d, h, c);
}
// Bayer 4x4 auf Doppelpixeln
const BAY = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export function raster(x, y, w, h, a, b, t) { // Anteil t von Farbe b in a; a = -1: durchsichtig
  const y0 = Math.max(0, Math.round(y)), y1 = Math.min(H, Math.round(y + h));
  const x0 = Math.max(0, G2(x)), x1 = Math.min(W, G2(x + w));
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i += 2) {
    const c = BAY[(j & 3) * 4 + (i >> 1 & 3)] < t * 16 ? b : a;
    if (c >= 0) { buf[j * W + i] = c; buf[j * W + i + 1] = c; }
  }
}
// Himmel im Rasterzeilen-Stil: Uebergang nur ueber ganze Bildzeilen
const ZEIL = [.2, .7, .45, .92];
export function himmel(y0, y1, farben) {
  const n = farben.length - 1;
  for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y++) {
    const f = Math.min(n - .001, (y - y0) / (y1 - y0) * n), i = f | 0;
    hl(0, W, y, f - i > ZEIL[y & 3] ? farben[i + 1] : farben[i]);
  }
}
export function linie(x0, y0, x1, y1, c, dick = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  if (Math.abs(x1 - x0) + Math.abs(y1 - y0) > 4000) return;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    if (dick === 1) px(x0, y0, c); else rect(x0 - (dick >> 1), y0 - (dick >> 1), dick, dick, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}
// Vieleck in Doppelpixeln; c2/t mischen eine zweite Farbe ein
export function poly(p, c, c2 = -1, t = 0) {
  let a = 1e9, b = -1e9;
  for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
  a = Math.max(0, Math.ceil(a - .5)); b = Math.min(H - 1, Math.floor(b - .5 + .999));
  const n = p.length / 2;
  for (let y = a; y <= b; y++) {
    const yy = y + .5, xs = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, y0 = p[i * 2 + 1], y1 = p[j * 2 + 1];
      if ((y0 <= yy) !== (y1 <= yy)) xs.push(p[i * 2] + (yy - y0) / (y1 - y0) * (p[j * 2] - p[i * 2]));
    }
    xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.max(0, G2(xs[i])), x1 = Math.min(W, G2(xs[i + 1]));
      if (x1 <= x0) continue;
      if (c2 < 0) buf.fill(c, y * W + x0, y * W + x1);
      else for (let x = x0; x < x1; x += 2) {
        const f = BAY[(y & 3) * 4 + (x >> 1 & 3)] < t * 16 ? c2 : c;
        if (f >= 0) { buf[y * W + x] = f; buf[y * W + x + 1] = f; }
      }
    }
  }
}
export function ell(x, y, rx, ry, c, c2 = -1, t = 0) {
  for (let j = Math.ceil(-ry); j <= ry; j++) {
    const b = rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry || 1)));
    if (c2 < 0) { const a = G2(x - b); rect(a, y + j, Math.max(2, G2(x + b) - a), 1, c); }
    else raster(x - b, y + j, 2 * b, 1, c, c2, t);
  }
}
// Glied: dicker Strich mit runden Enden in Doppelpixeln
export function glied(x0, y0, x1, y1, d, c) {
  const r = d / 2, r2 = r * r + .3, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-6;
  const ya = Math.max(0, Math.floor(Math.min(y0, y1) - r)), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r));
  const xa = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1) & ~1), xb = Math.min(W - 2, Math.ceil(Math.max(x0, x1) + r));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x += 2) {
    const px_ = x + 1 - x0, py = y + .5 - y0;
    const t = Math.max(0, Math.min(1, (px_ * dx + py * dy) / l2));
    const ex = px_ - t * dx, ey = py - t * dy;
    if (ex * ex + ey * ey <= r2) { buf[y * W + x] = c; buf[y * W + x + 1] = c; }
  }
}
// ---------- Schrift ----------
const UMLAUT = { Ä: 'A', Ö: 'O', Ü: 'U' };
export function breite(s, sx = 1) { return norm(s).length * 8 * sx; }
// o: sx, sy (Dehnung), m: 'l'|'m'|'r', bg, sch (Schattenfarbe), reihe(y)->Farbe
export function text(s, x, y, c, o = {}) {
  s = norm(s); const sx = o.sx || 1, sy = o.sy || 1, br = s.length * 8 * sx;
  if (o.m === 'm') x -= br / 2; else if (o.m === 'r') x -= br;
  x = Math.round(x); y = Math.round(y);
  if (o.bg !== undefined) { const h = /[ÄÖÜ]/.test(s) ? 2 * sy + 1 : 1; rect(x - 2, y - h, br + 3, 8 * sy + h, o.bg); }
  if (o.sch !== undefined) text(s, x + (o.sd || sx), y + (o.sd || sy), o.sch, { sx, sy });
  for (const ch of s) {
    const um = UMLAUT[ch], z = BITS[um || ch] || BITS['?'];
    // Punkte sitzen ueber der Zelle, sonst sehen Umlaute wie Kleinbuchstaben aus
    if (um) for (const i of [1, 5]) rect(x + i * sx, y - 2 * sy, 2 * sx, sy, o.reihe ? o.reihe(y) : c);
    if (x > -8 * sx && x < W) for (let j = 0; j < 8; j++) {
      const b = z[j]; if (!b) continue;
      for (let i = 0; i < 8; i++) if (b & (128 >> i)) {
        if (o.reihe) for (let k = 0; k < sy; k++) rect(x + i * sx, y + j * sy + k, sx, 1, o.reihe(y + j * sy + k));
        else rect(x + i * sx, y + j * sy, sx, sy, c);
      }
    }
    x += 8 * sx;
  }
  return x;
}
export const hoch = (s, x, y, c, o = {}) => text(s, x, y, c, { sy: 2, ...o });     // 8x16
export const gross = (s, x, y, c, o = {}) => text(s, x, y, c, { sx: 2, sy: 2, ...o }); // 16x16
// Kopfzeile: links, Mitte, rechts
export function kopf(l, m, r, f = 1) {
  rect(0, 0, W, 22, 0); rect(0, 22, W, 2, 11);
  if (l) hoch(l, 6, 4, f); if (m) hoch(m, 160, 4, 7, { m: 'm' }); if (r) hoch(r, 314, 4, f, { m: 'r' });
}
// ---------- Bitmuster ----------
export function muster(z, x, y, farben, s = 2, sy = s) { // Zeilen aus Zeichen, farben: {Zeichen: Farbe}
  for (let j = 0; j < z.length; j++) for (let i = 0; i < z[j].length; i++) {
    const c = farben[z[j][i]]; if (c !== undefined) rect(x + i * s, y + j * sy, s, sy, c);
  }
}
// ---------- Figur aus Gliedern ----------
// Winkel in Grad. Rumpf: 0 = aufrecht, + = nach vorn. Beine/Arme: 0 = haengt, + = nach vorn.
export const STAND = { rumpf: 4, kopf: 0, sv: 4, wv: -2, sh: -4, wh: -8, av: 8, uv: 20, ah: -8, uh: 8 };
const RAD = Math.PI / 180;
export function mische(a, b, t) { const o = {}; for (const k in STAND) o[k] = (a[k] ?? STAND[k]) * (1 - t) + (b[k] ?? STAND[k]) * t; return o; }
// o: f (Blickrichtung 1/-1), rot (Grad um Huefte), eng (Drehung um Laengsachse 0..1), umriss, helm, bein, haut, hemd, schuh, haar, ski, stock
export function figur(x, y, h, p, o = {}) {
  p = { ...STAND, ...p };
  const f = (o.f || 1), eng = o.eng ?? 1, rot = (o.rot || 0) * RAD, cr = Math.cos(rot), sr = Math.sin(rot);
  const wx = (a, b) => { const u = a * eng; return x + f * (u * cr - b * sr); };
  const wy = (a, b) => y + (a * eng * sr + b * cr);
  const pt = (a, l, w) => [a[0] + Math.sin(w * RAD) * l, a[1] + Math.cos(w * RAD) * l];
  const hf = [0, 0], ru = 180 - p.rumpf;
  const schulter = pt(hf, h * .30, ru), hals = pt(hf, h * .345, ru), kopf_ = pt(hals, h * .075, 180 - p.rumpf - p.kopf);
  const kv = pt(hf, h * .25, p.sv), fv = pt(kv, h * .25, p.wv), kh = pt(hf, h * .25, p.sh), fh = pt(kh, h * .25, p.wh);
  const ev = pt(schulter, h * .165, p.av), hv = pt(ev, h * .165, p.uv), eh = pt(schulter, h * .165, p.ah), hh = pt(eh, h * .165, p.uh);
  const zv = pt(fv, h * .085, p.wv + 90 + (p.fuss || 0)), zh = pt(fh, h * .085, p.wh + 90 + (p.fuss || 0));
  const haut = o.haut ?? 10, haut2 = o.haut2 ?? 8, hemd = o.hemd ?? 2, hemd2 = o.hemd2 ?? hemd, bein = o.bein ?? 6, bein2 = o.bein2 ?? bein;
  const d = h / 48, arm = o.arm ?? haut, wade = o.wade ?? haut, wade2 = o.wade2 ?? (o.wade !== undefined ? o.wade : haut2);
  const L = [
    [schulter, eh, 4.2, o.arm2 ?? (o.arm !== undefined ? o.arm : haut2)], [eh, hh, 3.6, o.hand2 ?? o.arm2 ?? (o.arm !== undefined ? o.arm : haut2)],
    [hf, kh, 6.4, bein2], [kh, fh, 4.6, wade2], [fh, zh, 3.4, o.schuh ?? 1],
    [hf, kv, 7, bein], [kv, fv, 5, wade], [fv, zv, 3.6, o.schuh ?? 1],
    [pt(hf, h * .04, ru), schulter, 9, hemd],
    [hals, kopf_, 7.6, haut],
    [schulter, ev, 4.6, arm], [ev, hv, 4, o.hand ?? arm]
  ];
  if (o.umriss !== undefined) for (const [a, b, w] of L) glied(wx(...a), wy(...a), wx(...b), wy(...b), w * d + 2.6, o.umriss);
  if (o.hinten) o.hinten({ wx, wy, fh, zh, hh, d });
  for (const [a, b, w, c] of L) glied(wx(...a), wy(...a), wx(...b), wy(...b), w * d, c);
  // Haare oder Helm: obere hintere Kopfhaelfte
  const k2 = pt(kopf_, h * .035, 180 - p.rumpf - p.kopf + 40), k3 = pt(kopf_, h * .04, 180 - p.rumpf - p.kopf + 100);
  glied(wx(...k2), wy(...k2), wx(...k3), wy(...k3), 5.4 * d, o.helm ?? o.haar ?? 9);
  if (o.helm !== undefined) { const k4 = pt(kopf_, h * .05, 180 - p.rumpf - p.kopf - 10); glied(wx(...k4), wy(...k4), wx(...k2), wy(...k2), 5 * d, o.helm); }
  const erg = {};
  for (const [n, v] of Object.entries({ kopf: kopf_, schulter, kv, fv, kh, fh, zv, zh, hv, hh })) erg[n] = [wx(...v), wy(...v)];
  return erg;
}
// Laufzyklus, phase in Umdrehungen
export function lauf(ph, kraft = 1) {
  const a = ph * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = kraft;
  const bein = (s, c) => { const o = 12 * k + 44 * k * s, kn = 12 + 88 * k * Math.max(0, c); return [o, o - kn]; };
  const [sv, wv] = bein(s, c), [sh, wh] = bein(-s, -c);
  return { rumpf: 6 + 8 * k, kopf: -6, sv, wv, sh, wh, av: -46 * k * s, uv: -46 * k * s + 80, ah: 46 * k * s, uh: 46 * k * s + 80 };
}
