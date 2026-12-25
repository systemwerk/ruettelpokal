import * as g from '../gfx.js';
import { FX, summ } from '../ton.js';
import { rng, klemm, mix } from '../zufall.js';
import { Grund, komma, zeit, hinweis, berge, tanne, publikum, flocken } from './teile.js';
const { W, H } = g, S = 9, H0 = 48, TEIL = 125, ZUG = .46, STRAFE = 5;

class Biathlon extends Grund {
  constructor(k) {
    super(k); const r = rng(k.seed ^ 77); this.r = r; this.x = 0; this.v = 0; this.zeit = 0; this.puls = 96; this.letzte = 0; this.seit = 9; this.ph = 0; this.zugT = 9;
    this.a = [r() * 6, r() * 6]; this.schiessen = 0; this.fehler = 0; this.scheiben = []; this.guete = 0; k.tasten('LINKS', 'RECHTS');
  }
  hoehe(x) { const [a, b] = this.a; return 2.1 * Math.sin(x * .058 + a) + 1.3 * Math.sin(x * .113 + b); }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('ski'); FX.piep(1); } return; }
    if (this.phase === 'ziel') { this.v = Math.max(0, this.v - 2.5 * dt); this.x += this.v * dt; if (this.pt > 2.2 && tipp || this.pt > 6) this.ende(this.wert, this.fehler + (this.fehler === 1 ? ' FEHLER' : ' FEHLER')); return; }
    this.zeit += dt; this.seit += dt; this.zugT += dt;
    if (this.phase === 'ski') {
      const st = (this.hoehe(this.x + .5) - this.hoehe(this.x - .5));
      if (tipp) {
        const n = e.lp ? 1 : 2, q = klemm(this.seit / ZUG, 0, 1), f = (n === this.letzte ? .35 : 1) * q * q * q;
        this.v += 2.55 * f * (this.puls > 178 ? .6 : 1); this.guete = n === this.letzte ? 0 : q; this.puls += 2.1 + (q < .8 ? 1.4 : 0); this.letzte = n; this.seit = 0; if (f > .3) { this.zugT = 0; this.seite = n; } FX.gleit();
      }
      this.v += (-9.81 * st * .55 - .2 - .042 * this.v * this.v) * dt; this.v = Math.max(.4, this.v); this.puls += (98 - this.puls) * .05 * dt; this.puls = klemm(this.puls, 90, 190);
      this.x += this.v * dt;
      if (this.x >= TEIL * (this.schiessen + 1)) {
        if (this.schiessen < 2) { this.zu('stand'); this.scheiben = [0, 0, 0, 0, 0]; this.nr = 0; this.warte = .9; this.atem = 0; this.luft = 1; this.k.tasten('LUFT ANHALTEN', 'SCHUSS'); this.v = 0; }
        else { this.wert = Math.round((this.zeit + this.fehler * STRAFE) * 10) / 10; FX.jubel(1); summ([40, 40, 80]); this.zu('ziel'); this.k.tasten('WEITER', 'WEITER'); }
      }
    } else if (this.phase === 'stand') {
      this.puls += (100 - this.puls) * .07 * dt; this.warte -= dt; this.ruck = Math.max(0, (this.ruck || 0) - dt * 3);
      const halten = e.l && this.luft > 0; this.atem += ((halten ? 1 : 0) - this.atem) * 7 * dt;
      this.luft = klemm(this.luft + (e.l ? -.55 : .5) * dt, 0, 1); if (e.l && this.luft <= 0) this.puls = Math.min(185, this.puls + 9 * dt);
      const steh = this.schiessen === 1 ? 1.25 : 1, A = (8 + (this.puls - 95) * .36) * steh * (1 - .68 * this.atem), T = this.t;
      this.zxAlt = this.zielX(); this.dx = A * (.8 * Math.sin(T * 2.3) + .35 * Math.sin(T * 5.3 + 1)); this.dy = A * (.8 * Math.sin(T * 1.7 + 2) + .3 * Math.sin(T * 6.1)) - this.ruck * 16;
      this.gx = this.gx === undefined || this.pt < .1 ? this.zielX() : this.gx + (this.zielX() - this.gx) * 6 * dt;
      if (this.nr < 5 && this.warte <= 0 && e.rp) {
        const d = Math.hypot(this.gx + this.dx - this.zielX(), this.dy), ok = d < (this.schiessen === 1 ? 14 : 11);
        this.scheiben[this.nr] = ok ? 1 : 2; if (!ok) this.fehler++; this.loch = [this.gx + this.dx, 104 + this.dy]; FX.schuss(); summ(ok ? 30 : [30, 50, 30]); setTimeout(ok ? FX.treffer : FX.daneben, 130);
        this.ruck = 1; this.nr++; this.warte = .75; if (this.nr === 5) this.warte = 1.1;
      }
      if (this.nr === 5 && this.warte <= 0) { this.schiessen++; this.letzte = 0; this.seit = 9; this.v = 1; this.gx = undefined; this.zu('ski'); this.k.tasten('LINKS', 'RECHTS'); }
    }
  }
  zielX() { return 48 + Math.min(4, this.nr) * 56; }
  malen() {
    if (this.phase === 'stand') this.malStand(); else this.malSki();
    g.kopf(zeit(this.phase === 'ziel' ? this.wert : this.zeit, 1), this.phase === 'warten' ? '' : this.fehler ? 'FEHLER ' + this.fehler : '', '♥' + (this.puls | 0));
    if ((this.t * this.puls / 60 % 1) < .25) g.hoch('♥', 314 - 8 * (1 + String(this.puls | 0).length), 3, 2);
    if (this.phase === 'warten') hinweis('TIPPEN: LOSLAUFEN', this.t);
  }
  malSki() {
    const v = this.x * S - 104, Y = x => 178 - this.hoehe(x) * S, cam = (this.hoehe(this.x) * S) * .55;
    g.himmel(0, 120, [4, 10, 7, 1]); g.ell(236, 78, 17, 17, 7);
    berge(134 + cam * .2, 70, v * .15 + 200, 5, 4, 1, 6, 64); berge(150 + cam * .4, 34, v * .3 + 900, 9, 14, 1, 6, 38);
    for (let l = 0; l < 2; l++) { const f = l ? .8 : .5, ab = l ? 46 : 26, i0 = Math.floor((v * f - 30) / ab);
      if (!l) g.rect(0, 142 + cam * .6, W, 100, 15); for (let i = i0; i < i0 + (W + 90) / ab; i++) { const z = rng(i * 17 + l * 999), a = z(), b = z(); if (l && b < .35) continue; tanne(i * ab - v * f + a * 14, (l ? 172 : 152) + cam * (l ? .85 : .65) + b * 6, l ? 62 + b * 24 : 38 + b * 16, true, l ? 5 : 11, l ? 9 : 0); } }
    for (let sx = 0; sx < W; sx += 2) { const y = Math.round(Y((sx + v) / S) + cam); g.rect(sx, y - 8, 2, H, 1); g.rect(sx, y - 8, 2, 1, 14); g.rect(sx, y + 1, 2, 2, 14); g.rect(sx, y + 7, 2, 2, 3); g.raster(sx, y + 22, 2, 5, 1, 15, .4); g.raster(sx, y + 40, 2, 9, 1, 3, .35); }
    // Marken: Schiessstand, Ziel
    for (let i = 1; i <= 3; i++) { const x = TEIL * i * S - v; if (x > -60 && x < W + 200) { const y = Y(TEIL * i) + cam; g.mrect(x, y - 78, 4, 80, 0); g.mrect(x - 40, y - 92, 84, 22, i === 3 ? 2 : 6); g.hoch(i === 3 ? 'ZIEL' : 'SCHIESSEN', x + 2, y - 89, 1, { m: 'm' }); if (i === 3) { g.rect(x + 30, y - 40, 260, 34, 11); publikum(x + 30, y - 38, 250, 3, 0, this.t, this.phase === 'ziel' ? 1 : .4); } } }
    // Laeufer: Diagonalschritt
    const x = 104 + (this.phase === 'ziel' ? 0 : 0), y = Y(this.x) + cam, u = klemm(this.zugT / .55, 0, 1), s = this.seite === 2 ? -1 : 1;
    const a = Math.sin(u * Math.PI / 2) * (1 - Math.max(0, this.zugT - .7) * .5 > 0 ? 1 : 0), w = s * mix(-1, 1, a), f = this.k.farben, st = -Math.atan(this.hoehe(this.x + .5) - this.hoehe(this.x - .5)) * 180 / Math.PI;
    const p = { rumpf: 34 - 8 * Math.abs(w) + (this.puls > 178 ? 14 : 0), kopf: -20, sv: 14 + 26 * w, wv: -8 + (w < 0 ? 34 * w : 8 * w), sh: 14 - 26 * w, wh: -8 - (w > 0 ? 34 * w : 8 * w) * 1, av: 24 - 52 * w, uv: 50 - 40 * w, ah: 24 + 52 * w, uh: 50 + 40 * w };
    const o = { hemd: f.hemd, arm: f.hemd, hand: 1, bein: f.hemd2, wade: f.hemd2, schuh: 0, helm: f.farben[2], umriss: 0, rot: st * .4 };
    const m = Math.atan(-(this.hoehe(this.x + 1) - this.hoehe(this.x - 1)) / 2), ski = (cx, cy, hebt) => g.glied(cx - Math.cos(m) * 18, cy - Math.sin(m) * 18 - hebt, cx + Math.cos(m) * 24, cy + Math.sin(m) * 24, 2.2, 2);
    const fig = this.phase === 'ziel' && this.v < .5 ? { rumpf: 6, av: 160, uv: 175, ah: 165, uh: 178 } : p;
    const e = g.figur(x, y - H0 * .5 + 2 * Math.abs(w), H0, fig, o);
    ski((e.fv[0] + e.zv[0]) / 2, y + 1, w < 0 ? -w * 3 : 0); ski((e.fh[0] + e.zh[0]) / 2, y + 1, w > 0 ? w * 3 : 0);
    for (const h of [e.hv, e.hh]) g.linie(h[0], h[1], h[0] - 14 + (h[0] - x) * .2, Math.min(y + 2, h[1] + 30), 0);
    g.linie(e.schulter[0] - 9, e.schulter[1] - 9, x + 3, y - H0 * .42, 0, 2); // Gewehr
    flocken(this.t, 22, 20 + this.v * 8, 26);
    if (this.phase === 'ski') {
      // Taktanzeige: weisser Balken waechst, im gruenen Feld abstossen
      const bx = 70, b = 180, q = klemm(this.seit / (ZUG * 1.5), 0, 1); g.rect(bx - 4, 210, b + 8, 20, 0); g.rect(bx, 214, b, 12, 11); g.rect(bx + b * .62, 214, b * .38, 12, 5); g.rect(bx + b * q - 3, 212, 6, 16, 1);
      const dran = this.letzte === 1 ? '→' : this.letzte === 2 ? '←' : ''; if (dran) g.gross(dran, dran === '→' ? 278 : 26, 211, q > .62 ? 7 : 12, { bg: 0 });
      if (this.puls > 178) hinweis('PULS ZU HOCH! LANGSAMER', this.t, 34, 10);
      else if (this.guete < .6 && this.seit < .5 && this.letzte) g.hoch('ZU HASTIG', 160, 34, 7, { m: 'm', bg: 0 });
    }
    if (this.phase === 'ziel') { g.gross(zeit(this.wert, 1), 160, 40, 7, { m: 'm', bg: 0, sx: 3, sy: 3 }); g.hoch(this.fehler ? this.fehler + ' × 5 SEKUNDEN STRAFE' : 'FEHLERFREI GESCHOSSEN!', 160, 72, 1, { m: 'm', bg: 0 }); }
  }
  malStand() {
    g.himmel(0, 60, [4, 10, 7]); berge(66, 34, 340, 5, 4, 1, 6, 64);
    for (let i = 0; i < 16; i++) tanne(i * 22 - 6 + (i * 7 % 9), 82, 40 + i * 13 % 18, true, 5, 9);
    g.rect(0, 80, W, 160, 1); g.raster(0, 130, W, 30, 1, 15, .25); g.raster(0, 160, W, 80, 1, 3, .22);
    g.rect(14, 78, 292, 52, 0); g.rect(18, 82, 284, 44, 11);
    for (let i = 0; i < 5; i++) { const x = 48 + i * 56, s = this.scheiben[i]; g.ell(x, 104, 17, 17, s === 1 ? 1 : 15); g.ell(x, 104, 13, 13, s === 1 ? 1 : 0); if (s === 2) { g.hoch('×', x, 97, 10, { m: 'm' }); } }
    for (let i = 0; i < 5; i++) { const s = this.scheiben[i]; g.ell(106 + i * 27, 146, 8, 8, 0); g.ell(106 + i * 27, 146, 6, 6, s === 1 ? 13 : s === 2 ? 2 : 11); if (s === 2) g.text('×', 106 + i * 27, 142, 1, { m: 'm' }); if (s === 1) g.text('●', 106 + i * 27, 142, 5, { m: 'm' }); }
    if (this.nr < 5) {
      const x = this.gx + this.dx, y = 104 + this.dy, c = this.warte > 0 ? 12 : 2; // Diopter
      for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.rect(x + Math.cos(a) * 26 - 1, y + Math.sin(a) * 26 - 1, 3, 3, 0); g.rect(x + Math.cos(a) * 24 - 1, y + Math.sin(a) * 24 - 1, 2, 2, c); }
      g.rect(x - 26, y, 14, 1, c); g.rect(x + 12, y, 15, 1, c); g.rect(x, y - 26, 1, 14, c); g.rect(x, y + 12, 1, 15, c); g.rect(x - 1, y - 1, 3, 3, 2);
    }
    // Schuetze von hinten: Gewehrlauf
    const wx = this.nr < 5 ? (this.gx + this.dx) * .6 + 64 : 160; g.poly([wx - 5, 188 + this.ruck * 8, wx + 5, 188 + this.ruck * 8, 176, 240, 144, 240], 9); g.poly([wx - 2, 188 + this.ruck * 8, wx + 2, 188 + this.ruck * 8, 164, 240, 156, 240], 8); g.mrect(wx - 1, 180 + this.ruck * 8, 4, 10, 0);
    if (this.ruck > .6) g.ell(wx, 174, 9, 9, 7);
    g.hoch('LUFT', 14, 208, 6); g.rect(50, 210, 70, 12, 0); g.rect(52, 212, 66 * this.luft, 8, this.luft < .3 ? 2 : 14);
    g.hoch(this.schiessen ? 'STEHEND' : 'LIEGEND', 306, 208, 6, { m: 'r' });
    if (this.pt < 1.4) g.hoch(this.schiessen ? 'STEHEND: ES WACKELT MEHR' : 'LINKS HALTEN, RECHTS SCHIESSEN', 160, 176, 7, { m: 'm', bg: 0 });
  }
}
export default {
  id: 'biathlon', name: 'BIATHLON', kurz: 'BIATHLON', gruppe: 0, rand: 4, besser: -1, wert: v => zeit(v, 1), medaillen: [58, 67, 82],
  tasten: ['LINKS', 'RECHTS'],
  hilfe: ['Links und rechts abwechselnd im Takt: Erst abstoßen, wenn der Balken im grünen Feld ist.', 'Hektik treibt den Puls hoch, dann wackelt das Gewehr.', 'Schießstand: links halten beruhigt, rechts schießt. Jeder Fehler kostet 5 Sekunden.'],
  neu: k => new Biathlon(k)
};
