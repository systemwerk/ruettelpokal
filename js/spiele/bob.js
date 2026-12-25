import * as g from '../gfx.js';
import { FX, dauer, summ } from '../ton.js';
import { klemm, mix, weich } from '../zufall.js';
import { Grund, komma, zeit, hinweis, berge, tanne, flocken } from './teile.js';
const { W, H } = g, RAD = Math.PI / 180, R = 3.1, SEG = 3;

// Bahn: [Laenge m, Kruemmung 1/m, Name]; + = Rechtskurve
const PLAN = [[70, 0], [55, .012], [45, 0], [70, -.02], [35, 0], [45, .024], [18, 0], [45, -.024], [18, 0], [45, .024], [50, 0], [120, -.03], [60, 0], [60, .018], [40, 0], [110, .031], [45, 0], [40, -.026], [20, 0], [45, .028], [70, 0], [130, -.034], [90, 0], [120, 0]];
const LAENGE = PLAN.reduce((a, p) => a + p[0], 0), ZIEL = LAENGE - 110, N = Math.ceil(LAENGE / SEG) + 80;
const KR = new Float32Array(N);
{ let s = 0; for (const [l, k] of PLAN) { for (let x = 0; x < l; x += SEG) { const u = x / l, r = weich(u / .28) * weich((1 - u) / .28); KR[Math.min(N - 1, (s + x) / SEG | 0)] = k * r; } s += l; } }
const kr = s => { const i = klemm(s / SEG, 0, N - 2), j = i | 0; return mix(KR[j], KR[j + 1], i - j); };

class Bob extends Grund {
  constructor(k) { super(k); this.s = 0; this.v = 0; this.w = 0; this.wv = 0; this.zeit = 0; this.letzte = 0; this.stuerze = 0; this.zp = 0; k.tasten('ANSCHIEBEN', 'ANSCHIEBEN'); }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('schieben'); FX.piep(1); this.eis = dauer('eis'); this.toene.push(this.eis); this.k.tasten('LINKS', 'RECHTS'); } return; }
    if (this.phase === 'ziel') { this.v = Math.max(0, this.v - 11 * dt); this.s = Math.min(LAENGE - 2, this.s + this.v * dt); this.w *= 1 - 3 * dt; this.eis?.setze(900 + this.v * 60, this.v * .003); if (this.pt > 2.2 && tipp || this.pt > 6) this.ende(this.wert, komma(this.vmax * 3.6, 0) + ' KM/H SPITZE'); return; }
    this.zeit += dt; const v = this.v;
    if (this.phase === 'schieben') {
      const n = e.lp ? 1 : e.rp ? 2 : 0; if (n) { if (n !== this.letzte) { this.v += .1 * (11.5 - this.v); FX.tritt(n === 1); } this.letzte = n; }
      this.v -= .1 * v * dt; this.v = Math.max(this.v, Math.min(2, this.zeit)); if (this.pt > 4.2) { this.zu('fahrt'); FX.gleit(); this.k.tasten('← LENKEN', 'LENKEN →'); }
    } else if (this.phase === 'fahrt') {
      const u = (e.r ? 1 : 0) - (e.l ? 1 : 0), k = kr(this.s); this.lenk = (this.lenk || 0) + (u - (this.lenk || 0)) * 9 * dt;
      // Winkel am Kanal: Fliehkraft drueckt nach aussen, Schwerkraft zurueck
      this.wv += (-(9.81 / R) * Math.sin(this.w) * 1.15 - v * v * k * Math.cos(this.w) / R * .92 - 1.15 * this.wv + this.lenk * 6.9) * dt; this.w += this.wv * dt;
      this.v += (9.81 * .128 - .00085 * v * v - Math.abs(this.lenk) * .5 - Math.min(4, Math.abs(this.wv)) * .42 - Math.max(0, Math.abs(this.w) - .9) * 1.6) * dt;
      if (Math.abs(this.w) > 1.62) { this.stuerze++; this.v *= .62; this.kipp = Math.sign(this.w); this.zu('sturz'); FX.sturz(); summ([80, 40, 120]); }
    } else if (this.phase === 'sturz') { this.v = Math.max(8, this.v - 5 * dt); this.w += (-this.w * 2.2) * dt; this.wv = 0; if (this.pt > 1.5) { this.zu('fahrt'); this.lenk = 0; } }
    this.s += this.v * dt; this.vmax = Math.max(this.vmax || 0, this.v); this.eis?.setze(700 + this.v * 70, .02 + this.v * .0045 + Math.abs(this.lenk || 0) * .03);
    if (this.s >= ZIEL) { this.wert = Math.round((this.zeit - (this.s - ZIEL) / this.v) * 100) / 100; FX.jubel(1); summ([40, 40, 80]); this.zu('ziel'); this.k.tasten('WEITER', 'WEITER'); }
  }
  malen() {
    const cx0 = 160, hor = 92, kk = kr(this.s + 14); this.zug = (this.zug || 0) + kk * this.v * .9 / 60;
    g.himmel(0, 100, [6, 14, 3, 1]); berge(104, 58, (this.zug * 60 % 2000) + 4000, 21, 14, 1, 6, 60); for (let i = -1; i < 14; i++) { const o = ((this.zug * 90) % 26 + 26) % 26; tanne(i * 26 - o, 112, 30 + ((i * 37 + Math.floor(this.zug * 90 / 26) * 37) % 14 + 14) % 14, true); }
    g.rect(0, 104, W, 136, 1);
    // Ringe von fern nach nah
    const RI = [], frac = this.s % SEG, i0 = this.s / SEG | 0; let x = 0, dx = 0;
    const n = 34, WIN = [-1.62, -1.15, -.75, -.35, 0, .35, .75, 1.15, 1.62];
    for (let i = -1; i <= n; i++) {
      const z = Math.max(.9, i * SEG - frac + 3.4), kz = kr(this.s + i * SEG); dx += kz * SEG * SEG; x += dx; const f = 118 / z, X = cx0 + x * f * 3.2 / 3, Y = hor + 1.9 * f + i * i * .012;
      const p = WIN.map(w => { const hoch = 1 + klemm(-kz * 26 * Math.sign(w), -.25, .95) * (Math.abs(w) > 1 ? 1 : 0) * .5; return [X + R * Math.sin(w) * f * 1.12, Y + (1.3 - R * (1 - Math.cos(w)) * hoch * .82) * f]; });
      RI.push({ p, i: i + i0, f, X, Y, z });
    }
    for (let i = n; i >= 0; i--) {
      const a = RI[i + 1], b = RI[i], hell = (b.i >> 1) & 1;
      for (let j = 0; j < 8; j++) {
        const q = [a.p[j][0], a.p[j][1], a.p[j + 1][0], a.p[j + 1][1], b.p[j + 1][0], b.p[j + 1][1], b.p[j][0], b.p[j][1]], rand = j === 0 || j === 7;
        const [c, c2, t] = rand ? (hell ? [14, 6, .3] : [14, 6, .55]) : j === 1 || j === 6 ? [3, 14, hell ? .25 : .6] : j === 2 || j === 5 ? [3, 1, hell ? .75 : .4] : [1, 3, hell ? .06 : .32];
        g.poly(q, c, c2, t);
      }
      if (b.z < 90) for (const j of [0, 8]) { const A = a.p[j], B = b.p[j], d = Math.max(1, b.f * .16); g.poly([A[0], A[1] - d * .7, A[0], A[1], B[0], B[1], B[0], B[1] - d], hell ? 2 : 1); }
      const m = b.i * SEG; if (m % 60 === 0 && b.z > 6) { const l = b.p[0], r = b.p[8]; g.mrect(l[0] - 2, l[1] - b.f * 1.4, Math.max(2, b.f * .12), b.f * 1.4, 0); g.mrect(r[0], r[1] - b.f * 1.4, Math.max(2, b.f * .12), b.f * 1.4, 0); }
      if (Math.abs(m - ZIEL) < SEG / 2 + .1 && b.z > 4) { const l = b.p[0], r = b.p[8], h = b.f * 2.6; g.mrect(l[0], l[1] - h, Math.max(2, b.f * .2), h, 2); g.mrect(r[0], r[1] - h, Math.max(2, b.f * .2), h, 2); g.mrect(l[0], l[1] - h - b.f * .9, r[0] - l[0], b.f * .9, 2); if (b.f > 9) g.gross('ZIEL', (l[0] + r[0]) / 2, l[1] - h - b.f * .45 - 8, 1, { m: 'm' }); }
    }
    this.schlitten(RI);
    flocken(this.t, 20, 0, 40 + this.v * 7);
    const kommt = this.phase === 'fahrt' && kr(this.s + 34 + this.v * .5); // Kurve voraus
    if (kommt && Math.abs(kommt) > .008) g.gross(kommt > 0 ? '→' : '←', kommt > 0 ? 296 : 24, 34, (this.t * 6 | 0) & 1 ? 7 : 1, { m: 'm', bg: 2 });
    g.kopf(zeit(this.phase === 'ziel' ? this.wert : this.zeit), this.stuerze ? this.stuerze + '× GEKIPPT' : '', komma(this.v * 3.6, 0) + ' KM/H');
    g.rect(60, 232, 200, 6, 0); g.rect(62, 234, 196, 2, 11); g.rect(62 + 194 * klemm(this.s / ZIEL, 0, 1) - 1, 232, 4, 6, 7);
    if (this.phase === 'warten') hinweis('TIPPEN: ANSCHIEBEN', this.t, 40);
    if (this.phase === 'schieben') { g.gross('RÜTTELN!', 160, 34, 7, { m: 'm', bg: 0 }); g.rect(100, 54, 120, 8, 0); g.rect(102, 56, 116 * klemm(this.v / 11, 0, 1), 4, 5); }
    if (this.phase === 'fahrt' && this.pt < 2 && this.s < 90) g.hoch('GEGEN DIE FLIEHKRAFT LENKEN', 160, 36, 7, { m: 'm', bg: 0 });
    if (this.phase === 'fahrt' && Math.abs(this.w) > 1.25 && (this.t * 10 | 0) & 1) g.gross(this.w > 0 ? '← ← ←' : '→ → →', 160, 60, 1, { m: 'm', bg: 2 });
    if (this.phase === 'sturz') g.gross('GEKIPPT!', 160, 40, 1, { m: 'm', bg: 2 });
    if (this.phase === 'ziel') g.gross(zeit(this.wert), 160, 40, 7, { m: 'm', bg: 0, sx: 3, sy: 3 });
  }
  schlitten(RI) {
    const a = RI[2], w = this.w, f = 25, X = a.X, Y = 168, r = R * f * 1.05, k = this.k.farben;
    const bx = X + Math.sin(w) * r * .92, by = Y + 34 - r * (1 - Math.cos(w)) * .8; let d = -w * .95; if (this.phase === 'sturz') d += this.kipp * Math.min(3.1, this.pt * 7) * (this.pt < 1.1 ? 1 : Math.max(0, 1 - (this.pt - 1.1) * 3));
    const c = Math.cos(d), s = Math.sin(d), P = (x, y) => [bx + x * c + y * s, by - x * s + y * c], pol = (l, c1, c2, t) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(...P(l[i], l[i + 1])); g.poly(o, c1, c2, t); };
    const h1 = k.hemd, h2 = k.hemd2 === h1 ? 7 : k.hemd2;
    pol([-27, 2, 27, 2, 25, 8, -25, 8], 14, 6, .5); // Schatten
    pol([-24, -2, -18, -2, -18, 6, -24, 6], 12); pol([18, -2, 24, -2, 24, 6, 18, 6], 12);
    pol([-23, -18, 23, -18, 27, 0, 20, 5, -20, 5, -27, 0], 0); pol([-20, -16, 20, -16, 24, -1, 18, 3, -18, 3, -24, -1], h1); pol([-22, -9, 22, -9, 23, -5, -23, -5], h2); pol([6, -16, 20, -16, 24, -1, 18, 3, 12, 3], -1, 0, .3);
    if (this.phase === 'schieben' || this.phase === 'warten') { // Anschieber hinter dem Bob
      const p = this.s / 2.1 * Math.PI, u = this.phase === 'warten' ? 0 : Math.sin(p); for (const sx of [-1, 1]) { const hx = bx + sx * 20, hy = by - 6, b = sx * u * 6; g.glied(hx - 3, hy, hx - 4, hy + 18 + b, 8, 0); g.glied(hx + 4, hy, hx + 5, hy + 18 - b, 8, 0); g.glied(hx, hy - 20, hx, hy, 17, 0); g.glied(hx - 3, hy, hx - 4, hy + 17 + b, 5, h2); g.glied(hx + 4, hy, hx + 5, hy + 17 - b, 5, h2); g.glied(hx, hy - 20, hx, hy - 1, 13, h1); g.glied(hx - 6, hy - 18, hx - 6, hy - 6, 4, h1); g.ell(hx, hy - 31, 8, 8, 0); g.ell(hx, hy - 31, 6, 6, 7); }
    } else { for (const [x, y, q] of [[0, -27, 9], [0, -21, 10]]) { const [u, v] = P(x, y); g.ell(u, v, q + 1, q + 1, 0); g.ell(u, v, q - 1, q - 1, q === 9 ? 1 : 7); if (q === 10) { const [a1, b1] = P(-7, -21), [a2, b2] = P(7, -21); g.glied(a1, b1, a2, b2, 3, 0); } } }
    if (Math.abs(this.lenk || 0) > .4 && this.phase === 'fahrt') for (let i = 0; i < 7; i++) { const [u, v] = P(-this.lenk * 22 + (i * 13 % 9) - 4, 6 + (i * 7 + this.t * 80) % 14); g.mrect(u, v, 4, 2, i & 1 ? 1 : 3); }
  }
}
export default {
  id: 'bob', name: 'BOBFAHRT', kurz: 'BOB', gruppe: 0, rand: 3, besser: -1, wert: v => zeit(v), medaillen: [57, 63, 75],
  tasten: ['LINKS', 'RECHTS'],
  hilfe: ['Beim Start links und rechts abwechselnd tippen, so schnell es geht.', 'In den Kurven gegen die Fliehkraft lenken, sonst kippt der Bob.', 'So wenig wie möglich lenken: Jede Lenkung kostet Tempo.'],
  neu: k => new Bob(k)
};
