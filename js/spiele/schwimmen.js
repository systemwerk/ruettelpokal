import * as g from '../gfx.js';
import { FX, summ } from '../ton.js';
import { rng, klemm, weich } from '../zufall.js';
import { Grund, komma, zeit, hinweis, publikum, banden } from './teile.js';
// 100 m Freistil im 50-m-Becken. d = geschwommene Strecke (0..100), S = Pixel je Meter.
const { W } = g, S = 20, BAHN = 50, ZIEL = 100, FLUG = 3.2, KEHR = 4.4, IDEAL = .8, HALTE = .26, YG = 144, YS = 184, UNTEN = 206;
const hin = d => d <= BAHN ? -.7 + d * 49.6 / BAHN : 48.9 - (d - BAHN) * 47.3 / BAHN; // wo die Huefte im Becken ist, in Metern

class Schwimmen extends Grund {
  constructor(k) {
    super(k); const r = rng(k.seed ^ 9091); this.r = r; this.fehl = 0; this.straf = 0; this.zeit = 0; this.warte = r.zw(1.2, 2.6);
    this.d = 0; this.v = 0; this.tief = 0; this.luft = 1; this.fluss = 0; this.T = .74; this.seit = 0; this.seite = 1; this.dran = true; this.nr = 0; this.halt = 0; this.atem = false; this.not = 0;
    this.lT = this.rT = -9; this.kehr0 = 49.2; this.dreh = 0; this.summe = 0; this.zahl = 0; this.meld = ''; this.meldT = 9; this.gutT = 9; this.tropfen = []; this.spur = [];
    const s = r.zw(55, 61); this.g = { d: 0, v: 0, tempo: ZIEL / (s - 3.5), tief: 0, ph: 0, rast: 0, los: false }; this.v0 = -120; k.tasten('START', 'START');
  }
  sag(s, f) { this.meld = s; this.meldF = f; this.meldT = 0; }
  spritz(n, kraft, vor = 0) { for (let i = 0; i < n && this.tropfen.length < 90; i++) this.tropfen.push({ x: hin(this.d) * S + vor * (this.d < BAHN ? 1 : -1), y: 0, u: (Math.random() - .5) * 70 * kraft, v: -(25 + Math.random() * 85) * kraft }); }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; this.meldT += dt; this.gutT += dt; const tipp = e.lp || e.rp;
    if (e.lp) this.lT = this.t; if (e.rp) this.rT = this.t; const beide = tipp && Math.abs(this.lT - this.rT) < .2 || e.l && e.r;
    for (const a of this.tropfen) { a.x += a.u * dt; a.y += a.v * dt; a.v += 260 * dt; } this.tropfen = this.tropfen.filter(a => a.y < 3);
    if (this.phase === 'warten') { if (tipp && this.pt > .3) { this.zu('plaetze'); this.k.tasten('SPRUNG', 'SPRUNG'); } return; }
    if (this.phase === 'fehlstart') { if (this.pt > 1.8) { this.warte = this.r.zw(1.2, 2.6); this.zu('plaetze'); } return; }
    if (this.phase === 'plaetze') {
      if (tipp && this.pt > .25 && this.fehl < 3) { FX.falsch(); summ(80); this.fehl++; if (this.fehl > 1) this.straf += .5; this.zu('fehlstart'); return; } // nach dem dritten geht es trotzdem los
      if (this.pt > .8 + this.warte) { this.zu('block'); FX.piep(1); summ(40); } return;
    }
    if (this.phase !== 'ziel') { if (this.spur.length <= this.zeit * 10) this.spur.push(Math.round(this.d * 100) / 100); this.zeit += dt; this.luft = klemm(this.luft - dt / 12 * (this.phase !== 'block'), 0, 1); }
    this.gegner(dt);
    if (this.phase === 'block') { // wer gar nicht drueckt, plumpst nach einer Weile von selbst hinein
      if (tipp || this.pt > 4) { this.zu('flug'); this.v = tipp ? 4.4 : 3; FX.absprung(); }
    } else if (this.phase === 'flug') {
      if (beide && !this.voll && this.pt < .2) { this.voll = true; this.v = 5; } // beide Daumen: kraeftiger Absprung
      if (this.d >= FLUG) { this.v *= .8; FX.platsch(.4); summ(30); this.spritz(26, 1.1, 14); this.zu('gleiten'); }
    } else if (this.phase === 'gleiten') {
      this.v -= .2 * this.v * this.v * dt; if (this.v < 2.05 && this.pt > .35) { this.zu('zug'); this.takt(.35); this.halt = 0; this.dran = true; this.k.tasten('LINKS', 'RECHTS'); }
    } else if (this.phase === 'zug') this.ziehen(dt, e, tipp);
    else if (this.phase === 'wand') { // Anlauf zur Wende: der Schwimmer gleitet von selbst weiter
      const rest = BAHN - this.d; this.atem = false;
      if (beide && this.t - Math.max(this.lT, this.rT) < .2) { const f = (rest - IDEAL) / this.v; this.kehrq = klemm(1.2 - Math.abs(f) / .3, 0, 1); this.kehr0 = this.d; this.zu('rolle'); this.sag(this.kehrq > .85 ? 'PERFEKTE WENDE!' : this.kehrq > .3 ? 'GUTE WENDE' : f > 0 ? 'WENDE ZU FRÜH' : 'WENDE ZU SPÄT', this.kehrq > .3 ? 13 : 10); FX.platsch(.3); this.spritz(16, .9); }
      else if (rest <= .02) { this.kehrq = 0; this.kehr0 = 50; this.v = 0; FX.stoss(); summ(60); this.sag('WENDE VERPASST', 10); this.zu('rolle'); }
    } else if (this.phase === 'rolle') {
      const da = .45 + .35 * (1 - this.kehrq); this.dreh = klemm(this.pt / da, 0, 1); this.v = 0; this.d = this.kehr0 + (BAHN - this.kehr0) * this.dreh;
      if (this.dreh >= 1) { this.d = 50.01; this.dreh = 0; this.v = 2.2 + 2 * this.kehrq; FX.absprung(); summ(25); this.spritz(12, .8); this.zu('gleiten'); this.k.tasten('LINKS', 'RECHTS'); }
    } else if (this.phase === 'ziel') { this.v = 0; if (this.pt > 2.2 && tipp || this.pt > 6) { this.ende(this.wert, 'IM TAKT: ' + this.imTakt() + ' %'); this.ergebnis.spur = this.spur; } }
    this.d += this.v * dt; this.tief += ((this.phase === 'gleiten' || this.phase === 'rolle' ? 9 : 0) - this.tief) * 6 * dt;
    if (this.phase === 'zug' && this.d < BAHN && this.d >= BAHN - KEHR) { this.zu('wand'); this.v = klemm(this.v, 1.2, 2.2); this.k.tasten('WENDE', 'WENDE'); }
    if (this.phase === 'zug' && this.d >= ZIEL) {
      this.zeit -= (this.d - ZIEL) / this.v; this.d = ZIEL; this.wert = Math.round((this.zeit + this.straf) * 100) / 100; this.spur.push(ZIEL); this.atem = false; this.tropfen = [];
      this.sieg = this.g.d < ZIEL; FX.jubel(this.sieg ? 1 : .5); summ([40, 40, 80]); this.zu('ziel'); this.k.tasten('WEITER', 'WEITER');
    }
  }
  imTakt() { return Math.round(100 * this.summe / Math.max(1, this.zahl)); }
  takt(u) { this.T = .74 - .16 * this.fluss; this.seit = u * this.T; }
  // Der Taktzeiger pendelt zwischen den Seiten. Kommt er an, taucht dieser Arm ein: dann tippen.
  // seit = Zeit seit dem letzten Eintauchen, seite = wohin der Zeiger gerade laeuft, dran = letzter Zug ist erledigt.
  ziehen(dt, e, tipp) {
    this.halt = tipp ? 0 : e.l || e.r ? this.halt + dt : 0;
    if (this.not > 0) { this.not -= dt; this.luft = Math.min(.55, this.luft + dt * .5); this.v = Math.max(1, this.v - .45 * this.v * this.v * dt); if (this.not <= 0) this.takt(.2); return; }
    if (this.luft <= 0) { this.not = 1.3; this.fluss = 0; this.atem = false; this.dran = true; FX.falsch(); summ(60); this.sag('LUFT WAR ALLE!', 10); return; }
    if (this.halt > HALTE) { if (!this.atem) { this.atem = true; FX.gleit(); if (this.vor) { this.vor = false; this.seite = 3 - this.seite; this.nr++; this.seit = 0; } } this.luft = Math.min(1, this.luft + dt * 1.3); this.seit = Math.max(0, this.seit - dt * 2); this.dran = true; }
    else {
      if (this.atem) { this.atem = false; this.takt(.12); }
      this.seit += dt;
      if (tipp) {
        const n = e.lp ? 1 : 2, spaet = this.seit < this.T / 2;
        if (spaet && this.dran || this.vor) { this.v *= .96; this.fluss = Math.max(0, this.fluss - .15); this.sag('RUHIG BLEIBEN', 7); FX.schlag(); } // Hetzen bringt nichts
        else {
          const f = spaet ? this.seit : this.T - this.seit, soll = spaet ? 3 - this.seite : this.seite; let q = klemm(1 - (f - .045) / .19, 0, 1);
          if (n !== soll) { q *= .4; this.seite = 3 - this.seite; } // falsche Seite: der Takt richtet sich nach dem Spieler
          this.v += (.14 + 1.08 * q) * (this.luft < .3 ? .55 + 1.5 * this.luft : 1); this.fluss = klemm(this.fluss + (q - .45) * .22, 0, 1); this.summe += q; this.zahl++; this.gutT = 0; this.gut = q; this.gutS = n;
          this.sag(n !== soll ? 'ANDERE SEITE' : q > .8 ? 'SAUBER!' : spaet ? 'ZU SPÄT' : 'ZU FRÜH', q > .8 ? 13 : q > .4 ? 7 : 10); if (q > .8) FX.platsch(.06); else FX.schlag(); this.spritz(3 + 6 * q | 0, .5 + .3 * q, 34);
          if (spaet) this.dran = true; else this.vor = true;
        }
      }
      if (this.seit >= this.T) { this.dran = !!this.vor; this.vor = false; this.seite = 3 - this.seite; this.nr++; this.takt(0); }
      else if (!this.dran && this.seit > this.T / 2) { this.dran = true; this.zahl++; this.fluss = Math.max(0, this.fluss - .1); } // Zug ausgelassen
    }
    this.v = Math.max(1, this.v - .45 * this.v * this.v * dt); // ganz ohne Zuege treibt man langsam weiter
  }
  gegner(dt) {
    const o = this.g, a = this.k.geist?.spur, alt = o.d;
    if (this.phase === 'ziel') o.nach = (o.nach || 0) + dt; // die Uhr steht, der andere schwimmt noch zu Ende
    if (a) { const i = (this.zeit + (o.nach || 0)) * 10, j = Math.min(a.length - 1, i | 0), n = a[Math.min(a.length - 1, j + 1)]; o.d = Math.min(ZIEL, a[j] + (n - a[j]) * Math.min(1, i - j)); }
    else if (this.zeit > .35 && o.d < ZIEL) {
      if (!o.los) { o.los = true; o.v = 4.6; } if (o.rast > 0) { o.rast -= dt; o.d = Math.min(BAHN, o.d + .8 / .5 * dt); if (o.rast <= 0) { o.d = 50.01; o.v = 3.4; } }
      else { o.v += (o.tempo - o.v) * 1.3 * dt; o.d = Math.min(ZIEL, o.d + o.v * dt); if (alt < 49.2 && o.d >= 49.2) o.rast = .5; }
    }
    const unter = o.d > FLUG && o.d < 7 || o.d > 49.2 && o.d < 54; o.tief += ((unter ? 9 : 0) - o.tief) * 6 * dt; o.ph += dt / .64;
  }
  // ---------- Bild ----------
  // Schwimmer aus Gliedern: a = nach vorn, b = nach unten, w = Neigung in Grad
  schwimmer(o, y, f, wer) {
    const v = this.v0, d = o.d, ri = d < BAHN ? 1 : -1, sch = (y - 160) * .19, t = this.t, X = hin(d) * S - v - sch; if (X < -60 || X > W + 60) return;
    const inLuft = d < FLUG && d > 0, haut = 10, haut2 = 8;
    if (d <= 0) { // auf dem Startblock
      const hoch = this.phase !== 'warten' && this.phase !== 'fehlstart';
      g.figur(X - 6, y - (hoch ? 32 : 35), 38, hoch ? { rumpf: 112, kopf: -20, sv: 52, wv: -30, sh: 40, wh: -40, av: 10, uv: 14, ah: 2, uh: 6 } : { rumpf: 4, av: 6 + Math.sin(t * 3) * 6, uv: 16, ah: -8, uh: 6 }, { hemd: haut, bein: f.hose, wade: haut, wade2: haut2, umriss: 0, helm: f.kappe, haar: f.kappe, schuh: haut }); return;
    }
    if (d >= ZIEL) { // am Beckenrand: ausruhen oder jubeln
      const w = Math.sin(t * 9 + y) * 3, x = X - 10, jub = wer.sieg; g.glied(x, y - 3, x, y + 6, 12, 0); g.glied(x, y - 3, x, y + 6, 9, haut);
      for (const s of jub ? [-1, 1] : [-1]) { const hx = jub ? x + s * 13 + w : x - 14, hy = jub ? y - 25 : y - 6; g.glied(x + s * 4, y - 2, hx, hy, 6, 0); g.glied(x + s * 4, y - 2, hx, hy, 3.6, haut); }
      this.kopf(x, y - 13, f, 1); this.wasser(x - 22, y + 3, 44, 9); g.mrect(x - 14, y + 2, 28, 2, 1); return;
    }
    const p = klemm(d / FLUG, 0, 1), dr = wer.dreh, unter = o.tief > 2.5 && !inLuft, w = (inLuft ? -28 + 62 * p : dr * 180 + (o.tief > 1 && !dr ? (6 - o.tief) * 2 : 0)) * Math.PI / 180;
    const Y = y + (inLuft ? -34 * (1 - p) - 18 * Math.sin(Math.PI * p) + 4 * p : o.tief + 1), c = Math.cos(w), s = Math.sin(w), P = (a, b) => [X + ri * (a * c - b * s), Y + a * s + b * c];
    const gl = (a, b, dicke, farbe, rand = true) => { if (rand) g.glied(...P(...a), ...P(...b), dicke + 2.8, 0); g.glied(...P(...a), ...P(...b), dicke, farbe); };
    const streck = inLuft || unter && !dr, u = wer.atem ? 0 : ((o.ph % 2) + 2) % 2, k1 = Math.sin(t * 17) * 4, hock = dr ? Math.sin(Math.PI * dr) : 0;
    const arm = (u, nah) => { // u: 0 taucht vorn ein, bis 1 zieht unter Wasser, bis 2 schwingt ueber Wasser nach vorn
      const a = streck ? 0 : u * Math.PI, sx = 15, ell = [sx + 10 * Math.cos(a), -1 + 9 * Math.sin(a) - (Math.sin(a) < 0 ? 3 : 0)], h = [sx + 21 * Math.cos(a), 1 + (Math.sin(a) < 0 ? 15 : 14) * Math.sin(a)];
      gl([sx, 0], ell, 4.6, nah ? haut : haut2); gl(ell, h, 4, nah ? haut : haut2); };
    const u2 = (u + 1) % 2, ueber = q => !streck && q > 1, beine = () => { for (const [n, k] of [[0, -k1], [1, k1]]) { const kn = [-12 + 14 * hock, 1 + k * .5 + 8 * hock]; gl([-1, 1], kn, 6, n ? haut : haut2); gl(kn, [-24 + 24 * hock, 2 + k + 3 * hock], 4.4, n ? haut : haut2); } };
    const rumpf = () => { gl([0, 0], [15, 0], 9, haut); gl([-2, 0], [4, 0], 8, f.hose, false); };
    if (ueber(u2)) arm(u2, false);
    beine(); if (!ueber(u)) arm(u, true); if (!ueber(u2)) arm(u2, false); rumpf(); const [kx, ky] = P(wer.atem ? 23 : 24, wer.atem ? -5 : -1);
    if (unter || dr) { this.kopf(kx, ky, f, ri); this.wasser(X - 50, y - 1, 100, 30); for (let i = 0; i < 5; i++) g.mrect(X - ri * (6 + i * 9), Y - 6 - (t * 30 + i * 7) % 9, 2, 2, 1); return; }
    if (inLuft) { this.kopf(kx, ky, f, ri); return; }
    this.wasser(X - 50, y + 1, 100, 22); this.kopf(kx, ky, f, ri, wer.atem); if (ueber(u)) arm(u, true);
    for (let i = 0; i < 9; i++) { const z = Math.sin(i * 5.3 + (t * 12 | 0) * 2.1); g.mrect(X - ri * (20 + i * 3) + z * 2, y - 1 - Math.abs(z) * 6 * (i < 5), 4, 2, i & 3 ? 1 : 3); } // Fusssprudel
    for (let i = 0; i < 3; i++) g.mrect(X + ri * (30 - i * 14) - 5, y + 3 + (i & 1), 10, 1, 1);
  }
  kopf(x, y, f, ri, atem) { g.ell(x, y, 7, 6, 0); g.ell(x, y, 5, 5, 10); g.ell(x - ri, y - 2, 5, 3, f.kappe); g.mrect(x + ri * 3 - 1, y - (atem ? 1 : 0), 4, 2, 0); if (atem) { g.mrect(x + ri * 2, y + 2, 2, 2, 2); } }
  wasser(x, y, b, h) { const m = (y + h / 2 - 160) * .19 + this.v0, a = Math.max(x, 2 - m), z = Math.min(x + b, BAHN * S - m); if (z > a) g.raster(a, y, z - a, h, -1, 14, .62); } // halb durchsichtig ueber alles, was unter Wasser ist
  leine(y, far) { const v = this.v0, x0 = -v - (y - 160) * .19, a = Math.max(0, x0 + 4), b = Math.min(W, x0 + BAHN * S - 2); for (let i = Math.floor((a - x0) / 10); x0 + i * 10 < b; i++) { const x = x0 + i * 10, m = i / 2, end = m < 5 || m >= 45; if (x < a - 9) continue; g.mrect(x, y + Math.sin(this.t * 2.4 + i * .5) * 1.2, 8, far ? 3 : 4, end ? 2 : (i >> 1) & 1 ? 1 : 6); } }
  malen() {
    const t = this.t, ri = this.d < BAHN - KEHR ? 1 : this.d < BAHN ? .2 : -1, soll = klemm(hin(this.d) * S - 160 + 44 * ri, -120, BAHN * S - 200);
    // Kamera laeuft weich mit, auch wenn seltener gemalt wird als gerechnet
    const vt = klemm(t - (this.tMal ?? t), 0, .2); this.tMal = t; this.blick = (this.blick ?? 44) + (44 * ri - (this.blick ?? 44)) * (1 - Math.exp(-3 * vt)); this.v0 = klemm(soll - 44 * ri + this.blick, -120, BAHN * S - 200); const v = this.v0;
    // Halle: Dach, Fenster, Raenge
    g.rect(0, 24, W, 10, 11); g.himmel(34, 54, [14, 3, 3, 1]); for (let i = 0; i < 8; i++) { const x = ((i * 48 - v * .35) % 384 + 384) % 384 - 40; g.mrect(x, 34, 6, 20, 12); g.mrect(x + 8, 27, 26, 3, (i & 1) ? 1 : 7); }
    g.rect(0, 54, W, 42, 11); publikum(0, 56, W, 4, v * .55, t, this.phase === 'ziel' ? 1 : this.d > 75 || this.phase === 'rolle' ? .7 : this.phase === 'zug' ? .2 : 0);
    banden(92, v * .8, 15); g.rect(0, 107, W, 15, 15); g.raster(0, 114, W, 8, 15, 12, .3);
    // Becken
    g.rect(0, 122, W, UNTEN - 122, 14);
    for (let y = 124; y < UNTEN - 1; y += 4) { const s = 38 + (y * 7 % 23), o = ((Math.sin(t * .8 + y) * 6 - v - y * 13) % s + s) % s; for (let x = o - s; x < W; x += s) g.hl(x & ~1, (x & ~1) + 8 + (y & 6), y, y % 12 ? 3 : 6); }
    this.leine(127, true);
    for (let m = 10; m < BAHN; m += 10) { const x = m * S - v + 8; if (x > -20 && x < W + 20) g.text(m, x, 111, 6, { m: 'm' }); }
    const rand = (m, s) => { // Beckenrand am Ende, s = Richtung nach aussen
      const x = m * S - v; if (s < 0 ? x < -20 : x > W + 20) return; const a = s < 0 ? -10 : W + 10;
      g.poly([a, 107, x + 7, 107, x + 7, 122, x - 9, UNTEN, a, UNTEN], 15, 12, .2); g.poly([x + 7, 120, x + 10, 120, x - 6, UNTEN, x - 9, UNTEN], 1);
      const px = x + s * 58; if (this.phase !== 'ziel') { g.mrect(px - 2, 62, 4, 52, 12); g.mrect(px - 44, 44, 88, 22, 0); g.gross(s > 0 ? 'WENDE' : this.d < 25 ? 'START' : 'ZIEL', px, 47, 7, { m: 'm' }); }
      if (s < 0) [YG, YS].forEach((y, i) => { const bx = x - (y - 160) * .19 - 26; g.mrect(bx + 2, y - 6, 18, 10, 11); g.mrect(bx - 2, y - 15, 28, 9, 6); g.mrect(bx - 2, y - 16, 28, 2, 1); g.text(i + 1, bx + 12, y - 14, 1, { m: 'm' }); });
      else g.figur(x + 44, 146, 46, { rumpf: 3, av: 40, uv: 100, ah: -6, uh: 6 }, { hemd: 1, bein: 6, wade: 6, wade2: 6, umriss: 0, haar: 15, schuh: 0 }); // Wenderichter mit Klemmbrett
    }; rand(0, -1); rand(BAHN, 1);
    const f = this.k.farben, gf = this.k.geist?.farben, o = this.g, drg = o.d > 49.2 && o.d < BAHN ? (o.d - 49.2) / .8 : 0;
    const F = (a, b) => ({ kappe: a === 14 || a === 3 ? 6 : a, hose: b === 14 || b === 3 || b === 10 ? 2 : b });
    this.schwimmer(o, YG, gf ? F(gf.hemd, gf.hemd2) : { kappe: 12, hose: 0 }, { dreh: drg, sieg: this.sieg === false });
    this.leine(162, true);
    this.schwimmer({ d: Math.max(this.phase === 'flug' ? .01 : 0, this.d), tief: this.tief, ph: this.armPhase() }, YS, F(f.hemd, f.hemd2), { dreh: this.phase === 'rolle' ? Math.max(.01, this.dreh) : 0, atem: this.atem || this.not > 0, sieg: this.sieg });
    for (const a of this.tropfen) g.mrect(a.x - v - 5, YS + a.y, 2, 2, a.u > 0 ? 1 : 3);
    g.rect(0, UNTEN - 2, W, 2, 1); this.anzeige();
    g.kopf(zeit(this.phase === 'ziel' ? this.wert : this.zeit, this.phase === 'ziel' ? 2 : 1), this.straf ? '+' + komma(this.straf, 1) : '', this.phase === 'ziel' ? '100 M' : 'NOCH ' + Math.ceil(ZIEL - this.d) + ' M');
    if (this.phase === 'warten') g.hoch('BAHN 1: ' + (this.k.geist ? this.k.geist.name : 'DER NACHBAR'), 210, 62, 1, { m: 'm', bg: 0 });
    if (this.phase === 'plaetze') g.gross('AUF DIE PLÄTZE', 160, 72, 7, { m: 'm', bg: 0 });
    if (this.phase === 'block' || this.phase === 'flug' && this.pt < .4) g.gross('LOS!', 190, 50, 7, { m: 'm', bg: 2, sx: 4, sy: 4 });
    if (this.phase === 'fehlstart') { g.gross('FEHLSTART!', 160, 62, 1, { m: 'm', bg: 2 }); g.hoch(this.fehl > 1 ? 'PLUS 0,5 SEKUNDEN' : 'ERST BEIM SIGNAL SPRINGEN', 160, 84, 7, { m: 'm', bg: 0 }); }
    if ((this.phase === 'rolle' || this.phase === 'gleiten') && this.meldT < 1.3) g.hoch(this.meld, 160, 72, this.meldF, { m: 'm', bg: 0 });
    if (this.phase === 'zug') { if (this.not > 0) g.hoch('LUFT WAR ALLE!', 160, 72, 10, { m: 'm', bg: 0 }); else if (this.atem && this.luft > .97) g.hoch('LOSLASSEN', 160, 72, 13, { m: 'm', bg: 0 }); else if (this.luft < .35 && !this.atem) g.hoch('TASTE HALTEN: LUFT HOLEN', 160, 72, (t * 6 | 0) & 1 ? 7 : 1, { m: 'm', bg: 2 }); }
    if (this.phase === 'ziel') { g.gross(zeit(this.wert, 2), 160, 52, 7, { m: 'm', bg: 0, sx: 4, sy: 4 }); if (this.pt > 1) g.hoch((this.sieg ? 'GEWONNEN! ' : '') + 'IM TAKT: ' + this.imTakt() + ' %', 160, 90, 1, { m: 'm', bg: 0 }); }
  }
  // Anleitung als Trickfilm: die Leiste aus dem Spiel in Zeitlupe, darunter zwei Tasten, die zeigen, wann der Daumen drueckt.
  // Gibt zurueck, welcher Satz der Anleitung gerade dran ist. Bei t = 6 (ruhige Darstellung) steht der Zeiger links und die linke Taste ist gedrueckt.
  vorfuehren(t) {
    const z = t % 15, n = z < 6.5 ? 0 : z < 11 ? 1 : 2, w = z - [0, 6.5, 11][n], u = w % 1, i = w | 0; let l = 0, r = 0, wort = '', fw = 1; // l, r: 1 getippt, 2 gehalten
    Object.assign(this, { t, phase: 'zug', not: 0, atem: false, luft: .8, T: 1, seit: u, seite: i & 1 ? 1 : 2, gutT: 9, meldT: 9 });
    const tipp = () => { if (!i || u > .25) return; this.gutT = u; this.gut = 1; this.gutS = 3 - this.seite; this.meld = 'SAUBER!'; this.meldF = 13; this.meldT = u; if (this.gutS === 1) l = 1; else r = 1; };
    if (n === 0) tipp();
    else if (n === 1) { // Luft geht aus, Taste halten, loslassen
      this.luft = w < 1.5 ? .36 - .16 * w : w < 3.3 ? Math.min(1, .12 + (w - 1.5) * .7) : 1;
      if (w < 1.5) { tipp(); wort = 'DIE LUFT WIRD KNAPP'; fw = 10; } else if (w < 3.3) { this.atem = true; this.seit = 0; r = 2; wort = this.luft < 1 ? 'HALTEN, BIS DER BALKEN VOLL IST' : 'LOSLASSEN'; fw = 13; } else { this.seit = (w - 3.3) / 1.2; this.seite = 1; }
    } else { // der Zeiger laeuft zur Wand, im gruenen Feld beide Tasten
      this.v = 2; this.d = this.kehr0 = BAHN - Math.max(IDEAL, KEHR - (KEHR - IDEAL) * w / 2.4); this.phase = w < 2.4 ? 'wand' : 'rolle';
      if (w >= 2.4) { if (w < 3.1) l = r = 1; wort = 'PERFEKTE WENDE!'; fw = 13; }
    }
    g.rect(0, 24, W, 216, 6); g.hoch(n + 1 + '  ' + ['IM TAKT TIPPEN', 'LUFT HOLEN', 'START UND WENDE'][n], 160, 66, 7, { m: 'm' }); this.anzeige(84);
    for (const s of [1, 2]) { // die zwei Daumentasten
      const p = s === 1 ? l : r, x = s === 1 ? 30 : 170, y = 122 + (p ? 3 : 0), f = p ? 0 : 1, ri = s === 1 ? -1 : 1, m = x + 20;
      if (!p) g.rect(x, y + 3, 120, 34, 0); g.rect(x, y, 120, 34, p ? 7 : 11); if (!p) g.rect(x, y, 120, 2, 12);
      g.poly([m + ri * 9, y + 17, m, y + 9, m, y + 25], f); g.mrect(s === 1 ? m : m - 9, y + 14, 9, 6, f);
      g.hoch(p === 2 ? 'HALTEN' : p ? 'TIPP!' : s === 1 ? 'LINKS' : 'RECHTS', x + 72, y + 9, f, { m: 'm' });
    }
    if (wort) g.text(wort, 160, 165, fw, { m: 'm' });
    return n;
  }
  armPhase() { return this.phase === 'zug' ? this.seit / this.T + (this.seite === 2 ? 0 : 1) : 0; }
  anzeige(y0 = UNTEN) { // Taktpendel und Luft
    const t = this.t, y = y0 + 3; g.rect(0, y0, W, 34, 0);
    if (this.phase === 'warten') { hinweis('TIPPEN: AUF DEN STARTBLOCK', t, y0 + 9); return; }
    if (this.phase === 'plaetze' || this.phase === 'fehlstart') { g.hoch('BEIM SIGNAL: BEIDE TASTEN', 160, y0 + 9, 1, { m: 'm' }); return; }
    if (this.phase === 'block') { g.gross('BEIDE TASTEN!', 160, y0 + 9, 7, { m: 'm' }); return; }
    if (this.phase === 'ziel') { hinweis('TIPPEN: WEITER', t, y0 + 9); return; }
    if (this.phase === 'wand' || this.phase === 'rolle') { // Balken laeuft zur Wand, im gruenen Feld wenden
      const X = r => 292 - klemm(r, 0, KEHR) / KEHR * 264, r = this.phase === 'wand' ? BAHN - this.d : BAHN - this.kehr0, tv = this.phase === 'wand' ? this.v : 2; g.rect(28, y, 268, 13, 11); g.rect(X(IDEAL + .14 * tv), y, X(IDEAL - .14 * tv) - X(IDEAL + .14 * tv), 13, 5); g.rect(X(IDEAL + .06 * tv), y, X(IDEAL - .06 * tv) - X(IDEAL + .06 * tv), 13, 13); g.rect(292, y - 1, 6, 15, 1);
      g.rect(X(r) - 3, y - 2, 6, 17, 0); g.rect(X(r) - 2, y - 2, 4, 17, 7); g.text('IM GRÜNEN: BEIDE TASTEN', 160, y + 20, 7, { m: 'm' }); return;
    }
    const an = this.phase === 'zug' && !(this.not > 0), a = 34, b = 286;
    g.rect(a, y + 4, b - a, 5, 11);
    for (const s of [1, 2]) { // Felder links und rechts mit Pfeil
      const x = s === 1 ? 12 : 264, blitz = this.gutT < .22 && this.gutS === s, dran = an && (this.atem ? 3 - this.seite === s : this.seite === s);
      g.rect(x, y, 44, 14, blitz ? this.gut > .8 ? 13 : this.gut > .4 ? 7 : 2 : dran ? 5 : 11); const m = x + 22, r = s === 1 ? -1 : 1, fa = blitz ? 0 : dran ? 1 : 12; g.poly([m + r * 9, y + 7, m, y + 1, m, y + 13], fa); g.mrect(s === 1 ? m : m - 8, y + 5, 8, 4, fa);
    }
    if (an) { const u = klemm(this.seit / this.T, 0, 1), z = u * .6 + weich(u) * .4, x = a + (b - a) * (this.seite === 2 ? z : 1 - z); g.rect(x - 4, y - 2, 8, 18, 0); g.rect(x - 3, y - 2, 6, 18, this.atem ? 3 : 7); }
    const lf = this.luft < .3 ? ((t * 7 | 0) & 1 ? 2 : 10) : this.luft < .5 ? 7 : 3; g.text('LUFT', 12, y + 20, lf); g.rahmen(48, y + 18, 124, 11, 12, 1); g.rect(50, y + 20, 120 * this.luft, 7, lf);
    if (this.atem) g.text('LUFT HOLEN', 308, y + 20, 3, { m: 'r' }); else if (this.meldT < .7) g.text(this.meld, 308, y + 20, this.meldF, { m: 'r' });
  }
}
export default {
  id: 'schwimmen', name: 'WETTSCHWIMMEN', kurz: 'SCHWIMMEN', gruppe: 1, rand: 14, besser: -1, wert: v => zeit(v, 2) + (v < 60 ? ' S' : ''), medaillen: [52, 55, 60],
  tasten: ['LINKS', 'RECHTS'],
  hilfe: ['Tippe die Seite, an der der gelbe Zeiger ankommt. Nicht früher.', 'Wird LUFT rot: eine Taste halten, bis der Balken voll ist.', 'Start und Wende: beide Tasten zugleich.'],
  neu: k => new Schwimmen(k)
};
