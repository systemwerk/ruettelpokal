import * as g from '../gfx.js';
import { FX, dauer, summ } from '../ton.js';
import { rng, klemm, mix, weich } from '../zufall.js';
import { Grund, komma, hinweis, berge, tanne, publikum, flocken, tafeln } from './teile.js';
const { W, H } = g, RAD = Math.PI / 180, K = 120;

// Aufsprunghang ab Schanzentisch (x, y nach unten, Meter)
function hang(x) {
  if (x < 0) return 3;
  const f = u => 3 + .105 * u + .00753 * u * u - 3.083e-5 * u ** 3;
  if (x <= 103) return f(x);
  const y = f(103), a = .675, l = 74, u = Math.min(x - 103, l);
  return y + a * (u - u * u / (2 * l));
}
const steig = x => Math.atan(hang(x + .5) - hang(x - .5)) / RAD;
const WEITE = [0]; for (let i = 1; i <= 300; i++) WEITE.push(WEITE[i - 1] + Math.hypot(1, hang(i) - hang(i - 1)));
const weite = x => { x = klemm(x, 0, 299); const i = x | 0; return mix(WEITE[i], WEITE[i + 1], x - i) - 2; };
const xBei = w => { let i = 0; while (i < 299 && WEITE[i] - 2 < w) i++; return i; };
// Anlauf: Winkel und Lage, s = Meter bis zur Kante (negativ)
const anlaufW = s => s < -30 ? 35 : s < -8 ? mix(35, 10.5, weich((s + 30) / 22)) : 10.5;
const LAGE = [[0, 0]]; for (let i = 1; i <= 110; i++) { const a = anlaufW(-i + .5) * RAD, p = LAGE[i - 1]; LAGE.push([p[0] - Math.cos(a), p[1] - Math.sin(a)]); }
const lage = s => { const u = klemm(-s, 0, 109.99), i = u | 0; return [mix(LAGE[i][0], LAGE[i + 1][0], u - i), mix(LAGE[i][1], LAGE[i + 1][1], u - i)]; };
const START = -78;

class Sprung extends Grund {
  constructor(k) {
    super(k); this.versuch = 1; this.beste = null; this.neu();
  }
  neu() {
    const r = rng(this.k.seed + this.versuch * 101); this.r = r;
    this.wind = Math.round(r.zw(-2, 2) * 10) / 10; this.boe = [r() * 6, r() * 6, r() * 6];
    this.s = START; this.v = 0; [this.x, this.y] = lage(START); this.vx = this.vy = 0; this.p = 0; this.pv = 0;
    this.q = null; this.tele = 0; this.unruhe = 0; this.flugT = 0; this.sturz = false; this.bild = null; this.zu('warten');
    this.k.tasten('START', 'START');
  }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('anlauf'); FX.piep(1); this.k.tasten('ABSPRUNG', 'ABSPRUNG'); this.wd = dauer('wind'); this.toene.push(this.wd); } }
    else if (this.phase === 'anlauf') {
      const a = anlaufW(this.s) * RAD;
      this.v += (9.81 * (Math.sin(a) - .03 * Math.cos(a)) - .0011 * this.v * this.v) * dt; this.s += this.v * dt;
      if (this.q === null && tipp && this.s > -45) { const f = Math.abs(this.s + .4); this.q = klemm(1 - Math.max(0, f - .5) / 8, 0, 1); this.qs = this.s; FX.absprung(); summ(20); }
      this.wd.setze(500 + this.v * 40, this.v * .004);
      const kante = this.s >= (this.q === null ? 1.2 : 0);
      [this.x, this.y] = lage(Math.min(0, this.s));
      if (kante) {
        const q = this.q ?? 0, w = 10.5 * RAD; this.x = 0; this.y = 0;
        this.vx = this.v * Math.cos(w) + Math.sin(w) * 2.7 * q; this.vy = this.v * Math.sin(w) - Math.cos(w) * 2.7 * q;
        this.p = (1 - q) * 13 * (this.r() < .5 ? -1 : 1); this.pv = 0; this.zu('flug'); this.k.tasten('← ZURÜCK', 'VOR →');
      }
    } else if (this.phase === 'flug') {
      this.flugT += dt;
      const hoehe = hang(this.x) - this.y;
      if (!this.tele) {
        const [a, b, c] = this.boe, T = this.flugT, stoer = 26 * Math.sin(T * 1.7 + a) + 20 * Math.sin(T * 2.9 + b) + 12 * Math.sin(T * 4.6 + c);
        const u = (e.r ? 1 : 0) - (e.l ? 1 : 0);
        this.pv += (2.2 * this.p + (e.l && e.r ? 0 : u * 92) + stoer * Math.min(1, T * 1.4) - 2.1 * this.pv) * dt; this.p += this.pv * dt;
        this.unruhe += Math.abs(this.p) * dt;
        if (e.l && e.r && T > .5) { this.tele = 1e-6; this.teleH = hoehe; FX.gleit(); this.k.tasten('LANDUNG', 'LANDUNG'); }
      } else { this.tele += dt; this.p *= 1 - 3 * dt; }
      const ax = this.vx + this.wind, V = Math.hypot(ax, this.vy), pp = this.p / 30;
      const kL = .0053 * Math.max(.1, 1 - pp * pp) * (this.tele ? .45 : 1), kD = .0021 + .0022 * pp * pp + (this.tele ? .002 : 0);
      this.vx += (-kD * V * ax + kL * V * this.vy) * dt; this.vy += (9.81 - kD * V * this.vy - kL * V * ax) * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.wd.setze(900 + V * 40 + Math.abs(this.p) * 20, .1 + Math.abs(this.p) * .003);
      if (Math.abs(this.p) > 48) { this.sturz = true; }
      if (this.sturz) { this.p += Math.sign(this.p) * 300 * dt; this.vx *= 1 - .5 * dt; }
      if (this.y >= hang(this.x)) this.landen();
    } else if (this.phase === 'auslauf') {
      this.v = Math.max(0, this.v - (this.x > 150 ? 13 : 2 + (this.sturz ? 7 : 0)) * dt); this.x += this.v * Math.cos(steig(this.x) * RAD) * dt; this.y = hang(this.x);
      if (this.sturz && this.v > 2) this.p += 420 * dt;
      this.wd?.setze(1500, this.v * .004);
      if (this.pt > 2.6) { this.werten(); }
    } else if (this.phase === 'wertung') {
      if (this.pt > 2.4 && tipp || this.pt > 7) {
        if (this.versuch < 2) { this.versuch++; this.neu(); }
        else { this.ende(this.beste.punkte, komma(this.beste.weite) + ' M'); this.ergebnis.weite = this.beste.weite; }
      }
    }
  }
  hoeheTest() { return hang(this.x) - this.y; }
  landen() {
    this.y = hang(this.x); this.weite = Math.round(weite(this.x) * 2) / 2;
    if (!this.tele || this.tele < .12 || Math.abs(this.p) > 24) this.sturz = true;
    this.v = Math.hypot(this.vx, this.vy) * .8;
    this.haltung = this.unruhe / Math.max(1, this.flugT);
    const j = this.weite > 108 && !this.sturz ? 1 : .3; if (this.sturz) { FX.sturz(); summ([60, 40, 90]); } else { FX.landung(); summ(35); }
    FX.jubel(j); this.jubel = j; this.p = 0; this.zu('auslauf');
  }
  werten() {
    this.wd?.aus();
    let n = 20 - Math.min(5, this.haltung * .28);
    if (this.sturz) n -= 9; else n -= this.tele < .25 ? 2.5 : this.tele < .4 ? 1 : this.tele > 1.3 ? 1.5 : 0;
    this.noten = [0, 1, 2].map(() => klemm(Math.round((n + this.r.zw(-.6, .5)) * 2) / 2, 3, 20));
    const p = Math.max(0, 60 + 1.8 * (this.weite - K) + this.noten.reduce((a, b) => a + b, 0));
    this.punkte = Math.round(Math.max(p, this.weite * .2) * 10) / 10; // auch ein Sturz bringt etwas, je weiter desto mehr
    const v = { punkte: this.punkte, weite: this.weite };
    if (!this.beste || v.punkte > this.beste.punkte) this.beste = v;
    this.noten.forEach((_, i) => FX.karte(i)); this.zu('wertung'); this.k.tasten('WEITER', 'WEITER');
  }
  malen() {
    const S = 4.4, inFlug = this.phase === 'flug';
    const zx = 112, zy = this.phase === 'anlauf' || this.phase === 'warten' ? 118 : 104;
    const kx = this.x - zx / S, ky = this.y - zy / S, X = x => (x - kx) * S, Y = y => (y - ky) * S;
    g.himmel(0, 170, [6, 14, 14, 3, 1]);
    berge(190 - ky * .35, 90, kx * 1.1 + 400, 31, 15, 1, 14, 58);
    berge(215 - ky * .6, 56, kx * 1.8 + 900, 77, 14, 1, 6, 40);
    // Wald hinter der Schanze
    for (let i = Math.floor((kx - 20) / 7); i < (kx + W / S + 20) / 7; i++) {
      const r = rng(i * 31 + 9), wx = i * 7 + r() * 4, wy = (wx < 0 ? hang(0) + 26 + wx * -.12 : hang(wx) - 1);
      const xx = X(wx), yy = Y(wy); if (yy < 330 && yy > -10) tanne(xx, yy + 4, 34 + r() * 22);
    }
    // Hang
    for (let sx = 0; sx < W; sx += 2) {
      const x = sx / S + kx; let y = x < 0 ? Y(hang(0) + 26 + x * -.12) : Y(hang(x));
      y = Math.round(y); if (y < H) { g.rect(sx, y, 2, H - y, 1); g.rect(sx, y, 2, 2, x > 0 && x < 170 ? 14 : 15); if (x > 0) g.raster(sx, y + 12, 2, 6, 1, 15, .3); }
    }
    // Schanzenturm
    for (let i = 0; i < 104; i += 9) { const p = LAGE[i], xx = X(p[0]), y0 = Y(p[1]); if (xx > -10 && xx < W + 10) { g.mrect(xx - 1, y0, 4, H, 11); if (i) { const q = LAGE[i - 9]; g.linie(xx, y0 + 34, X(q[0]), Y(q[1]) + 10, 12); g.linie(xx, y0 + 12, X(q[0]), Y(q[1]) + 44, 12); } } }
    for (let i = 0; i < 108; i++) { const a = LAGE[i], b = LAGE[i + 1]; if (X(a[0]) > -8 && X(b[0]) < W + 8) g.poly([X(b[0]), Y(b[1]), X(a[0]) + 1, Y(a[1]), X(a[0]) + 1, Y(a[1]) + 7, X(b[0]), Y(b[1]) + 7], 11), g.poly([X(b[0]), Y(b[1]), X(a[0]) + 1, Y(a[1]), X(a[0]) + 1, Y(a[1]) + 3, X(b[0]), Y(b[1]) + 3], 1); }
    g.mrect(X(-8), Y(-1.4) + 2, 0, 0, 2);
    // rote Marke an der Kante
    g.mrect(X(0) - 5, Y(0) - 1, 6, 9, 2);
    // Weitenmarken
    for (let w = 80; w <= 150; w += 10) { const x = xBei(w), xx = X(x), yy = Y(hang(x)); if (xx > -20 && xx < W + 20) { g.mrect(xx, yy, 4, 10, w === K ? 2 : 6); g.mrect(xx - 12, yy + 12, 28, 11, w === K ? 2 : 6); g.text(w, xx + 2, yy + 14, 1, { m: 'm' }); } }
    const rek = this.k.rekordWeite; if (rek) { const x = xBei(rek), xx = X(x), yy = Y(hang(x)); g.mrect(xx, yy - 12, 2, 14, 0); g.mrect(xx + 2, yy - 12, 8, 6, 7); }
    // Zuschauer im Auslauf
    if (kx + W / S > 165) { const xx = X(188); g.rect(xx, Y(hang(188)) - 26, 400, 40, 11); publikum(Math.max(-8, xx), Y(hang(188)) - 24, 330, 3, Math.max(0, -xx), this.t, this.jubel || 0); }
    this.springer(X, Y);
    flocken(this.t, 26, 10 + this.wind * 14 + (inFlug ? 60 : 0), 26);
    // Kopfzeile
    g.kopf('SPRUNG ' + this.versuch + '/2', '', 'WIND ' + (this.wind > 0 ? '→' : this.wind < 0 ? '←' : '') + komma(Math.abs(this.wind)));
    if (this.phase === 'warten') { hinweis('TIPPEN: LOSFAHREN', this.t); }
    if (this.phase === 'anlauf') {
      const p = klemm((this.s - START) / -START, 0, 1), xx = 60, b = 200;
      g.rect(xx - 4, 210, b + 34, 18, 0); g.rect(xx + b - 12, 212, 14, 14, 5); g.rect(xx, 216, b * p, 6, 7); g.rect(xx + b * p - 3, 212, 6, 14, 1);
      g.hoch('JETZT', xx + b + 6, 194, this.s > -7 && this.s < .5 ? 7 : 11, { m: 'm', bg: 0 });
      if (this.q !== null) g.hoch(this.q > .85 ? 'PERFEKT!' : this.q > .5 ? 'GUT' : 'ZU FRÜH', 160, 40, 7, { m: 'm', bg: 0 });
    }
    if (inFlug) {
      if (this.pt < 1 && this.q !== null) g.hoch(this.q > .85 ? 'PERFEKTER ABSPRUNG!' : this.q > .5 ? 'GUTER ABSPRUNG' : 'ZU FRÜH', 160, 32, 7, { m: 'm', bg: 0 });
      if (this.pt < 1 && this.q === null) g.hoch('ABSPRUNG VERPASST', 160, 32, 10, { m: 'm', bg: 0 });
      // Haltungsanzeige
      const m = 160, b = 92; g.rect(m - b - 4, 212, 2 * b + 8, 18, 0); g.rect(m - b, 216, 2 * b, 10, 11); g.rect(m - 52, 216, 104, 10, 8); g.rect(m - 22, 216, 44, 10, 5);
      const zz = m + klemm(this.p / 48, -1, 1) * b; g.rect(zz - 3, 211, 6, 20, 1); g.rect(zz - 1, 211, 2, 20, 0);
      const h = hang(this.x) - this.y;
      if (h < 7 && !this.tele && this.pt > 1.6) { if ((this.t * 9 | 0) & 1) g.gross('BEIDE TASTEN!', 160, 186, 7, { m: 'm', bg: 2 }); }
      g.gross(komma(Math.max(0, weite(this.x)), 0) + ' M', 312, 30, 1, { m: 'r', sch: 0 });
    }
    if (this.phase === 'auslauf') g.gross(komma(this.weite) + ' M', 160, 40, 7, { m: 'm', sch: 0, sx: 3, sy: 3 });
    if (this.phase === 'wertung') {
      g.rect(24, 34, 272, 78, 0); g.rahmen(24, 34, 272, 78, 14);
      g.gross(komma(this.weite) + ' M' + (this.sturz ? ' STURZ' : ''), 160, 42, 1, { m: 'm' }); g.gross(komma(this.punkte) + ' PUNKTE', 160, 64, 7, { m: 'm' });
      g.hoch(this.versuch === 2 ? 'BESTER: ' + komma(this.beste.punkte) : 'DER BESSERE SPRUNG ZÄHLT', 160, 88, 15, { m: 'm' });
      tafeln(this.noten.map(n => komma(n)), this.pt, 164);
    }
  }
  springer(X, Y) {
    const f = this.k.farben, x = X(this.x), y = Y(this.y), h = 34; let pose, rot, skiW, hoch = 0;
    const o = { hemd: f.hemd, bein: f.hemd2 === 1 ? 6 : f.hemd2, wade: f.hemd2 === 1 ? 6 : f.hemd2, arm: f.hemd, hand: 1, schuh: 0, helm: 7, umriss: 0 };
    const ab = this.phase === 'anlauf' && this.q !== null || this.phase === 'flug' && this.flugT < .28;
    if (this.phase === 'warten') { pose = { rumpf: 40, sv: 55, wv: -20, sh: 55, wh: -20, av: -20, uv: 10, ah: -30, uh: 0 }; rot = 10; skiW = anlaufW(this.s); hoch = h * .42; }
    else if (this.phase === 'anlauf' && !ab) { pose = { rumpf: 62, kopf: -20, sv: 72, wv: -40, sh: 72, wh: -40, av: -75, uv: -80, ah: -75, uh: -80 }; rot = anlaufW(this.s) * .6; skiW = anlaufW(this.s); hoch = h * .36; }
    else if (ab) { pose = { rumpf: 30, kopf: -15, sv: 20, wv: -10, sh: 20, wh: -10, av: -50, uv: -50, ah: -50, uh: -50 }; rot = 22; skiW = this.phase === 'flug' ? 4 : 10; hoch = h * .52; }
    else if (this.phase === 'flug' && !this.tele) { const p = this.p; pose = { rumpf: 14 + p * .2, kopf: -34, sv: -2, wv: 0, sh: -8, wh: -6, av: -14, uv: -10, ah: -18, uh: -14 }; rot = 56 + p; skiW = -6 + p * .5 + (this.sturz ? this.p : 0); hoch = h * .4; }
    else if (this.phase === 'flug' || this.phase === 'auslauf' && !this.sturz && this.pt < 1.5) { const u = klemm((this.tele || 1) * 5, 0, 1); pose = g.mische({ rumpf: 24, sv: 0, wv: 0, sh: -4, wh: -4 }, { rumpf: 6, sv: 52, wv: 2, sh: -4, wh: -62, av: 82, uv: 88, ah: -82, uh: -88 }, u); rot = steig(this.x) * .35 * u + (1 - u) * 40; skiW = steig(this.x); hoch = h * (.52 - .1 * u); }
    else if (this.sturz) { pose = { rumpf: 40, sv: 60, wv: -30, sh: 10, wh: -50, av: 120, uv: 140, ah: -90, uh: -40 }; rot = this.v > 2 ? this.p : 80; skiW = rot * 1.3; hoch = h * .22; }
    else { pose = { rumpf: 12, sv: 14, wv: -10, sh: 4, wh: -16, av: 150, uv: 168, ah: 160, uh: 176 }; rot = steig(this.x) * .3; skiW = steig(this.x); hoch = h * .5; }
    const w = skiW * RAD, sx = x, sy = y - 1;
    const ski = (d, c) => { const cx = sx + d[0], cy = sy + d[1]; g.glied(cx - Math.cos(w) * 17, cy - Math.sin(w) * 17, cx + Math.cos(w) * 21, cy + Math.sin(w) * 21, 3, 0); g.glied(cx - Math.cos(w) * 16, cy - Math.sin(w) * 16, cx + Math.cos(w) * 20, cy + Math.sin(w) * 20, 1.4, c); };
    let fuss = [0, 0];
    if (this.phase === 'flug' && !this.tele && !ab) { // Koerper liegt ueber den Ski
      const r = rot * RAD; const hx = x + Math.sin(r) * h * .3, hy = y - Math.cos(r) * h * .46 - 4; const e = [hx - Math.sin(r) * h * .5 - x, hy + Math.cos(r) * h * .5 - y]; ski([e[0] + 6, e[1] - 2], 7); g.figur(hx, hy, h, pose, { ...o, rot }); ski([e[0] + 8, e[1] + 3], 7); return;
    }
    ski(fuss, 7); g.figur(x, y - hoch, h, pose, { ...o, rot });
    if (this.phase === 'auslauf' && !this.sturz) for (let i = 0; i < 9; i++) g.mrect(x - 14 - i * 5 + (this.t * 90 % 5), y - 2 - (i * 7 + this.t * 60) % 9, 4, 3, i & 1 ? 1 : 3);
  }
}
export default {
  id: 'skisprung', name: 'SKISPRUNG', kurz: 'SKISPRUNG', gruppe: 0, rand: 14, besser: 1, wert: v => komma(v) + ' P', medaillen: [145, 125, 100],
  tasten: ['ZURÜCK', 'VOR'],
  hilfe: ['Tippen, sobald die Marke im grünen Feld ist: Absprung.', 'In der Luft den weißen Strich mit links und rechts in Grün halten.', 'Kurz vor dem Boden beide Tasten zugleich: Landung.'],
  neu: k => new Sprung(k)
};
