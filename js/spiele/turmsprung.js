import * as g from '../gfx.js';
import { FX, summ } from '../ton.js';
import { rng, klemm, mix } from '../zufall.js';
import { Grund, komma, hinweis, publikum, banden, tafeln, laubbaum } from './teile.js';
const { W, H } = g, S = 26, HOEHE = 10, G_ = 4.3; // langsame Schwerkraft: Zeit fuer Salti
// Bretter von oben nach unten: Meter, Tiefe unter dem Zehner, Rueckstand der Kante in Pixeln, Zuschlag je halbem Salto
const BRETTER = [{ m: 10, y: 0, l: 0, plus: 0 }, { m: 7.5, y: 2.5, l: 14, plus: .04 }, { m: 5, y: 5, l: 26, plus: .09 }];
const zahl = v => komma(v).replace(',0', ''), RUECK = .2, KOMBI = .2;

class Turm extends Grund {
  constructor(k) { super(k); this.nr = 1; this.summe = 0; this.r = rng(k.seed ^ 991); this.liste = []; this.brett = 0; this.neu(); }
  neu() { this.zu('hoehe'); this.rueck = false; this.stelle(); this.cam = this.y; this.hs = 0; this.sv = 0; this.vy = 0; this.w = 0; this.dreh = 0; this.kraft = 0; this.hock = 0; this.schraub = 0; this.spritz = []; this.tauch = 0; this.k.tasten('HÖHE', 'WEITER'); }
  stelle() { const b = BRETTER[this.brett]; this.y = b.y; this.x = -b.l / S; }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; const tipp = e.lp || e.rp; this.cam += (this.y - this.cam) * (this.phase === 'hoehe' ? Math.min(1, 7 * dt) : 1);
    if (this.phase === 'hoehe') { if (this.pt < .3) return;
      if (e.lp) { this.brett = (this.brett + 1) % BRETTER.length; this.stelle(); FX.taste(); summ(8); } else if (e.rp) { this.zu('richtung'); FX.taste(); summ(8); this.k.tasten('VORWÄRTS', 'RÜCKWÄRTS'); } return; }
    if (this.phase === 'richtung') { if (tipp && this.pt > .3) { this.rueck = !e.lp; this.zu('warten'); FX.taste(); summ(8); this.k.tasten('ABSPRUNG', 'ABSPRUNG'); } return; }
    if (this.phase === 'warten') { this.balken = .5 - .5 * Math.cos(this.pt * 3.1);
      if (tipp && this.pt > .4) { this.kraft = this.balken; this.zu('luft'); this.vy = -(1.9 + 1.5 * this.kraft); FX.absprung(); summ(20); this.k.tasten('SALTO', 'SCHRAUBE'); this.los = false; this.rest = true; } }
    else if (this.phase === 'luft') {
      if (!e.l && !e.r) this.rest = false; const l = e.l && !this.rest, r = e.r && !this.rest && !l;
      this.hock += ((l ? 1 : 0) - this.hock) * 9 * dt; this.vy += G_ * dt; this.y += this.vy * dt; this.x += (this.y < 9 ? .62 : .2) * dt;
      this.w += mix(.30, this.rueck ? 1.36 : 1.42, this.hock) * 360 * dt * (this.pt < .12 ? .3 : 1); this.sv = (this.sv || 0) + ((r ? 1.55 : 0) - (this.sv || 0)) * 8 * dt; if (!r && this.sv < .5) { const n = Math.round(this.dreh * 2) / 2; this.dreh += (n - this.dreh) * 6 * dt; } this.dreh += this.sv * dt * (r ? 1 : .15);
      const hs = Math.floor(this.w / 180); if (hs !== this.hs) { this.hs = hs; if (hs > 0 && this.hock > .5) FX.gleit(); }
      if (this.y >= HOEHE - .1) this.eintauchen();
    } else if (this.phase === 'wasser') {
      this.tauch += Math.max(.2, 3.2 - this.pt * 2.6) * dt; for (const s of this.spritz) { s.y += s.v * dt; s.x += s.u * dt; s.v += 190 * dt; }
      if (this.pt > 1.5) { this.zu('wertung'); this.noten.forEach((_, i) => setTimeout(() => FX.karte(i), i * 220)); FX.jubel(klemm(this.punkte / 80, .1, 1)); this.k.tasten('WEITER', 'WEITER'); }
    } else if (this.phase === 'wertung' && (this.pt > 2 && tipp || this.pt > 7)) { if (this.nr < 3) { this.nr++; this.neu(); } else this.ende(Math.round(this.summe * 10) / 10, 'BESTER SPRUNG ' + komma(Math.max(...this.liste))); }
  }
  eintauchen() {
    const halb = this.w / 180, n = Math.max(0, Math.round(halb)), ab = Math.abs(halb - n) * 180, sd = Math.abs(this.dreh * 2 - Math.round(this.dreh * 2)) * 180;
    this.abw = ab; this.salti = n / 2; this.schr = Math.round(this.dreh * 2) / 2; this.kopf = n & 1;
    let q = 10 - Math.max(0, ab - 5) * .155 - this.hock * 3.2 - Math.max(0, sd - 40) * .02 - (n === 0 && !this.schr ? 2 : 0); if (ab > 62) q = Math.min(q, 1.5);
    this.noten = [0, 1, 2, 3, 4].map(() => klemm(Math.round((q + this.r.zw(-.55, .45)) * 2) / 2, 0, 10));
    // Trickkombi: jeder ganze Salto, zu dem im selben Sprung eine ganze Schraube gehoert, zaehlt extra
    this.kombi = ab > 62 ? 0 : KOMBI * Math.min(3, Math.floor(this.salti), Math.floor(this.schr));
    this.schwer = Math.round((1.3 + (.36 + BRETTER[this.brett].plus) * n + .7 * this.schr + (this.rueck && n ? RUECK : 0) + this.kombi) * 10) / 10; const m = [...this.noten].sort((a, b) => a - b).slice(1, 4).reduce((a, b) => a + b, 0);
    this.punkte = Math.round(m * this.schwer * 10) / 10; this.summe += this.punkte; this.liste.push(this.punkte);
    const gross_ = klemm(ab / 60 + this.hock * .5, .06, 1); this.gross = gross_; FX.platsch(gross_); summ(20 + 90 * gross_ | 0);
    for (let i = 0; i < 14 + 60 * gross_; i++) this.spritz.push({ x: (Math.random() - .5) * 16, y: 0, u: (Math.random() - .5) * (24 + 90 * gross_), v: -(30 + Math.random() * (60 + 110 * gross_)) }); this.zu('wasser');
  }
  malen() {
    const ky = klemm(this.cam * S - 110 + (this.phase === 'wasser' || this.phase === 'wertung' ? this.tauch * 14 : 0), -96, HOEHE * S - 116), Y = y => y * S - ky, wasser = Y(HOEHE) + 24, kx = 0;
    g.himmel(-ky * .3 - 40, 262 - ky * .3, [14, 14, 3, 3, 1]);
    // Wolken, Huegel, Tribuene
    for (let i = 0; i < 4; i++) { const x = (i * 97 + this.t * 3) % 380 - 30, y = 44 + i * 23 % 50 - ky * .28; g.ell(x, y, 20, 5, 1); g.ell(x + 10, y - 5, 12, 6, 1); }
    const hb = 206 - ky * .55; for (let x = 0; x < W; x += 2) { const h = 22 + 12 * Math.sin(x * .021) + 7 * Math.sin(x * .05 + 2); g.rect(x, hb - h, 2, 260, 5); g.raster(x, hb - h + 4, 2, 9, 5, 13, .3); } for (let i = 0; i < 9; i++) laubbaum(i * 41 + 8, hb + 6, 34 + i * 17 % 14);
    const tb = wasser - 84; g.rect(0, tb - 4, W, 90, 11); publikum(0, tb, W, 6, 0, this.t, this.phase === 'wertung' && this.punkte > 45 ? 1 : 0, 3); banden(tb + 56, 40, 16); g.rect(0, tb + 72, W, 14, 15); g.raster(0, tb + 80, W, 6, 15, 12, .5);
    // Turm
    const tx = 74; for (const x of [-46, -14]) g.mrect(tx + x, Y(0) + 6, 8, 400, 12); g.mrect(tx - 38, Y(0) + 6, 24, 400, 11); for (let y = 0; y < 22; y++) g.mrect(tx - 38, Y(0) + 14 + y * 14, 24, 2, 15);
    for (const { m, y, l } of BRETTER) { g.mrect(tx - 58, Y(y) + 2, 78 - l, 8, 1); g.mrect(tx - 58, Y(y) + 10, 78 - l, 3, 12); if (y) g.text(m === 5 ? '5' : '7,5', tx - 52, Y(y) + 2, 6); g.mrect(tx - 58, Y(y) - 22, 3, 24, 7); g.mrect(tx - 58, Y(y) - 22, 40, 2, 7); } g.text('10', tx - 54, Y(0) + 2, 2);
    // Becken
    g.rect(0, wasser, W, H, 14); for (let y = 0; y < 90; y++) { const yy = wasser + y; if (yy < H) { const v = Math.sin(y * .9 + this.t * 2) * 6; if (y % 5 === 2) for (let x = -10; x < W; x += 34) g.rect(x + v + (y * 13 % 34), yy, 12, 1, 3); } } g.rect(0, wasser, W, 2, 1); g.raster(0, wasser + 2, W, 5, 14, 3, .6); g.raster(0, wasser + 46, W, 60, 14, 6, .5);
    this.springer(tx, Y, wasser);
    for (const s of this.spritz) if (s.y < 4) g.mrect(this.ex + s.x, wasser + s.y, 3, 3, (s.x * 7 | 0) & 1 ? 1 : 3);
    g.kopf('SPRUNG ' + this.nr + '/3', '', komma(this.summe) + ' P');
    if ((this.phase === 'hoehe' || this.phase === 'richtung') && this.pt > 0) { // steht still in der Anleitung: dort ohne Tafel
      const erst = this.phase === 'hoehe'; g.rect(170, 34, 142, 82, 0); g.rahmen(170, 34, 142, 82, 3); g.hoch(erst ? 'WIE HOCH?' : 'WIE SPRINGEN?', 241, 40, 1, { m: 'm' });
      if (erst) g.hoch('WEITER UNTEN ZÄHLT JEDER SALTO MEHR', 160, 214, 7, { m: 'm', bg: 0 });
      if (erst) BRETTER.forEach((b, i) => { const an = i === this.brett, y = 60 + i * 18; if (an) g.rect(176, y - 1, 130, 17, 2); g.hoch(zahl(b.m) + ' METER', 241, y, an ? 7 : 15, { m: 'm' }); });
      else { g.hoch('VORWÄRTS', 246, 64, 7, { m: 'm' }); g.poly([196, 66, 196, 78, 188, 72], 7); g.hoch('RÜCKWÄRTS', 236, 88, 7, { m: 'm' }); g.poly([286, 90, 286, 102, 294, 96], 7); }
    }
    if (this.phase === 'warten') {
      hinweis('TIPPEN: ABSPRUNG', this.t, 214); g.rect(196, 34, 112, 18, 0); g.rect(200, 38, 104, 10, 11); g.rect(280, 38, 24, 10, 5); g.rect(200 + 104 * this.balken - 3, 35, 6, 16, 1); g.hoch('KRAFT', 192, 35, 1, { m: 'r', bg: 0 });
    }
    if (this.phase === 'luft') { if (this.hs > 0) g.gross(komma(Math.floor(this.w / 180) / 2) + ' SALTI', 312, 34, 1, { m: 'r', sch: 0 }); if (this.dreh > .4) g.gross(komma(Math.floor(this.dreh * 2 + .1) / 2) + ' SCHR.', 312, 54, 7, { m: 'r', sch: 0 }); if (this.hs > 1 && this.dreh >= .95) g.gross('KOMBI!', 312, 74, 13, { m: 'r', sch: 0 }); if (this.y > 6.6 && this.hock > .4 && (this.t * 9 | 0) & 1) g.gross('LOSLASSEN!', 200, 90, 7, { m: 'm', bg: 2 }); }
    if (this.phase === 'wertung') {
      g.rect(20, 28, 280, 106, 0); g.rahmen(20, 28, 280, 106, 3); const t = (this.rueck ? 'RÜCKWÄRTS: ' : '') + ((this.salti || this.schr) ? [this.salti ? zahl(this.salti) + (this.salti > 1 ? ' SALTI' : ' SALTO') : '', this.schr ? zahl(this.schr) + ' SCHR.' : ''].filter(Boolean).join(' + ') : 'STRECKSPRUNG');
      g.hoch(t, 160, 33, 1, { m: 'm' }); g.hoch('AUS ' + zahl(BRETTER[this.brett].m) + ' M, SCHWIERIGKEIT ' + komma(this.schwer), 160, 51, 3, { m: 'm' }); g.hoch(this.kombi ? 'TRICKKOMBI: +' + komma(this.kombi) : 'KEINE TRICKKOMBI', 160, 69, this.kombi ? 13 : 12, { m: 'm' }); g.gross(komma(this.punkte) + ' PUNKTE', 160, 90, 7, { m: 'm' });
      g.hoch(this.abw < 9 ? 'EINGETAUCHT WIE EINE NADEL' : this.abw < 26 ? 'LEICHT SCHRÄG EINGETAUCHT' : this.abw < 62 ? 'SCHIEF EINGETAUCHT' : 'BAUCHKLATSCHER!', 160, 113, 15, { m: 'm' }); g.rect(0, 186, W, 54, 15); g.rect(0, 186, W, 2, 1); g.raster(0, 200, W, 40, 15, 12, .3); tafeln(this.noten.map(n => komma(n)), this.pt, 158);
    }
  }
  springer(tx, Y, wasser) {
    const f = this.k.farben, h = 46, o = { hemd: 10, bein: f.hemd === 10 ? 2 : f.hemd, wade: 10, umriss: 0, haar: 9, schuh: 10 };
    const seite = this.rueck ? -1 : 1; // rueckwaerts: Ruecken zum Wasser, die Drehung laeuft am Bildschirm gleich herum
    if (this.phase === 'hoehe' || this.phase === 'richtung') { const auf = this.phase === 'richtung' && (this.pt * 1.1 | 0) & 1 ? -1 : 1; g.figur(tx + 12 + this.x * S, Y(this.y) + 2 - h * .5 - 1, h, { rumpf: 2, av: 8, uv: 12, ah: -4, uh: 4, sv: 2, wv: -2, sh: -2, wh: -4 }, { ...o, f: auf }); return; }
    if (this.phase === 'warten') { const b = Math.sin(this.pt * 3.1) * 2; g.figur(tx + 12 + this.x * S, Y(this.y) + 2 - h * .5 - 1, h, { rumpf: 2, av: 6 + this.balken * 160, uv: 10 + this.balken * 168, ah: 6 + this.balken * 160, uh: 10 + this.balken * 168, sv: 2 + b, wv: -2 - b, sh: -2, wh: -4 }, { ...o, f: seite }); return; }
    const X = tx + 16 + this.x * S; this.ex = X; if (this.phase === 'luft') {
      const p = g.mische({ rumpf: 0, kopf: 0, sv: 2, wv: 0, sh: -2, wh: 0, av: 172, uv: 178, ah: 172, uh: 178, fuss: -70 }, { rumpf: 42, kopf: 30, sv: 118, wv: -18, sh: 112, wh: -22, av: 62, uv: 40, ah: 62, uh: 40 }, this.hock), c = Math.cos(this.dreh * Math.PI * 2);
      g.figur(X, Y(this.y) + 2 - h * .45 * (this.pt < .2 ? 1 : 1), h, { ...p, fuss: -70 * (1 - this.hock) }, { ...o, rot: this.w, eng: seite * (Math.abs(c) < .3 ? .3 * Math.sign(c || 1) : c) }); return; }
    const u = this.tauch * 26; if (this.phase === 'wasser' && this.pt < .5) { const yy = wasser + 6 + this.pt * 70; for (let i = 0; i < 12; i++) g.mrect(X - 8 + i * 13 % 18, wasser + 4 + (i * 11 + this.pt * 60) % 30, 2, 2, 1); if (this.pt < .16) g.figur(X, wasser - 16 + this.pt * 180, h * .8, { av: 172, uv: 178, ah: 172, uh: 178, sv: 0, wv: 0, sh: 0, wh: 0 }, { ...o, rot: this.w }), g.rect(X - 40, wasser + 2, 80, 60, 14); }
    if (this.phase === 'wertung' && this.pt > .4) { const b = Math.sin(this.t * 4) * 1.5, y = wasser + 6 + b; g.ell(X + 26, y, 8, 8, 0); g.ell(X + 26, y, 6, 6, 10); g.ell(X + 25, y - 4, 7, 4, 9); g.rect(X + 8, y + 5, 36, 8, 14); g.rect(X + 12, y + 5, 28, 1, 1); }
  }
}
export default {
  id: 'turmsprung', name: 'TURMSPRINGEN', kurz: 'TURMSPRUNG', gruppe: 1, rand: 14, besser: 1, wert: v => komma(v) + ' P', medaillen: [305, 240, 145],
  tasten: ['SALTO', 'SCHRAUBE'],
  hilfe: ['Höhe wählen, dann vorwärts oder rückwärts.', 'Links halten: Salto. Rechts halten: Schraube. Beides im selben Sprung zählt extra.', 'Rechtzeitig loslassen und senkrecht eintauchen.'],
  neu: k => new Turm(k)
};
