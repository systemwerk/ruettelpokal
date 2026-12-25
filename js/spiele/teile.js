// Bausteine, die mehrere Disziplinen benutzen.
import * as g from '../gfx.js';
import { rng, klemm } from '../zufall.js';
const { W, H } = g;

export const komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
export function zeit(s, n = 2) { if (s < 60) return komma(s, n); const m = s / 60 | 0, r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + komma(r, n); }

export function hinweis(s, t, y = 216, f = 7) { if ((t * 2.4 | 0) % 4 < 3) g.hoch(s, 160, y, f, { m: 'm', bg: 0 }); }

// Bergkette: Zacken aus festem Zufall, v = Verschiebung in Pixeln
export function berge(basis, hoehe, v, seed, farbe, schnee, schatten, schritt = 46) {
  const i0 = Math.floor(v / schritt) - 1, n = Math.ceil(W / schritt) + 3;
  if (basis < H) g.rect(0, basis, W, H - basis, schatten >= 0 ? schatten : farbe);
  const hh = i => { const r = rng(i * 7919 + seed); return (.45 + .55 * r()) * hoehe * (i & 1 ? .55 : 1); };
  for (let i = i0; i < i0 + n; i++) {
    const x0 = i * schritt - v, x1 = x0 + schritt, a = basis - hh(i), b = basis - hh(i + 1);
    g.poly([x0, a, x1, b, x1, basis, x0, basis], farbe);
    if (schatten >= 0 && a < b) g.poly([x0, a, x1, b, x0 + schritt * .5, basis, x0, basis], farbe, schatten, .5);
    if (schnee >= 0) {
      if (a < b) g.poly([x0, a, x0 + schritt * .42, a + (b - a) * .42, x0 + schritt * .22, a + (b - a) * .42 + 3, x0 + schritt * .1, a + (b - a) * .3, x0, a + (b - a) * .55], schnee);
      else g.poly([x1, b, x1 - schritt * .42, b + (a - b) * .42, x1 - schritt * .26, b + (a - b) * .5, x1 - schritt * .12, b + (a - b) * .34, x1, b + (a - b) * .5], schnee);
    }
  }
}
export function tanne(x, y, h, schnee = true, f = 5, d = 9) {
  g.mrect(x - h * .05, y - h * .16, h * .1, h * .16, d);
  for (let i = 0; i < 3; i++) {
    const o = y - h * (1 - i * .24), u = y - h * (.52 - i * .2), b = h * (.17 + i * .085);
    g.poly([x, o, x + b, u, x - b, u], f);
    g.poly([x + b * .2, o + (u - o) * .5, x + b, u, x + b * .1, u], f, 0, .4);
    if (schnee) { g.poly([x, o, x + b * .25, o + (u - o) * .3, x - b * .6, o + (u - o) * .72], 1); }
  }
}
export function laubbaum(x, y, h, f = 5) {
  g.mrect(x - h * .05, y - h * .4, h * .1, h * .4, 9);
  g.ell(x, y - h * .62, h * .3, h * .34, f); g.ell(x + h * .08, y - h * .56, h * .2, h * .22, f, 0, .35); g.ell(x - h * .1, y - h * .74, h * .12, h * .1, 13);
}
// Zuschauer als bunte Koepfe, wippen bei Jubel
export function publikum(x, y, b, reihen, v, t, jubel = 0, seed = 1) {
  const F = [2, 6, 5, 4, 8, 14, 7, 3, 10];
  for (let r = 0; r < reihen; r++) {
    const i0 = Math.floor(v / 8), yy = y + r * 9;
    for (let i = i0 - 1; i <= i0 + b / 8 + 1; i++) {
      const z = rng(i * 131 + r * 977 + seed)(), xx = x + i * 8 - v + (r & 1) * 4;
      if (xx < x - 8 || xx > x + b) continue;
      const hoch_ = jubel > 0 && Math.sin(t * 13 + z * 40) > .1 ? 3 : 0;
      g.mrect(xx, yy + 4 - hoch_, 6, 6 + hoch_, F[z * 97 % 9 | 0]);
      g.mrect(xx + 1, yy - hoch_, 4, 5, z < .8 ? 10 : 8);
      g.mrect(xx + 1, yy - 1 - hoch_, 4, 2, [9, 0, 7, 11][z * 53 % 4 | 0]);
      if (hoch_) { g.mrect(xx - 1, yy - 1, 2, 4, 10); g.mrect(xx + 5, yy - 1, 2, 4, 10); }
    }
  }
}
export const BANDEN = ['KARTOFFELSALAT', 'OMAS PLÄTZCHEN', 'JOYSTICK-KLINIK', 'SOFA EXPRESS', 'KAKAO MIT SAHNE', 'KABELSALAT & CO', 'SCHWIEGERMUTTER'];
export function banden(y, v, h = 14) {
  const br = 136, i0 = Math.floor(v / br);
  for (let i = i0; i < i0 + 4; i++) {
    const x = i * br - v, f = [[6, 1], [7, 2], [2, 1], [1, 6], [5, 7], [0, 3], [4, 7]][((i % 7) + 7) % 7];
    g.rect(x, y, br - 2, h, f[0]); g.rect(x + br - 2, y, 2, h, 0);
    g.text(BANDEN[((i % 7) + 7) % 7], x + br / 2 - 1, y + (h - 8) / 2 + .5, f[1], { m: 'm' });
  }
}
// Schneeflocken / Regen
export function flocken(t, n, vx = 12, vy = 34, f = 1) {
  for (let i = 0; i < n; i++) { const r = rng(i * 71 + 5), a = r(), b = r(), s = .6 + r();
    g.rect(((a * W + Math.sin(t + i) * 5 - t * vx * s) % W + W) % W, 24 + (b * 216 + t * vy * s) % 216, 2, s > 1.1 ? 2 : 1, f); }
}
// Wertungstafeln der Punktrichter
export function tafeln(noten, t, y = 150) {
  const b = 46, x0 = 160 - noten.length * b / 2;
  noten.forEach((n, i) => {
    if (t < i * .22) return;
    const x = x0 + i * b, auf = klemm((t - i * .22) * 6, 0, 1), yy = y + (1 - auf) * 30;
    g.figur(x + 22, y + 46, 40, { rumpf: 0, sv: 8, wv: 0, sh: -8, wh: 0, av: 150, uv: 172, ah: 168, uh: 186 }, { hemd: [6, 2, 5, 4, 11][i % 5], umriss: 0, bein: 0, arm: [6, 2, 5, 4, 11][i % 5], hand: 10, haar: [9, 15, 0, 8, 7][i % 5] });
    g.rect(x + 1, y + 44, 44, 30, 0); g.rect(x + 3, y + 46, 40, 26, 9); g.rect(x + 3, y + 46, 40, 4, 8);
    g.rect(x + 3, yy - 16, 40, 22, 0); g.rect(x + 5, yy - 14, 36, 18, 1);
    g.hoch(n, x + 23, yy - 13, 0, { m: 'm' });
  });
}
export class Grund { // gemeinsames Geruest einer Disziplin
  constructor(k) { this.k = k; this.t = 0; this.pt = 0; this.phase = 'warten'; this.fertig = false; this.ergebnis = null; this.toene = []; }
  zu(p) { this.phase = p; this.pt = 0; }
  ende(wert, text) { if (!this.ergebnis) this.ergebnis = { wert, text }; this.fertig = true; this.still(); }
  still() { this.toene.forEach(d => d.aus()); this.toene = []; }
}
