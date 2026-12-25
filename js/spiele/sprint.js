import * as g from '../gfx.js';
import { FX, summ } from '../ton.js';
import { rng, klemm } from '../zufall.js';
import { Grund, komma, hinweis, publikum, banden } from './teile.js';
const { W, H } = g, S = 13, H0 = 52;

class Lauf extends Grund {
  constructor(k) { super(k); this.lauf = 1; this.beste = null; this.fehl = 0; this.straf = 0; this.neu(); }
  neu() {
    const r = rng(this.k.seed + this.lauf * 31); this.r = r; this.x = 0; this.v = 0; this.ph = 0; this.letzte = 0; this.zeit = 0; this.taps = 0; this.stolper = 0;
    this.spur = []; this.warte = r.zw(1.3, 3); this.gv = 0; this.gx = 0; this.gph = 0; this.gz = null; this.schnitt = r.zw(10.6, 11.4);
    this.zu('warten'); this.k.tasten('LINKS', 'RECHTS');
  }
  schritt(dt, e) {
    this.t += dt; this.pt += dt; const tipp = e.lp || e.rp;
    if (this.phase === 'warten') { if (tipp && this.pt > .3) this.zu('plaetze'); }
    else if (this.phase === 'plaetze' || this.phase === 'fertig') {
      if (tipp && this.pt > .25 && this.fehl < 3) { // Fruehstart; nach dem dritten geht es trotzdem los, sonst haengen Kinder fest
        FX.falsch(); summ(80); this.fehl++; if (this.fehl > 1) this.straf += .5; this.zu('fehlstart'); return;
      }
      if (this.phase === 'plaetze' && this.pt > 1.2) { this.zu('fertig'); FX.piep(0); }
      if (this.phase === 'fertig' && this.pt > this.warte) { this.zu('lauf'); FX.schuss(); summ(40); this.k.tasten('LINKS', 'RECHTS'); }
    } else if (this.phase === 'fehlstart') { if (this.pt > 1.8) { this.warte = this.r.zw(1.2, 3); this.zu('plaetze'); } }
    else if (this.phase === 'lauf' || this.phase === 'aus') {
      if (this.phase === 'lauf') {
        this.zeit += dt;
        const tap = (n) => { this.taps++; if (this.letzte !== n) { this.v += .092 * (14.2 - this.v); FX.tritt(n === 1); } else { this.v *= .985; } this.letzte = n; };
        if (e.lp) tap(1); if (e.rp) tap(2);
        this.v -= .22 * this.v * dt; if (this.spur.length <= this.zeit * 10) this.spur.push(this.x);
      } else this.v = Math.max(0, this.v - 5.5 * dt);
      this.x += this.v * dt; this.ph += this.v * dt / 4.1;
      // Gegner: gespeicherter Lauf oder der Nachbar
      if (this.k.geist) { const i = this.zeit * 10, a = this.k.geist.spur, j = Math.min(a.length - 1, i | 0), n = a[Math.min(a.length - 1, j + 1)]; const gx = j >= a.length - 1 ? a[a.length - 1] + (i - j) * .9 : a[j] + (n - a[j]) * (i - j); this.gph += Math.max(0, gx - this.gx) / 4.1; this.gx = gx; }
      else { const ziel = 100 / (this.schnitt - .95); if (this.phase === 'lauf' && this.zeit > .17) this.gv += (ziel - this.gv) * 1.05 * dt; if (this.gx > 100) this.gv = Math.max(0, this.gv - 5 * dt); this.gx += this.gv * dt; this.gph += this.gv * dt / 4.1; }
      if (this.phase === 'lauf' && this.x >= 100) {
        const u = (this.x - 100) / this.v; this.spur.push(100); this.zeitEnd = Math.round((this.zeit - u + this.straf) * 100) / 100;
        if (!this.beste || this.zeitEnd < this.beste) { this.beste = this.zeitEnd; this.spurBeste = this.spur; }
        this.sieg = this.gx < 100; FX.jubel(this.sieg ? 1 : .5); summ([40, 40, 80]); this.zu('aus');
      }
      if (this.phase === 'aus' && this.pt > 2 && (tipp && this.pt > 2.4 || this.pt > 6)) {
        if (this.lauf < 2) { this.lauf++; this.straf = 0; this.fehl = 0; this.neu(); } else { this.ende(this.beste, komma(this.beste, 2) + ' S'); this.ergebnis.spur = this.spurBeste; }
      }
    }
  }
  malen() {
    const v = Math.max(-60, this.x * S - 110 - Math.min(30, this.v * 3));
    g.himmel(0, 78, [14, 14, 3, 13]);
    // Dach und Raenge
    g.rect(0, 24, W, 6, 11); g.rect(0, 30, W, 3, 12); for (let i = 0; i < 6; i++) g.mrect(((i * 74 - v * .35) % 444 + 444) % 444 - 40, 30, 4, 40, 12);
    g.rect(0, 58, W, 62, 11); publikum(0, 60, W, 6, v * .55, this.t, this.phase === 'lauf' ? .5 : this.phase === 'aus' ? 1 : 0);
    banden(114, v * .8, 16);
    g.rect(0, 130, W, 12, 5); g.raster(0, 136, W, 6, 5, 13, .25);
    // Bahnen
    g.rect(0, 142, W, 98, 2); g.raster(0, 142, W, 98, 2, 8, .3);
    for (const y of [142, 178, 216]) g.rect(0, y, W, 2, 1);
    g.rect(0, 226, W, 14, 5); g.raster(0, 226, W, 14, 5, 13, .3);
    for (let m = 0; m <= 100; m += 10) { const x = m * S - v; if (x < -40 || x > W + 40) continue;
      if (m === 0) g.poly([x, 142, x + 5, 142, x - 11, 226, x - 16, 226], 1);
      else if (m === 100) { for (let j = 0; j < 10; j++) for (let i = 0; i < 3; i++) g.mrect(x + i * 6 - j * 1.6, 142 + j * 8.4, 6, 8.4, (i + j) & 1 ? 0 : 1); g.mrect(x + 18, 40, 4, 104, 15); g.mrect(x - 2, 34, 90, 24, 0); g.gross('ZIEL', x + 44, 38, 7, { m: 'm' }); }
      else { g.poly([x, 142, x + 2, 142, x - 14, 226, x - 16, 226], 10); g.hoch(m, x - 8, 222, 1, { m: 'm', bg: 6 }); }
    }
    const bereit = this.phase === 'warten' || this.phase === 'plaetze' || this.phase === 'fehlstart', hoch = this.phase === 'fertig';
    const laeufer = (x, y, ph, v_, o, gewinn) => {
      const sx = x * S - v; g.raster(sx - 16, y - 2, 34, 4, -1, 0, .5);
      if (bereit || hoch) { g.mrect(sx - 26, y - 10, 6, 10, 0); g.mrect(sx - 13, y - 8, 6, 8, 0);
        g.figur(sx - 10, y - (hoch ? 31 : 21), H0, hoch ? { rumpf: 104, kopf: -30, sv: 48, wv: -48, sh: 0, wh: -52, av: 12, uv: 12, ah: 4, uh: 4, fuss: -40 } : { rumpf: 72, kopf: -10, sv: 78, wv: -48, sh: 8, wh: -78, av: 12, uv: 12, ah: 2, uh: 2, fuss: -30 }, o); return; }
      const k = klemm(v_ / 9, 0, 1), p = g.lauf(ph, k);
      if (v_ < .4 && this.phase === 'aus') { const w = Math.sin(this.t * 10) * 8; g.figur(sx, y - H0 * .5, H0, gewinn ? { av: 165 + w, uv: 175, ah: 170 - w, uh: 180 } : { rumpf: 46, kopf: 10, sv: 10, wv: -14, sh: 0, wh: -20, av: 0, uv: 24, ah: -4, uh: 20 }, o); return; }
      const start = klemm(1 - x / 14, 0, 1); p.rumpf += start * 34; p.kopf -= start * 20;
      g.figur(sx, y - H0 * .47 - Math.abs(Math.sin(ph * Math.PI * 2)) * 4 * k, H0, p, o);
    };
    const f = this.k.farben, gf = this.k.geist?.farben;
    laeufer(this.gx, 176, this.gph, this.k.geist ? 9 * (this.gx < 100) : this.gv, gf ? { hemd: gf.hemd, bein: gf.hemd2, umriss: 0, haar: 0, schuh: 7 } : { hemd: 12, bein: 0, umriss: 0, haar: 15, schuh: 1 }, this.sieg === false);
    laeufer(this.x, 214, this.ph, this.v, { hemd: f.hemd, bein: f.hemd2, umriss: 0, haar: 9, schuh: 1 }, this.sieg);
    g.kopf('LAUF ' + this.lauf + '/2', komma(this.phase === 'aus' ? this.zeitEnd : this.zeit, 2), komma(this.v * 3.6, 0) + ' KM/H');
    if (this.phase === 'warten') { hinweis('TIPPEN: AUF DIE PLÄTZE', this.t, 190); if (this.lauf === 1) g.hoch('BAHN 1: ' + (this.k.geist ? this.k.geist.name : 'DER NACHBAR'), 160, 32, 1, { m: 'm', bg: 0 }); }
    if (this.phase === 'plaetze') g.gross('AUF DIE PLÄTZE', 160, 82, 7, { m: 'm', bg: 0 });
    if (this.phase === 'fertig') g.gross('FERTIG …', 160, 82, 7, { m: 'm', bg: 0 });
    if (this.phase === 'lauf' && this.pt < .7) g.gross('LOS!', 160, 74, 7, { m: 'm', bg: 2, sx: 4, sy: 4 });
    if (this.phase === 'fehlstart') { g.gross('FEHLSTART!', 160, 74, 1, { m: 'm', bg: 2 }); g.hoch(this.fehl > 1 ? 'PLUS 0,5 SEKUNDEN' : 'ERST BEIM SCHUSS TIPPEN', 160, 96, 7, { m: 'm', bg: 0 }); }
    if (this.phase === 'aus') { g.gross(komma(this.zeitEnd, 2), 160, 66, 7, { m: 'm', bg: 0, sx: 4, sy: 4 }); if (this.pt > 1) g.hoch(this.lauf === 2 ? 'BESTE ZEIT: ' + komma(this.beste, 2) : (this.sieg ? 'GEWONNEN! ' : '') + 'DER BESSERE LAUF ZÄHLT', 160, 102, 1, { m: 'm', bg: 0 }); }
  }
}
export default {
  id: 'sprint', name: '100-METER-LAUF', kurz: '100 METER', gruppe: 1, rand: 5, besser: -1, wert: v => komma(v, 2) + ' S', medaillen: [10.1, 10.9, 12],
  tasten: ['LINKS', 'RECHTS'],
  hilfe: ['Links und rechts abwechselnd tippen, so schnell du kannst.', 'Zweimal dieselbe Taste bremst.', 'Erst beim Startschuss loslegen.'],
  neu: k => new Lauf(k)
};
