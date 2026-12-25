import * as g from '../gfx.js';
import { FX, dauer, summ } from '../ton.js';
import { rng, klemm, mix } from '../zufall.js';
import { Grund, komma, zeit, hinweis, berge, tanne, publikum, flocken } from './teile.js';
const { W, H } = g, SL = 200, RB = 2000, KH = 1000, TIEFE = .95, SICHT = 150, VMAX = 12600, HOR = 96, ZN = KH * TIEFE * 1; // Spieler sitzt kurz vor der Kamera

// ---------- Fahrzeuge und Strassenrand, frei skalierbar ----------
function auto(x, y, w, a, neig = 0, nacht = false) {
  const u = w / 20, R = (rx, ry, rw, rh, c) => g.mrect(x + (rx - 10) * u + neig * (12 - ry) * u * .06, y - (12 - ry) * u, rw * u, Math.max(1, rh * u), c), c = a.c, c2 = a.c2;
  if (a.typ === 'lkw') { R(-1, -11, 22, 21, 0); R(0, -10, 20, 18, c); R(1, -9, 18, 15, c2); if (w > 26) { R(9.4, -9, 1, 15, 0); R(3, -4, 14, 4, c); } R(0, 8, 20, 2.4, 0); R(1, 9, 4, 3, 0); R(15, 9, 4, 3, 0); R(1, 7, 3, 1.4, 2); R(16, 7, 3, 1.4, 2); return; }
  if (a.typ === 'wohnwagen') { R(0, -5, 20, 15, 0); R(1, -4, 18, 12, 1); R(1, 3, 18, 2, c); R(4, -2, 12, 4, 6); R(5, -1.4, 5, 2.6, 3); R(2, 10, 4, 2, 0); R(14, 10, 4, 2, 0); R(1.4, 6, 2.6, 1.6, 2); R(16, 6, 2.6, 1.6, 2); R(7, 6, 6, 1.8, 7); return; }
  if (a.typ === 'traktor') { R(5, -7, 10, 9, 0); R(6, -6, 8, 6, 3); R(5, -8, 10, 1.6, c); R(3, 1, 14, 8, c); R(-1, 1, 6, 11, 0); R(15, 1, 6, 11, 0); R(1, 5, 2, 3, 7); R(17, 5, 2, 3, 7); R(7, 4, 6, 2, 0); R(8, -4, 4, 4, 10); return; }
  R(1, 10, 5, 2.4, 0); R(14, 10, 5, 2.4, 0); R(3.4, -.6, 13.2, 6, 0); R(4.4, .2, 11.2, 4.4, nacht ? 0 : 11); if (!nacht) R(5, .6, 4, 1.4, 14); R(0, 4, 20, 6.6, 0); R(.7, 4.6, 18.6, 5.2, c); R(.7, 4.6, 18.6, 1, c2); R(5.5, 7.4, 9, 1.8, 0); if (w > 22) R(7.6, 7.6, 4.8, 1.4, 1);
  const br = a.brems ? 10 : 2; R(1.4, 6.2, 3.2, 1.8, br); R(15.4, 6.2, 3.2, 1.8, br); if (nacht || a.brems) { R(2, 6.6, 1.6, 1, a.brems ? 1 : 10); R(16.4, 6.6, 1.6, 1, a.brems ? 1 : 10); }
  if (a.spieler) { R(2, -.4, 16, .9, 0); R(1.6, -2.2, 16.8, 2, c2); R(1.6, -2.2, 1, 6, 0); R(17.4, -2.2, 1, 6, 0); }
}
const DING = {
  palme(x, y, s) { for (let i = 0; i < 9; i++) g.mrect(x + Math.sin(i * .28) * s * .1 - s * .02, y - s * (i + 1) * .1, s * .055, s * .11, i & 1 ? 8 : 9); const kx = x + s * .06, ky = y - s * .93; for (const [a, b] of [[-.42, .06], [-.34, -.16], [-.12, -.24], [.16, -.22], [.36, -.12], [.42, .1], [-.2, .2], [.22, .22]]) g.poly([kx, ky - s * .03, kx + a * s * .6, ky + b * s * .5 - s * .07, kx + a * s, ky + b * s, kx + a * s * .55, ky + b * s * .5 + s * .02, kx, ky + s * .03], 5, 0, a > 0 ? .3 : .06); g.ell(kx, ky + s * .03, s * .04, s * .04, 8); },
  tanne(x, y, s) { tanne(x, y, s, true); }, tanne2(x, y, s) { tanne(x, y, s, false); },
  schirm(x, y, s) { g.mrect(x - 1, y - s * .5, Math.max(2, s * .03), s * .5, 9); const f = [2, 1, 2, 1, 2]; for (let i = 0; i < 5; i++) g.poly([x, y - s * .62, x - s * .35 + i * s * .14, y - s * .42, x - s * .35 + (i + 1) * s * .14, y - s * .42], f[i]); },
  haus(x, y, s) { g.mrect(x - s * .5, y - s * .6, s, s * .6, 1); g.poly([x - s * .6, y - s * .58, x, y - s, x + s * .6, y - s * .58], 2); for (const q of [-.36, .14]) { g.mrect(x + q * s, y - s * .46, s * .22, s * .2, 6); g.mrect(x + q * s + s * .1, y - s * .46, s * .02, s * .2, 1); } g.mrect(x - s * .08, y - s * .3, s * .16, s * .3, 9); },
  huette(x, y, s) { g.mrect(x - s * .5, y - s * .5, s, s * .5, 9); for (let i = 0; i < 4; i++) g.mrect(x - s * .5, y - s * .12 * i - s * .06, s, Math.max(1, s * .02), 8); g.poly([x - s * .66, y - s * .46, x, y - s * .9, x + s * .66, y - s * .46], 1); g.poly([x - s * .66, y - s * .46, x, y - s * .9, x + s * .1, y - s * .46], 1, 15, .2); g.mrect(x - s * .3, y - s * .34, s * .2, s * .16, 7); g.mrect(x + s * .1, y - s * .3, s * .18, s * .3, 0); },
  laterne(x, y, s, d) { g.mrect(x, y - s, Math.max(2, s * .03), s, 12); g.mrect(x - (d > 0 ? s * .25 : 0), y - s, s * .27, Math.max(2, s * .03), 12); const lx = x - d * s * .22; g.ell(lx, y - s * .96, s * .07, s * .04, 7); if (s > 30) g.poly([lx - s * .05, y - s * .92, lx + s * .05, y - s * .92, lx + s * .3, y, lx - s * .3, y], -1, 7, .12); },
  hochhaus(x, y, s, d, z) { const b = s * .5, f = [6, 4, 11, 6][z % 4]; g.mrect(x - b, y - s * 1.7, b * 2, s * 1.7, 0); g.mrect(x - b + 2, y - s * 1.7 + 2, b * 2 - 4, s * 1.7, f); const n = 5, m = 9; if (s > 14) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i * 7 + j * 5 + z * 3) % 4) g.mrect(x - b + b * 2 * (i + .25) / n, y - s * 1.6 + s * 1.6 * j / m, b * .2, s * .09, (i * 3 + j + z) % 5 ? 7 : 3); },
  neon(x, y, s, d, z) { const T = [['IMBISS', 2, 7], ['KINO', 6, 3], ['HOTEL', 4, 13], ['DISCO', 2, 10], ['24 H', 5, 7]][z % 5]; g.mrect(x - 2, y - s * .5, Math.max(2, s * .05), s * .5, 12); g.mrect(x - s * .55, y - s * .95, s * 1.1, s * .46, 0); g.mrect(x - s * .5, y - s * .91, s, s * .38, T[1]); const k = Math.floor(s * .9 / (T[0].length * 8)); if (k >= 1) g.text(T[0], x, y - s * .72 - 4 * k, T[2], { m: 'm', sx: k, sy: k }); else g.mrect(x - s * .35, y - s * .78, s * .7, s * .12, T[2]); },
  schild(x, y, s, d, z) { g.mrect(x - 2, y - s * .5, Math.max(2, s * .05), s * .5, 15); g.mrect(x - s * .4, y - s * .9, s * .8, s * .44, 0); g.mrect(x - s * .37, y - s * .87, s * .74, s * .38, 7); const k = Math.max(1, Math.floor(s * .3 / 8)); if (s > 22) g.text(z > 0 ? '→' : '←', x, y - s * .68 - 4 * k, 0, { m: 'm', sx: k * 2, sy: k }); },
  mast(x, y, s) { for (let i = 0; i < 6; i++) g.mrect(x - s * .02, y - s * .12 * (i + 1), Math.max(2, s * .05), s * .12, i & 1 ? 2 : 1); }
};

const STRECKEN = {
  kueste: {
    // [Segmente, Kurve, Huegel]
    plan: [[70, 0, 0], [80, 2.4, 0], [60, 0, 18], [90, -3.2, -10], [50, 0, 0], [60, 4, 8], [60, -4, 0], [80, 0, 30], [70, 3, -30], [120, -2, 0], [60, 5, 0], [40, 0, 12], [60, -5, -12], [90, 0, 0], [100, 3.4, 24], [80, -3, -24], [60, 0, 0], [70, -4.6, 10], [70, 4.6, -10], [110, 1.6, 0], [90, 0, 20], [90, -3.6, -20], [60, 3.6, 0], [120, 0, 0], [70, -5, 0], [60, 4.4, 14], [120, 0, -14], [120, 0, 0]],
    himmel: [6, 14, 3, 3, 7], rand: [[2, 1], [2, 1]], bahn: [12, 12], links: [14, 14], rechts: [7, 7], strand: 7, spur: 1, saum: true, mehr: .5, verkehr: 64, typen: ['auto', 'auto', 'wohnwagen', 'auto', 'lkw'],
    dinge(r, i) { const o = []; if (i % 6 === 0) o.push(['palme', 1.35 + r() * .3, 1500]); if (i % 9 === 4) o.push(['palme', -1.35, 1500]); if (i % 23 === 7) o.push(['schirm', 1.9 + r(), 900]); if (i % 61 === 30) o.push(['haus', 2.6 + r(), 1900]); return o; },
    hinten(v, hy, t) { const y = HOR + hy; g.himmel(0, y, this.himmel); g.ell(226 - v * .02 % 40, y - 26, 20, 20, 7); g.ell(226 - v * .02 % 40, y - 26, 16, 16, 1, 7, .5); g.rect(0, y - 4, W, 200, 14); for (let i = 0; i < 7; i++) g.rect(206 - i * 2 + Math.sin(t * 3 + i) * 4, y - 3 + i * 2, 34 + i * 3, 1, 7); const q = (a, f) => ((a - v * f) % 520 + 520) % 520 - 100; const a = q(120, .12); g.ell(a, y - 3, 46, 13, 5); g.ell(a + 30, y - 3, 28, 8, 5, 13, .3); g.rect(a - 60, y - 3, 140, 14, 14); const b = q(330, .2); g.mrect(b - 12, y - 4, 24, 4, 2); g.poly([b, y - 24, b + 12, y - 6, b, y - 6], 1); g.poly([b - 2, y - 20, b - 2, y - 6, b - 11, y - 6], 15); g.rect(b - 60, y, 130, 3, 14); }
  },
  pass: {
    plan: [[60, 0, 0], [70, -4, 34], [50, 5.4, 24], [50, -5.8, 20], [60, 0, 10], [70, 4.6, -30], [50, 0, -26, 1], [80, -3.4, 0, 1], [60, 6, 28], [56, -6, 26], [60, 3, 0], [60, 0, -36, 1], [80, 4, -20, 1], [60, -5.6, 0], [80, 0, 40], [56, 6.2, 30], [56, -6.2, 30], [50, 0, 0], [90, -3.6, -46, 1], [70, 5, -40], [70, -5, -20, 1], [80, 0, 0], [90, 4.4, 20], [70, -4.8, 0, 1], [110, 0, -20], [100, 0, 0]],
    himmel: [6, 14, 3, 1], rand: [[2, 1], [2, 1]], bahn: [11, 11], links: [1, 15], rechts: [1, 15], spur: 7, mehr: .8, verkehr: 62, typen: ['auto', 'traktor', 'auto', 'lkw', 'auto', 'wohnwagen'], schnee: true,
    dinge(r, i) { const o = []; if (i % 3 === 0) o.push(['tanne', 1.35 + r() * 1.6, 1300 + r() * 900]); if (i % 3 === 1) o.push(['tanne', -1.35 - r() * 1.6, 1300 + r() * 900]); if (i % 8 === 0) { o.push(['mast', 1.12, 330]); o.push(['mast', -1.12, 330]); } if (i % 97 === 40) o.push(['huette', r() < .5 ? -2.4 : 2.4, 1900]); return o; },
    hinten(v, hy) { const y = HOR + hy; g.himmel(0, y, this.himmel); berge(y + 2, 72, v * .16 + 3000, 41, 15, 1, 14, 62); berge(y + 4, 40, v * .3 + 6000, 87, 14, 1, 6, 40); g.rect(0, y + 2, W, 200, 1); }
  },
  nacht: {
    plan: [[80, 0, 0], [60, 3.6, 0], [80, 0, 0], [50, -5.4, 0], [60, 0, 16], [60, 4.4, -16], [90, 0, 0], [54, -6, 0], [54, 6, 0], [90, 0, 26], [80, -2.4, -26], [60, 5, 0], [80, 0, 0], [60, -4.6, 14], [60, 4.6, -14], [100, 0, 0], [50, 6.4, 0], [60, 0, 0], [50, -6.4, 0], [90, 2, 22], [80, 0, -22], [60, 5.6, 0], [60, -5.6, 0], [130, 0, 0], [80, 3, 12], [80, -4.4, -12], [120, 0, 0], [110, 0, 0]],
    himmel: [0, 0, 6, 4, 10], rand: [[4, 7], [4, 7]], bahn: [0, 11], links: [0, 6], rechts: [0, 6], spur: 7, nacht: true, mehr: .5, verkehr: 84, typen: ['auto', 'auto', 'auto', 'lkw'],
    dinge(r, i) { const o = []; if (i % 10 === 0) o.push(['laterne', 1.2, 1700]); if (i % 10 === 5) o.push(['laterne', -1.2, 1700]); if (i % 7 === 3) o.push(['hochhaus', 2.9 + r() * 1.4, 2300]); if (i % 7 === 6) o.push(['hochhaus', -2.9 - r() * 1.4, 2300]); if (i % 31 === 12) o.push(['neon', r() < .5 ? 1.75 : -1.75, 1200]); return o; },
    hinten(v, hy, t) { const y = HOR + hy; g.himmel(0, y, this.himmel); for (let i = 0; i < 40; i++) { const r = rng(i * 7 + 1), a = r(), b = r(); g.px(a * W, 24 + b * 40, (t * 2 + i) % 7 < .4 ? 12 : 1); } g.ell(70, 48, 13, 13, 7); g.ell(76, 44, 12, 12, 0);
      const o = v * .2, i0 = Math.floor(o / 22); for (let i = i0; i < i0 + 17; i++) { const r = rng(i * 53 + 3), h = 14 + r() * 44, x = i * 22 - o; g.mrect(x, y - h, 23, h + 8, 0); if (r() < .3) g.mrect(x + 10, y - h - 8, 2, 8, 0); for (let j = 3; j < h - 2; j += 5) for (let k = 3; k < 20; k += 5) if (rng(i * 971 + j * 31 + k)() < .42) g.rect(x + k, y - h + j, 2, 2, 7); } g.rect(0, y, W, 200, 0); }
  }
};
function baue(st, seed) {
  const r = rng(seed), S = []; let y = 0; const ein = t => t * t * (3 - 2 * t);
  // zweite Haelfte: dieselben Bausteine gespiegelt, damit ein Rennen rund eine Minute dauert
  const plan = st.plan.concat(st.plan.slice(2, 2 + Math.round(st.plan.length * st.mehr)).map(([n, k, h, e]) => [n, -k * 1.08, h, e]));
  for (const [n, k, hu, eis] of plan) { const y0 = y, y1 = y + hu * SL * .55; for (let i = 0; i < n; i++) { const u = i / n, f = Math.min(1, u / .3, (1 - u) / .3); S.push({ k: k * ein(f), y: mix(y0, y1, ein(u)), eis: eis && u > .12 && u < .88, d: [] }); } y = y1; }
  const ziel = S.length - 60; for (let i = 0; i < SICHT + 60; i++) S.push({ k: 0, y, d: [] });
  S.forEach((s, i) => { for (const [a, x, h] of st.dinge(r, i)) s.d.push({ a, x, h, z: i }); if (Math.abs(s.k) > 3.4 && i % 9 === 0) s.d.push({ a: 'schild', x: s.k > 0 ? -1.3 : 1.3, h: 700, z: s.k > 0 ? 1 : -1 }); });
  return { S, ziel };
}
const LACK = [[2, 10], [6, 14], [7, 1], [1, 15], [5, 13], [4, 10], [8, 7], [3, 1], [15, 1]];

class Rennen extends Grund {
  constructor(k, art) {
    super(k); this.st = STRECKEN[art]; const b = baue(this.st, 77); this.S = b.S; this.ziel = b.ziel; this.z = 0; this.x = 0; this.v = 0; this.zeit = 0; this.neig = 0; this.sog = 0; this.bg = 0; this.ruck = 0; this.warn = 0; this.ueber = 0; this.meldT = 9;
    const r = rng(4242); this.autos = []; const n = this.st.verkehr; for (let i = 0; i < n; i++) { const typ = r.aus(this.st.typen), l = r.aus(LACK); this.autos.push({ z: (26 + (this.ziel - 90) * Math.pow(i / n, 1.05) * .8) * SL, x: [-.62, 0, .62][(i * 7 + (r() * 2 | 0)) % 3], v: VMAX * (typ === 'traktor' ? .22 : typ === 'lkw' || typ === 'wohnwagen' ? r.zw(.34, .42) : r.zw(.42, .56)), typ, c: l[0], c2: l[1], b: typ === 'auto' ? .28 : .33 }); }
    k.tasten('START', 'START');
  }
  get seg() { return Math.floor((this.z + ZN) / SL); }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; this.meldT += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('ampel'); this.amp = 0; this.m = dauer('motor'); this.toene.push(this.m); this.k.tasten('← LENKEN', 'LENKEN →'); } return; }
    if (this.phase === 'ampel') { const a = Math.min(3, this.pt / .8 | 0); if (a !== this.amp) { this.amp = a; if (a) FX.piep(a === 3); } this.m.setze(50 + 26 * Math.abs(Math.sin(this.pt * 5)), .09); if (this.pt > 2.4) this.zu('fahrt'); return; }
    const s = this.S[Math.min(this.S.length - 1, this.seg)], p = this.v / VMAX;
    if (this.phase === 'fahrt') {
      this.zeit += dt; const brems = e.l && e.r, u = brems ? 0 : (e.r ? 1 : 0) - (e.l ? 1 : 0); this.brems = brems; const griff = s.eis ? .5 : 1;
      this.neig += (u - this.neig) * (s.eis ? 4 : 10) * dt; this.x += this.neig * 2.5 * Math.min(1, p * 1.6) * griff * dt - s.k * p * p * (s.eis ? .4 : .31) * dt;
      // Windschatten
      let sog = false; for (const a of this.autos) { const d = a.z - this.z - ZN; if (d > 300 && d < SL * 15 && Math.abs(a.x - this.x) < .22) sog = true; } if (sog && p > .5) { if (this.sog < .3 && this.sog + dt * .9 >= .3) FX.sog(); this.sog = Math.min(1, this.sog + dt * .9); } else this.sog = Math.max(0, this.sog - dt * .45);
      const max = VMAX * (1 + .13 * this.sog), ab = Math.abs(this.x) > 1.02; this.v += (brems ? -9500 : ab ? (this.v > VMAX * .34 ? -9000 : 2000) : this.v < max ? 4300 * (1 - .72 * p) : -2200) * dt; if (ab && p > .2 && (this.t * 30 | 0) % 3 === 0 && !(this.rumT > this.t)) { this.rumT = this.t + .09; FX.tritt(1); }
      this.x = klemm(this.x, -2.3, 2.3); this.ab = ab;
      for (const a of this.autos) { const d = a.z - this.z - ZN; if (Math.abs(d) < 330 && Math.abs(a.x - this.x) < a.b && this.v > a.v && d > -60) { this.v = a.v * .55; this.z = a.z - ZN - 340; this.ruck = 1; this.sog = 0; FX.stoss(); FX.sturz(); summ([60, 30, 60]); this.sag('RUMMS!', 10); this.x += Math.sign(this.x - a.x || 1) * .12; } if (!a.weg && d < -120) { a.weg = 1; this.ueber++; if (!(this.ut > this.t)) { this.ut = this.t + .15; FX.ueberholt(); } } }
      if (Math.abs(this.x) > 1.05) for (let i = 0; i < 2; i++) for (const d of this.S[Math.min(this.S.length - 1, this.seg + i)].d) if (d.a !== 'mast' && d.a !== 'schild' && Math.abs(d.x - this.x) < (d.h > 1600 ? .5 : .28) && this.v > VMAX * .18) { this.v = VMAX * .08; this.ruck = 1; FX.stoss(); FX.sturz(); summ([80, 30, 80]); this.sag('AUTSCH!', 10); this.x += -Math.sign(d.x) * .35; }
      if (this.seg >= this.ziel) { this.wert = Math.round(this.zeit * 100) / 100; this.platz = 1 + this.autos.filter(a => a.z > this.z + ZN).length; FX.jubel(1); summ([40, 40, 80]); this.zu('ziel'); this.k.tasten('WEITER', 'WEITER'); }
    } else if (this.phase === 'ziel') { this.v = Math.max(0, this.v - 5200 * dt); this.x *= 1 - dt; this.neig *= 1 - 5 * dt; if (this.pt > 2.4 && tipp || this.pt > 7) { this.ende(this.wert, this.ueber + ' ÜBERHOLT'); return; } }
    this.v = Math.max(0, this.v); this.z = Math.min((this.ziel + 60) * SL, this.z + this.v * dt); this.ruck = Math.max(0, this.ruck - 2 * dt); this.bg += s.k * p * 52 * dt;
    for (const a of this.autos) if (!a.weg || this.phase === 'fahrt') a.z += a.v * dt;
    const gang = p < .3 ? 0 : p < .62 ? 1 : 2, gr = [[0, .3], [.3, .62], [.62, 1.13]][gang], q = (p - gr[0]) / (gr[1] - gr[0]); this.m?.setze(48 + gang * 10 + q * 62, this.phase === 'ziel' ? .05 : .1); this.gang = gang + 1;
  }
  sag(s, f) { this.meld = s; this.meldF = f; this.meldT = 0; }
  malen() {
    const st = this.st, S = this.S, i0 = Math.floor(this.z / SL), fr = (this.z % SL) / SL, sp = S[Math.min(S.length - 1, this.seg)], sp2 = S[Math.min(S.length - 1, this.seg + 1)], fs = ((this.z + ZN) % SL) / SL, hoehe = KH + mix(sp.y, sp2.y, fs), nick = klemm((sp2.y - sp.y) / SL * 60, -26, 26), wackel = this.ruck > 0 ? Math.sin(this.t * 60) * this.ruck * 3 : 0, hor = HOR + wackel;
    st.hinten(this.bg + 400, nick * .4 + wackel, this.t); let x = 0, dx = -(S[i0].k * fr), max = H; const P = [];
    const proj = (i, xx) => { const z = i * SL - this.z, f = TIEFE / Math.max(1, z); return [160 + f * (-this.x * RB + xx * 1) * 160, hor + f * (hoehe - S[Math.min(S.length - 1, i)].y) * 120 - (0), f * RB * 160, f]; };
    let vor = null; for (let n = 0; n < SICHT; n++) {
      const i = i0 + n, s = S[i], a = vor || proj(i, x); const b = proj(i + 1, x + dx); x += dx; dx += s.k; vor = b; const e = { s, i, a, b, clip: max }; P.push(e); if (n < 1 || b[1] >= max || b[1] >= a[1]) { e.zu = b[1] >= max; continue; }
      this.strasse(s, i, a, b, max, n); max = Math.min(max, Math.ceil(b[1]));
    }
    // Von hinten nach vorn: Rand, Ziel, Autos
    const auf = new Map(); for (const a of this.autos) { const i = Math.floor(a.z / SL); if (i > i0 && i < i0 + SICHT) (auf.get(i) || auf.set(i, []).get(i)).push(a); }
    const pseg = this.seg; for (let n = SICHT - 1; n > 1; n--) {
      const e = P[n], a = e.a, f = a[3]; if (n < 110) for (const d of e.s.d) { const s = d.h * f * 160 * .8; if (s < 3 || s > 520) continue; const xx = a[0] + d.x * a[2]; if (xx < -s || xx > W + s) continue; this.klipp(e.clip, a[1], () => DING[d.a](xx, a[1], s, d.x < 0 ? -1 : 1, d.z)); }
      if (e.i === this.ziel || e.i === 15) { const w = a[2], h = w * .85, l = a[0] - w * 1.1, r = a[0] + w * 1.1; this.klipp(e.clip, a[1], () => { g.mrect(l, a[1] - h, Math.max(2, w * .07), h, 15); g.mrect(r, a[1] - h, Math.max(2, w * .07), h, 15); g.mrect(l, a[1] - h, r - l + w * .07, h * .3, e.i === 15 ? 5 : 2); const k = Math.max(0, Math.floor(w * 1.2 / 40)); if (k) g.text(e.i === 15 ? 'START' : 'ZIEL', a[0], a[1] - h + h * .15 - 4 * Math.min(k, 5), 1, { m: 'm', sx: Math.min(k, 6), sy: Math.min(k, 5) }); }); }
      for (const c of auf.get(e.i) || []) { const u = (c.z % SL) / SL, xx = mix(a[0], e.b[0], u) + c.x * mix(a[2], e.b[2], u), yy = mix(a[1], e.b[1], u), w = mix(a[2], e.b[2], u) * (c.typ === 'lkw' ? .4 : c.typ === 'wohnwagen' ? .36 : .31); if (w > 1.5) this.klipp(e.clip, yy, () => auto(xx, yy, w, c, 0, st.nacht)); }
    }
    // eigener Wagen
    const f = this.k.farben, py = 226 + (this.v > 500 ? ((this.t * 24 | 0) & 1) * (this.ab ? 3 : 1) : 0) + wackel, px = 160 + this.neig * 5; g.raster(px - 42, py - 4, 84, 6, -1, 0, .5);
    if (this.neig && this.v > 0) { } auto(px, py, 78, { typ: 'auto', c: f.hemd === 0 || f.hemd === 11 ? 2 : f.hemd, c2: f.hemd2 === 0 ? 7 : f.hemd2, spieler: true, brems: this.brems }, this.neig * 1.6, st.nacht);
    if (this.ab && this.v > 1500) for (let i = 0; i < 8; i++) g.mrect(px - 38 + (i * 29 + this.t * 300) % 76, py - (i * 11 + this.t * 90) % 14, 4, 3, st.schnee ? 1 : 8); if (this.sog > .25 && this.phase === 'fahrt') for (let i = 0; i < 6; i++) { const q = (this.t * 3 + i * .17) % 1; g.linie(160 + (i & 1 ? 1 : -1) * (40 + q * 70 + i * 6), 200 - i * 14 + q * 24, 160 + (i & 1 ? 1 : -1) * (52 + q * 90 + i * 6), 202 - i * 14 + q * 32, 1); }
    if (st.schnee) flocken(this.t, 30, -this.neig * 30, 40 + this.v * .012);
    g.kopf(zeit(this.phase === 'ziel' ? this.wert : this.zeit), 'PLATZ ' + (1 + this.autos.filter(a => !a.weg && a.z > this.z + ZN).length), komma(this.v / VMAX * 218, 0) + ' KM/H');
    g.rect(60, 232, 200, 6, 0); g.rect(62, 234, 196, 2, 11); g.rect(62 + 194 * klemm(this.seg / this.ziel, 0, 1) - 1, 232, 4, 6, 7);
    if (this.phase === 'warten') hinweis('TIPPEN: MOTOR AN', this.t, 150); if (this.phase === 'ampel' || this.phase === 'fahrt' && this.pt < .8) { const n = this.phase === 'fahrt' ? 3 : this.amp; g.rect(112, 40, 96, 34, 0); g.rahmen(112, 40, 96, 34, 12); for (let i = 0; i < 3; i++) g.ell(132 + i * 28, 57, 11, 11, n === 3 ? 13 : i < n ? 2 : 11); }
    if (this.phase === 'fahrt') { if (this.sog > .3 && this.meldT > 1) g.hoch('WINDSCHATTEN', 160, 32, 7, { m: 'm', bg: 0 }); if (sp.eis && this.meldT > 1) g.hoch('GLATTEIS!', 160, 50, 1, { m: 'm', bg: 6 }); if (this.meldT < 1) g.gross(this.meld, 160, 50, this.meldF, { m: 'm', bg: 0 }); }
    if (this.phase === 'ziel') { g.gross(zeit(this.wert), 160, 40, 7, { m: 'm', bg: 0, sx: 3, sy: 3 }); g.hoch('PLATZ ' + this.platz + ', ' + this.ueber + ' ÜBERHOLT', 160, 72, 1, { m: 'm', bg: 0 }); }
  }
  // Teile hinter einer Kuppe abschneiden: Bildzeilen ab clip sichern und zuruecklegen
  klipp(clip, unten, f) { if (clip >= H || unten <= clip) return f(); const o = clip * W, alt = g.buf.slice(o); f(); g.buf.set(alt, o); }
  strasse(s, i, a, b, max, n) {
    const st = this.st, y1 = Math.min(max, Math.round(a[1])), y0 = Math.max(24, Math.round(b[1])), hell = (i / 3 | 0) & 1, d = a[1] - b[1] || 1, spur = (i / 4 | 0) & 1;
    for (let y = y0; y < y1; y++) {
      const u = (a[1] - y) / d, x = mix(a[0], b[0], u), w = mix(a[2], b[2], u), z = y & 1;
      g.hl(0, x, y, st.links[hell]); g.hl(x, W, y, st.rechts[hell]); if (st.saum) { g.hl(x - w * 1.9, x, y, 7); g.hl(x - w * 2.05, x - w * 1.9, y, 1); if (hell && z) g.hl(x + w, W, y, 7); if (!hell && (y % 3 === 0)) for (let q = x + w * 1.2; q < W; q += 22) g.hl(q, q + 4, y, 8); }
      if (st.nacht && w > 30 && z) { g.hl(x - w * 1.5, x + w * 1.5, y, 6); }
      const c = s.eis ? (hell ? 3 : 14) : st.nacht ? (w > 44 ? 11 : hell ? 11 : 0) : st.bahn[hell]; g.hl((x - w * 1.12) & ~1, (x + w * 1.12) & ~1, y, st.rand[0][hell]); g.hl((x - w) & ~1, (x + w) & ~1, y, c); if (!s.eis && !hell && !st.nacht && y % 4 === 1) for (let q = x - w * .9; q < x + w * .8; q += Math.max(10, w * .23)) g.hl(q, q + 2, y, st.bahn[0] === 12 ? 11 : 12); if (s.eis && z && w > 20) g.hl(x - w * .5, x - w * .1, y, 1);
      if (spur) { const m = Math.max(1, w * .022); g.hl(x - w * .32 - m, x - w * .32 + m, y, st.spur); g.hl(x + w * .32 - m, x + w * .32 + m, y, st.spur); }
      if (i === this.ziel || i === 15) for (let q = 0; q < 12; q++) g.hl(x - w + q * w / 6, x - w + (q + 1) * w / 6, y, q & 1 ? 0 : 1);
    }
  }
}
const hilfe = ['Das Auto gibt von selbst Gas. Du lenkst mit links und rechts.', 'Beide Tasten zugleich bremsen.', 'Dicht hinter anderen fahren: Windschatten macht schneller.'];
const mach = (id, art, name, kurz, rand, medaillen, extra) => ({ id, name, kurz, gruppe: 2, rand, besser: -1, wert: v => zeit(v), medaillen, tasten: ['LINKS', 'RECHTS'], hilfe: extra ? [hilfe[0], hilfe[1], extra] : hilfe, neu: k => new Rennen(k, art) });
export const kueste = mach('kueste', 'kueste', 'KÜSTENRENNEN', 'KÜSTE', 7, [64, 75, 92]);
export const pass = mach('pass', 'pass', 'PASSSTRASSE', 'PASS', 15, [66, 78, 95], 'Auf den hellblauen Eisflächen rutscht der Wagen: früher lenken.');
export const nacht = mach('nacht', 'nacht', 'NACHTRENNEN', 'NACHT', 0, [64, 76, 92]);
