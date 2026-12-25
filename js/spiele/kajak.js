import * as g from '../gfx.js';
import { FX, dauer, summ } from '../ton.js';
import { rng, klemm } from '../zufall.js';
import { Grund, komma, zeit, hinweis, tanne, laubbaum } from './teile.js';
const { W, H } = g, LANG = 4000, BOOT = 176, TW = 24;

class Kajak extends Grund {
  constructor(k) {
    super(k); const r = rng(k.seed ^ 5151); this.p = [r() * 6, r() * 6, r() * 6, r() * 6]; this.x = this.mitte(0); this.y = 0; this.h = 0; this.hv = 0; this.ux = 0; this.uy = 0; this.zeit = 0; this.strafe = 0; this.schlag = 0; this.schlagT = 9; this.meld = null; this.meldT = 9;
    this.tore = []; let s = r() < .5 ? -1 : 1; for (let y = 260, i = 0; y < LANG - 120; y += r.zw(235, 285), i++) { const w = this.weit(y) - 38; this.tore.push({ y, x: this.mitte(y) + s * r.zw(.15, .78) * w, nr: i + 1, ok: 0 }); s = r() < .78 ? -s : s; }
    this.steine = []; for (let y = 200; y < LANG - 100; y += r.zw(70, 130)) { const x = this.mitte(y) + r.zw(-.85, .85) * this.weit(y); if (this.tore.every(t => Math.abs(t.y - y) > 48 || Math.abs(t.x - x) > 46)) this.steine.push({ x, y, r: r.zw(6, 11) }); }
    this.baeume = []; for (let y = -60; y < LANG + 260; y += 15) for (const d of [-1, 1]) { const x = this.mitte(y) + d * (this.weit(y) + r.zw(24, 70)); if (r() < .72) this.baeume.push({ x, y: y + r() * 12, h: r.zw(26, 44), a: r() < .55 }); }
    this.baeume.sort((a, b) => b.y - a.y); k.tasten('LINKS', 'RECHTS');
  }
  mitte(y) { const [a, b] = this.p; return 160 + 44 * Math.sin(y * .0044 + a) + 20 * Math.sin(y * .0117 + b); }
  weit(y) { return 74 + 14 * Math.sin(y * .0071 + this.p[2]) + (y > LANG - 40 ? 20 : 0); }
  zunge(y) { return this.mitte(y) + this.weit(y) * .5 * Math.sin(y * .0083 + this.p[3]); }
  strom(x, y) { const d = (x - this.zunge(y)) / 20; return 24 + 32 * Math.exp(-d * d); }
  sag(s, f) { this.meld = s; this.meldF = f; this.meldT = 0; }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; this.schlagT += dt; this.meldT += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('fahrt'); FX.piep(1); this.wd = dauer('wasser'); this.toene.push(this.wd); } return; }
    if (this.phase === 'ziel') { this.uy *= 1 - 1.4 * dt; this.ux *= 1 - 2 * dt; this.h *= 1 - 2 * dt; this.y += (this.uy + 14) * dt; if (this.pt > 2.2 && tipp || this.pt > 6) this.ende(this.wert, this.strafe ? this.strafe + ' STRAFSEK.' : 'OHNE STRAFE'); return; }
    this.zeit += dt; const ri = Math.atan((this.mitte(this.y + 30) - this.mitte(this.y)) / 30);
    const zug = s => { const f = 17 * (1 - klemm(Math.hypot(this.ux, this.uy) / 130, 0, .95)); this.ux += Math.sin(this.h) * f; this.uy += Math.cos(this.h) * f; this.hv += s * 1.05; this.schlag = s; this.schlagT = 0; FX.schlag(); };
    if (e.lp) zug(-1); if (e.rp) zug(1);
    if (e.l !== e.r && this.schlagT > .16) this.hv += (e.r ? 1 : -1) * 3.4 * dt; // Taste halten: Paddel als Ruder
    this.hv += (-(this.h - ri) * 1.5 - 3.4 * this.hv) * dt; this.h = klemm(this.h + this.hv * dt, -1.15, 1.15);
    const c = Math.cos(this.h), s = Math.sin(this.h); let l = this.uy * c + this.ux * s, q = this.ux * c - this.uy * s; l *= 1 - .55 * dt; q *= 1 - 2.8 * dt; this.uy = l * c - q * s; this.ux = l * s + q * c;
    const f = this.strom(this.x, this.y), y0 = this.y; this.x += (this.ux + Math.sin(ri) * f) * dt; this.y += (this.uy + Math.cos(ri) * f) * dt; this.wd?.setze(700 + f * 9, .05 + f * .0011);
    // Ufer und Steine
    const m = this.mitte(this.y), w = this.weit(this.y) - 7; if (Math.abs(this.x - m) > w) { this.x = m + Math.sign(this.x - m) * w; this.ux *= -.3; this.uy *= 1 - 2.4 * dt; if (!this.anU) { FX.stoss(); summ(25); } this.anU = 1; } else this.anU = 0;
    for (const t of this.steine) { const dx = this.x - t.x, dy = this.y - t.y, d = Math.hypot(dx, dy), r = t.r + 7; if (d < r) { const nx = dx / (d || 1), ny = dy / (d || 1); this.x = t.x + nx * r; this.y = t.y + ny * r; const vn = this.ux * nx + this.uy * ny; this.ux -= 1.5 * vn * nx; this.uy -= 1.5 * vn * ny; this.uy *= .6; this.x += (t.x > this.mitte(t.y) ? -1 : 1) * 60 * dt; if (!(t.zu > this.t)) { FX.stoss(); summ(45); this.hv += nx * .8; } t.zu = this.t + .4; } }
    for (const t of this.tore) if (!t.ok && y0 < t.y && this.y >= t.y) { const d = Math.abs(this.x - t.x); if (d > TW + 1) { t.ok = 3; this.strafe += 5; this.sag('TOR VERPASST +5', 10); FX.falsch(); } else if (d > TW - 7) { t.ok = 2; t.wack = this.t; this.strafe += 2; this.sag('STANGE BERÜHRT +2', 7); FX.daneben(); summ(30); } else { t.ok = 1; FX.tor(); } }
    if (this.y >= LANG) { this.wert = Math.round((this.zeit + this.strafe) * 10) / 10; FX.jubel(1); summ([40, 40, 80]); this.zu('ziel'); this.k.tasten('WEITER', 'WEITER'); }
  }
  malen() {
    const cam = this.y, Y = y => BOOT - (y - cam), t = this.t;
    for (let sy = 24; sy < H; sy++) {
      const y = cam + BOOT - sy, m = this.mitte(y), w = this.weit(y), L = m - w, R = m + w, k = Math.floor(y);
      g.hl(0, W, sy, 13); const o = ((k * 37) % 61 + 61) % 61; if (k % 3 === 0) for (let x = o - 61; x < W; x += 61) g.hl(x, x + 4, sy, 5); if (((k % 7) + 7) % 7 === 2) for (let x = o * 3 % 47 - 47; x < W; x += 47) g.hl(x, x + 2, sy, k & 8 ? 7 : 1);
      const z = ((k * 13 % 5) + 5) % 5; g.hl((L - 8 - z) & ~1, (R + 8 + z) & ~1, sy, 8); g.hl((L - 3 - (z & 2)) & ~1, (R + 3 + (z & 2)) & ~1, sy, 7); g.hl(L & ~1, R & ~1, sy, 3); g.hl((L + 6 + z) & ~1, (R - 6 - z) & ~1, sy, 14);
      const zu = this.zunge(y); // schnelle Rinne
      if (k & 1) g.hl((zu - 13) & ~1, (zu + 13) & ~1, sy, 6); const q = ((k + t * 74) % 26 + 26) % 26; if (q < 7) { for (const d of [-9, 1, 9]) g.hl((zu + d) & ~1, ((zu + d) & ~1) + 2, sy, 1); } if (((k + Math.floor(t * 34)) % 19 + 19) % 19 === 0) { const x = m + Math.sin(k * 1.7) * w * .7; g.hl(x & ~1, (x & ~1) + 10, sy, 3); }
    }
    const zy = Y(LANG); if (zy > 20 && zy < H + 20) { const m = this.mitte(LANG), w = this.weit(LANG); for (let i = 0; i < 2 * w; i += 8) for (let j = 0; j < 2; j++) g.rect(m - w + i, zy + j * 4, 8, 4, (i / 8 + j) & 1 ? 0 : 1); g.mrect(m - w - 4, zy - 44, 4, 50, 15); g.mrect(m + w, zy - 44, 4, 50, 15); g.mrect(m - w - 4, zy - 52, 2 * w + 8, 20, 2); g.gross('ZIEL', m, zy - 50, 1, { m: 'm' }); }
    for (const s of this.steine) { const y = Y(s.y); if (y < 10 || y > H + 14) continue; const r = s.r; for (let i = 0; i < 6; i++) g.mrect(s.x - r - 3 + i * (r * 2 + 4) / 5 + Math.sin(t * 5 + i) * 1.5, y - r * .7 - 2 + Math.abs(i - 2.5) * 2, 4, 2, 1); g.ell(s.x, y, r, r * .8, 11); g.ell(s.x - 1, y - 2, r * .75, r * .5, 12); g.ell(s.x - 2, y - 3, r * .35, r * .25, 15); }
    let bootDa = false; const boot = () => { if (!bootDa) { bootDa = true; this.boot(this.x, BOOT); } };
    const dinge = [...this.tore.filter(a => Y(a.y) > 14 && Y(a.y) < H + 40).map(a => ({ y: a.y, f: () => this.tor(a, Y(a.y)) })), ...this.baeume.filter(a => Y(a.y) > 10 && Y(a.y) < H + 50).map(a => ({ y: a.y, f: () => a.a ? tanne(a.x, Y(a.y), a.h, false) : laubbaum(a.x, Y(a.y), a.h) }))].sort((a, b) => b.y - a.y);
    for (const d of dinge) { if (d.y < cam) boot(); d.f(); } boot();
    const nx = this.tore.find(a => !a.ok); if (nx && this.phase === 'fahrt') { const yy = Y(nx.y); if (yy < 40) g.gross('↑', klemm(nx.x, 16, 304), 28, (t * 6 | 0) & 1 ? 7 : 1, { m: 'm', bg: 2 }); }
    g.kopf(zeit(this.phase === 'ziel' ? this.wert : this.zeit, 1), this.strafe ? '+' + this.strafe : '', 'TOR ' + this.tore.filter(a => a.ok).length + '/' + this.tore.length);
    if (this.phase === 'warten') hinweis('TIPPEN: LOSPADDELN', t, 212); if (this.meldT < 1.1 && this.phase === 'fahrt') g.hoch(this.meld, 160, 44, this.meldF, { m: 'm', bg: 0 });
    if (this.phase === 'ziel') { g.gross(zeit(this.wert, 1), 160, 50, 7, { m: 'm', bg: 0, sx: 3, sy: 3 }); g.hoch(this.strafe ? 'DAVON ' + this.strafe + ' STRAFSEKUNDEN' : 'ALLE TORE SAUBER!', 160, 80, 1, { m: 'm', bg: 0 }); }
  }
  tor(a, y) {
    const c = a.ok === 1 ? 5 : a.ok ? 2 : 5, wk = a.wack && this.t - a.wack < 1 ? Math.sin(this.t * 30) * 3 * (1 - this.t + a.wack) : 0; g.rect(a.x - TW - 2, y - 32, TW * 2 + 5, 2, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = a.x + s * TW - 2 + wk * i / 6; g.mrect(x - 1, y - 30 + i * 4, 6, 4, 0); g.mrect(x, y - 30 + i * 4, 4, 4, i & 1 ? 1 : c); }
    g.mrect(a.x - 9, y - 42, 18, 12, a.ok === 1 ? 13 : a.ok ? 2 : 7); g.text(a.nr, a.x + (a.nr > 9 ? 1 : 1), y - 40, a.ok > 1 ? 1 : 0, { m: 'm' });
  }
  boot(x, y) {
    const c = Math.cos(this.h), s = Math.sin(this.h), P = (a, b) => [x + a * c + b * s, y - b * c + a * s], pol = (l, ...f) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(...P(l[i], l[i + 1])); g.poly(o, ...f); }, k = this.k.farben;
    const v = Math.hypot(this.ux, this.uy); for (let i = 0; i < 6; i++) { const [a, b] = P((i & 1 ? 1 : -1) * (4 + i), -18 - i * 4 * Math.min(1, v / 50)); g.mrect(a, b, 4, 2, 1); }
    pol([0, 25, 6, 12, 7, -4, 5, -15, 0, -23, -5, -15, -7, -4, -6, 12], 0); pol([0, 22, 4, 11, 5, -4, 3, -14, 0, -20, -3, -14, -5, -4, -4, 11], k.hemd === 14 || k.hemd === 3 ? 2 : k.hemd); pol([0, 22, 3, 13, -3, 13], k.hemd2); pol([0, -20, 3, -13, -3, -13], k.hemd2);
    const u = klemm(this.schlagT / .3, 0, 1), sd = this.schlag * Math.sin(u * Math.PI), a = P(-22, 6 * -sd + 3), b = P(22, 6 * sd + 3); g.glied(...P(0, -2), ...P(0, 1), 12, 0); g.glied(...P(0, -2), ...P(0, 1), 9, k.farben[2]);
    g.linie(a[0], a[1] - 5, b[0], b[1] - 5, 0, 2); for (const [q, w] of [[a, sd < -.1], [b, sd > .1]]) { g.ell(q[0], q[1] - 4, 6, 4, 0); g.ell(q[0], q[1] - 4, 4, 3, 7); if (w) for (let i = 0; i < 5; i++) g.mrect(q[0] - 8 + i * 4, q[1] + 2 + (i * 7 % 5), 2, 2, 1); }
    const [hx, hy] = P(0, 1); g.ell(hx, hy - 5, 6, 6, 0); g.ell(hx, hy - 5, 4, 5, 1); g.mrect(hx - 4, hy - 5, 8, 2, 2);
  }
}
export default {
  id: 'kajak', fest: 64, name: 'WILDWASSER-KAJAK', kurz: 'KAJAK', gruppe: 1, rand: 13, besser: -1, wert: v => zeit(v, 1), medaillen: [54, 64, 80],
  tasten: ['LINKS', 'RECHTS'],
  hilfe: ['Jeder Tipp ist ein Paddelschlag und lenkt zu dieser Seite. Abwechselnd tippen fährt geradeaus.', 'Durch alle Tore: verpasst +5, Stange berührt +2 Sekunden.', 'Die weiße Strömung macht schneller.'],
  neu: k => new Kajak(k)
};
