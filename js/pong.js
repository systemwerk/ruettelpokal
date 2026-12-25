// DAUMENDUELL: zwei Spieler an einem Handy. Es liegt hochkant zwischen beiden,
// jeder schiebt seinen Schlaeger mit dem Daumen im Streifen an seinem Ende.
// Eigener Bildspeicher (240x320, hochkant) und eigene Zeichenflaeche: der
// gemeinsame Puffer aus gfx.js wird weder gelesen noch beschrieben.
import { PAL } from './gfx.js';
import { BITS, norm } from './font.js';
import { rng, klemm } from './zufall.js';
import { flagge } from './flagge.js';
import { FX, klang, starten, spielHymne, musikStop, musikName, summ } from './ton.js';

export const NAME = 'DAUMENDUELL';
export const HILFE = 'Handy hochkant zwischen euch legen. Jeder schiebt seinen Schläger mit dem Daumen im Streifen an seinem Ende. Wer beim Treffen rüttelt, schlägt schärfer – Sieg bei 7.';

// ---------- Regeln und Physik (ohne Browser lauffaehig) ----------
export const FW = 240, FH = 320, ZIEL = 7, DT = 1 / 120;
export const RAND = 2, BR = 3, SB = 44, SD = 6, SY = [FH - 22, 22];
export const T0 = 170, TPLUS = 1.05, TMAX = 380, WMAX = 55 * Math.PI / 180;
export const RV = 200, RFAKT = 1.3;         // Ruettelschlag: Schlaeger schneller als RV beim Treffen
const VMAX = 1200, VTASTE = 280, SUB = 1.5; // SUB: laengster Weg des Balls je Teilschritt
const XMIN = RAND + SB / 2, XMAX = FW - RAND - SB / 2;

// Spieler 0 sitzt unten, Spieler 1 oben. Phasen: warten, aufschlag, spiel, punkt, ende.
export function neu(seed = 1, bis = ZIEL) {
  const r = rng(seed);
  return { r, bis, phase: 'warten', pt: 0, stand: [0, 0], auf: r() < .5 ? 0 : 1, sieger: -1, letzter: -1,
    tempo: T0, treffer: 0, ruettel: false, ball: { x: FW / 2, y: FH / 2, vx: 0, vy: 0 },
    s: [{ x: FW / 2, v: 0 }, { x: FW / 2, v: 0 }], ereignisse: [] };
}
export function los(z) { if (z.phase === 'warten') { z.phase = 'aufschlag'; z.pt = 0; } }

function punkt(z, wer) {
  z.stand[wer]++; z.letzter = wer; z.auf = 1 - wer; z.pt = 0; z.ball.vx = z.ball.vy = 0; z.ruettel = false;
  if (z.stand[wer] >= z.bis) { z.phase = 'ende'; z.sieger = wer; z.ereignisse.push(['ende', wer]); }
  else { z.phase = 'punkt'; z.ereignisse.push(['punkt', wer]); }
}
// Ein fester Schritt. ein: je Spieler {ziel: x oder null, richt: -1|0|1}. Ereignisse sammeln sich in z.ereignisse.
export function schritt(z, dt, ein) {
  for (let i = 0; i < 2; i++) {
    const s = z.s[i], e = ein && ein[i] || {}, alt = s.x;
    if (e.richt) s.x += e.richt * VTASTE * dt;
    else if (e.ziel != null) s.x += klemm(e.ziel - s.x, -VMAX * dt, VMAX * dt);
    s.x = klemm(s.x, XMIN, XMAX);
    s.v += ((s.x - alt) / dt - s.v) * Math.min(1, dt / .06);
  }
  z.pt += dt;
  const b = z.ball;
  if (z.phase === 'punkt') {
    if (z.pt >= 1) { z.phase = 'aufschlag'; z.pt = 0; z.tempo = T0; z.treffer = 0; }
  } else if (z.phase === 'aufschlag') {
    const i = z.auf, ri = i === 0 ? -1 : 1; // Ball klebt am Schlaeger, dann zum Gegner
    b.x = z.s[i].x; b.y = SY[i] + ri * (SD / 2 + BR + 1);
    if (z.pt >= 1.1) {
      const w = z.r.zw(-.42, .42);
      b.vx = Math.sin(w) * z.tempo; b.vy = ri * Math.cos(w) * z.tempo;
      z.phase = 'spiel'; z.pt = 0; z.ereignisse.push(['aufschlag', i]);
    }
  } else if (z.phase === 'spiel') {
    // Teilschritte: der Ball rueckt nie weiter als SUB, kann also nichts ueberspringen
    const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / SUB)), h = dt / n;
    for (let k = 0; k < n && z.phase === 'spiel'; k++) {
      b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < RAND + BR) { b.x = 2 * (RAND + BR) - b.x; b.vx = Math.abs(b.vx); z.ereignisse.push(['wand']); }
      else if (b.x > FW - RAND - BR) { b.x = 2 * (FW - RAND - BR) - b.x; b.vx = -Math.abs(b.vx); z.ereignisse.push(['wand']); }
      for (let i = 0; i < 2; i++) {
        const ri = i === 0 ? 1 : -1, s = z.s[i]; // ri: Flugrichtung auf diesen Schlaeger zu
        if (b.vy * ri <= 0) continue;
        const vorn = SY[i] - ri * SD / 2, hinten = SY[i] + ri * SD / 2;
        if ((b.y + ri * BR - vorn) * ri < 0 || (b.y - hinten) * ri > 0 || Math.abs(b.x - s.x) > SB / 2 + BR) continue;
        const rel = klemm((b.x - s.x) / (SB / 2 + BR), -1, 1); // Auftreffpunkt bestimmt den Winkel
        z.treffer++; z.tempo = Math.min(TMAX, z.tempo * TPLUS); z.ruettel = Math.abs(s.v) > RV;
        const v = z.tempo * (z.ruettel ? RFAKT : 1);
        b.vx = Math.sin(rel * WMAX) * v; b.vy = -ri * Math.cos(rel * WMAX) * v; b.y = vorn - ri * BR;
        z.ereignisse.push([z.ruettel ? 'ruettel' : 'schlag', i]);
      }
      if (b.y > FH + BR) punkt(z, 1); else if (b.y < -BR) punkt(z, 0);
    }
  }
}

// ---------- Bild: eigener Speicher ----------
export const puffer = new Uint8Array(FW * FH);
const SF = [3, 7]; // Tuerkis unten (voller Schlaeger), Gelb oben (hohler Schlaeger)
const UML = { Ä: 'A', Ö: 'O', Ü: 'U' };
// dreh: um die Feldmitte gedreht, also lesbar fuer den Spieler oben
function rk(x, y, w, h, c, dreh) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (dreh) { x = FW - x - w; y = FH - y - h; }
  const x0 = Math.max(0, x), x1 = Math.min(FW, x + w), y0 = Math.max(0, y), y1 = Math.min(FH, y + h);
  if (x1 > x0) for (let j = y0; j < y1; j++) puffer.fill(c, j * FW + x0, j * FW + x1);
}
function schrift(s, x, y, c, o = {}) {
  s = norm(s); const sx = o.sx || 1, sy = o.sy || sx, br = s.length * 8 * sx;
  if (o.m === 'm') x -= br / 2;
  x = Math.round(x); y = Math.round(y);
  if (o.bg !== undefined) rk(x - 2, y - 2, br + 3, 8 * sy + 4, o.bg, o.dreh);
  for (const ch of s) {
    const um = UML[ch], zb = BITS[um || ch] || BITS['?'];
    if (um) for (const i of [1, 5]) rk(x + i * sx, y - 2 * sy, 2 * sx, sy, c, o.dreh);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (zb[j] & (128 >> i)) rk(x + i * sx, y + j * sy, sx, sy, c, o.dreh);
    x += 8 * sx;
  }
}
// Text, der an der Stelle (Mitte xm, Oberkante y) auf dem Kopf steht
const kopfueber = (s, xm, y, c, sy = 1) => schrift(s, FW - xm, FH - y - 8 * sy, c, { m: 'm', sy, dreh: true });
function rahmen(x, y, w, h, c, d = 2) { rk(x, y, w, d, c); rk(x, y + h - d, w, d, c); rk(x, y, d, h, c); rk(x + w - d, y, d, h, c); }
export const KNOPF = { weiter: [14, 136, 102, 48], abbruch: [124, 136, 102, 48] }; // Feldpunkte

function haelfte(z, ui, i) { // alles aus Sicht von Spieler i, fuer i = 1 gedreht
  const d = i === 1, f = SF[i], name = ui.namen[i], t = ui.t;
  const an = ui.ruhig || (t * 3 | 0) % 2 === 0; // Blinken; bei „weniger Bewegung“ steht der Text still
  rk(0, FH - 4, FW, 2, f, d);
  if (i === 1) for (let x = 0; x < FW; x += 8) rk(x, FH - 4, 4, 2, 0, d); // obere Linie gestrichelt
  // eigener Stand gross, der des Gegners klein dahinter
  schrift(String(z.stand[i]), 84, 184, 12, { sx: 4, dreh: d });
  schrift(':', 119, 200, 11, { sx: 2, dreh: d });
  schrift(String(z.stand[1 - i]), 138, 200, 11, { sx: 2, dreh: d });
  const n = norm(name), br = 30 + n.length * 8, x0 = Math.round(FW / 2 - br / 2), fl = flagge(name).z;
  rk(x0 - 1, 229, 26, 18, 11, d);
  for (let j = 0; j < 8; j++) for (let k = 0; k < 12; k++) rk(x0 + k * 2, 230 + j * 2, 2, 2, fl[j][k], d);
  schrift(n, x0 + 30, 234, f, { dreh: d });
  let zeile = '', klein = '', fz = 1;
  if (z.phase === 'warten') {
    if (ui.bereit[i]) { zeile = 'BEREIT'; fz = 13; }
    else if (an) { zeile = ui.tasten ? (i === 0 ? 'TASTEN A UND D' : 'TASTEN ← UND →') : 'DAUMEN AUFLEGEN'; klein = ui.tasten ? '' : '↓  ↓  ↓'; fz = 1; }
  } else if (z.phase === 'aufschlag' && z.auf === i && an) { zeile = 'AUFSCHLAG'; fz = 15; }
  else if (z.phase === 'punkt' && z.letzter === i) { zeile = 'PUNKT!'; fz = 13; }
  else if (z.phase === 'spiel' && ui.ruettelBis[i] > t) { zeile = 'RÜTTELSCHLAG!'; fz = 7; }
  else if (z.phase === 'ende') {
    if (z.sieger === i) { schrift('SIEG!', FW / 2, 254, 7, { sx: 2, m: 'm', dreh: d }); }
    else { zeile = z.stand[1 - i] - z.stand[i] === 1 ? 'KNAPP DANEBEN' : 'NÄCHSTES MAL'; fz = 15; }
    if (z.pt > 1.5 && an) klein = 'TIPPEN = WEITER';
  }
  if (ui.pause) return; // dort steht dann „PAUSE“
  if (zeile) schrift(zeile, FW / 2, 256, fz, { sy: 2, m: 'm', dreh: d });
  if (klein) schrift(klein, FW / 2, 278, 12, { m: 'm', dreh: d });
}
export function malen(z, ui) {
  puffer.fill(0);
  rk(0, 0, RAND, FH, 12); rk(FW - RAND, 0, RAND, FH, 12);
  for (let x = 6; x < FW - 6; x += 12) if (Math.abs(x + 3 - FW / 2) > 18) rk(x, FH / 2 - 1, 6, 2, 11);
  // Mittelkreis mit Pausenzeichen: dort liegt die Pausentaste
  for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const q = i * i + j * j; if (q <= 196 && q >= 150) puffer[(FH / 2 + j) * FW + FW / 2 + i] = 11; }
  rk(FW / 2 - 5, FH / 2 - 6, 3, 12, 12); rk(FW / 2 + 2, FH / 2 - 6, 3, 12, 12);
  haelfte(z, ui, 0); haelfte(z, ui, 1);
  // Schlaeger zuletzt und in echter Lage (nicht gedreht)
  for (let i = 0; i < 2; i++) {
    const x = Math.round(z.s[i].x - SB / 2), y = SY[i] - SD / 2;
    rk(x, y, SB, SD, SF[i]);
    if (i === 1) rk(x + 2, y + 2, SB - 4, SD - 4, 0);
  }
  if (z.phase === 'spiel' || z.phase === 'aufschlag') {
    const b = z.ball, f = z.ruettel ? 7 : 1;
    if (z.ruettel && !ui.ruhig) ui.spur.forEach((p, k) => rk(p[0] - 2, p[1] - 2, 4, 4, k < 2 ? 8 : 10));
    rk(b.x - BR, b.y - BR, 2 * BR, 2 * BR, f);
  }
  if (ui.pause) {
    for (let j = 0; j < FH; j++) for (let i = j & 1; i < FW; i += 2) puffer[j * FW + i] = 0;
    schrift('PAUSE', FW / 2, 256, 1, { sx: 2, m: 'm', bg: 0 }); schrift('PAUSE', FW / 2, 256, 1, { sx: 2, m: 'm', bg: 0, dreh: true });
    for (const [k, txt, f] of [['weiter', '▶ WEITER', 13], ['abbruch', '× ABBRUCH', 10]]) {
      const [x, y, w, h] = KNOPF[k];
      rk(x, y, w, h, 0); rahmen(x, y, w, h, f); rk(x + 2, y + h / 2 - 1, w - 4, 2, 11);
      schrift(txt, x + w / 2, y + h - 16, f, { m: 'm' }); kopfueber(txt, x + w / 2, y + 8, f);
    }
  }
}

// ---------- Partie im Browser ----------
const CSS = `
.dd-wurzel{position:fixed;inset:0;z-index:1000;background:#000;display:flex;flex-direction:column;align-items:center;
 box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) max(0px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(0px,env(safe-area-inset-left));
 touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:hidden}
.dd-zone{flex:1 1 0;min-height:0;align-self:stretch;margin:6px 10px;box-sizing:border-box;border:3px solid;opacity:.8}
.dd-zone0{border-color:${PAL[3]};background:repeating-linear-gradient(135deg,${PAL[3]} 0 6px,#000 6px 18px)}
.dd-zone1{border-color:${PAL[7]};border-style:dashed;background:radial-gradient(${PAL[7]} 3px,#000 3.5px) 0 0/18px 18px}
.dd-buehne{position:relative;flex:0 0 auto}
.dd-buehne canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
.dd-buehne button{position:absolute;margin:0;padding:0;border:0;background:transparent;color:transparent;font-size:0;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
.dd-buehne button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.dd-pause{left:50%;top:50%;width:max(48px,12.5%);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%}`;

export async function spielePong({ eltern, namen = ['LINKS', 'RECHTS'], seed = (Date.now() ^ Math.random() * 1e9) >>> 0, bis = ZIEL, schau } = {}) {
  return new Promise(fertig => {
    eltern = eltern || document.body;
    const z = neu(seed, bis), ende = new AbortController(), sig = { signal: ende.signal };
    const mq = q => { try { return matchMedia(q).matches; } catch { return false; } };
    const ui = { namen: [String(namen[0] ?? 'A'), String(namen[1] ?? 'B')], t: 0, bereit: [false, false], pause: false,
      ruhig: mq('(prefers-reduced-motion: reduce)'), tasten: !mq('(pointer: coarse)'), ruettelBis: [0, 0], spur: [], t0pause: 0 };
    const el = (tag, kl, vater) => { const e = document.createElement(tag); e.className = kl; vater.appendChild(e); return e; };
    const wurzel = el('div', 'dd-wurzel', eltern); wurzel.setAttribute('role', 'application'); wurzel.setAttribute('aria-label', NAME);
    el('style', '', wurzel).textContent = CSS;
    el('div', 'dd-zone dd-zone1', wurzel);
    const buehne = el('div', 'dd-buehne', wurzel), cv = el('canvas', '', buehne);
    el('div', 'dd-zone dd-zone0', wurzel);
    // Tasten reagieren auf den Finger selbst: liegen beide Daumen auf, schickt der Browser fuer einen
    // dritten Finger kein „click“. Pause greift beim Aufsetzen, die Tasten im Pausenbild erst beim Loslassen.
    const knopf = (kl, name, tun, sofort) => {
      const b = el('button', kl, buehne); b.type = 'button'; b.setAttribute('aria-label', name); let unten = -1;
      const los_ = () => { FX.taste(); tun(); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); starten(); if (sofort) los_(); else unten = e.pointerId; }, sig);
      b.addEventListener('pointerup', e => { const r = b.getBoundingClientRect(), drin = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (unten === e.pointerId && drin && ui.t0pause + 250 < performance.now()) los_(); unten = -1; }, sig);
      b.addEventListener('pointercancel', () => { unten = -1; }, sig);
      b.addEventListener('click', e => { if (e.detail === 0) los_(); }, sig); // Tastatur und Vorlesehilfen
      return b;
    };
    const bPause = knopf('dd-pause', 'Pause', () => pause(true), true);
    const bWeiter = knopf('', 'Weiter', () => pause(false)), bAbbruch = knopf('', 'Abbruch', () => schluss(null));
    for (const [b, k] of [[bWeiter, 'weiter'], [bAbbruch, 'abbruch']]) {
      const [x, y, w, h] = KNOPF[k];
      Object.assign(b.style, { left: x / FW * 100 + '%', top: y / FH * 100 + '%', width: w / FW * 100 + '%', height: h / FH * 100 + '%', display: 'none' });
    }
    const cx = cv.getContext('2d', { alpha: false }), klein = document.createElement('canvas'); klein.width = FW; klein.height = FH;
    const kx = klein.getContext('2d', { alpha: false }), bild = kx.createImageData(FW, FH), bild32 = new Uint32Array(bild.data.buffer);
    const RGBA = PAL.map(h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; });

    function ordnen() { // Feld so gross wie moeglich, an beiden Enden bleibt ein Daumenstreifen
      const r = wurzel.getBoundingClientRect(), st = getComputedStyle(wurzel), p = k => parseFloat(st[k]) || 0;
      const bw = r.width - p('paddingLeft') - p('paddingRight'), bh = r.height - p('paddingTop') - p('paddingBottom');
      const h = Math.max(60, Math.min(bh - 2 * Math.min(84, bh * .14), bw * FH / FW)), w = h * FW / FH;
      buehne.style.width = w + 'px'; buehne.style.height = h + 'px';
      const k = klemm(Math.ceil(w * (window.devicePixelRatio || 1) / FW - .05), 1, 6);
      if (cv.width !== FW * k) { cv.width = FW * k; cv.height = FH * k; }
    }
    function zeigen() {
      for (let i = 0; i < puffer.length; i++) bild32[i] = RGBA[puffer[i]];
      kx.putImageData(bild, 0, 0); cx.imageSmoothingEnabled = false; cx.drawImage(klein, 0, 0, cv.width, cv.height);
    }
    function pause(an) {
      if (z.phase === 'ende' || ui.pause === an) return;
      ui.pause = an; zuletzt = 0; tast.clear(); if (an) ui.t0pause = performance.now();
      bPause.style.display = an ? 'none' : ''; bWeiter.style.display = bAbbruch.style.display = an ? '' : 'none';
      if (an) bWeiter.focus({ preventScroll: true }); else ui.sperre = .6; // kurz Luft holen, bevor der Ball weiterfliegt
    }
    let raf = 0, zuletzt = 0, rest = 0, hymne = 0, vorbei = false;
    function schluss(erg) {
      if (vorbei) return; vorbei = true;
      cancelAnimationFrame(raf); clearTimeout(hymne); ende.abort();
      if (musikName() === 'hymne' && ui.hymne) musikStop();
      wurzel.remove(); fertig(erg);
    }
    // --- Eingabe: jeder Finger gehoert der Haelfte, in der er aufsetzt ---
    const finger = new Map(), tast = new Set(), ziel = [null, null];
    const feldX = e => { const r = cv.getBoundingClientRect(); return klemm(((e.clientX - r.left) / r.width - .5) * 1.2 * FW + FW / 2, 0, FW); };
    wurzel.addEventListener('pointerdown', e => {
      if (e.target.closest && e.target.closest('button')) return;
      e.preventDefault(); starten();
      if (z.phase === 'ende') { if (z.pt > 1.5) schluss({ sieger: z.sieger, stand: [...z.stand] }); return; }
      if (ui.pause) return;
      const r = cv.getBoundingClientRect(), i = e.clientY > r.top + r.height / 2 ? 0 : 1;
      finger.set(e.pointerId, i); ziel[i] = feldX(e); ui.bereit[i] = true;
      try { wurzel.setPointerCapture(e.pointerId); } catch {}
    }, sig);
    wurzel.addEventListener('pointermove', e => { const i = finger.get(e.pointerId); if (i !== undefined) { e.preventDefault(); ziel[i] = feldX(e); } }, sig);
    for (const n of ['pointerup', 'pointercancel']) wurzel.addEventListener(n, e => finger.delete(e.pointerId), sig);
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'selectstart', 'dblclick', 'wheel'])
      wurzel.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false, signal: ende.signal });
    const TASTE = { KeyA: [0, -1], KeyD: [0, 1], ArrowLeft: [1, -1], ArrowRight: [1, 1] };
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(!ui.pause); return; }
      if (z.phase === 'ende' && z.pt > 1.5 && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); schluss({ sieger: z.sieger, stand: [...z.stand] }); return; }
      const k = TASTE[e.code]; if (!k || ui.pause) return;
      e.preventDefault(); starten(); tast.add(e.code); ui.bereit[k[0]] = true; ui.tasten = true; ziel[k[0]] = null;
    }, sig);
    window.addEventListener('keyup', e => tast.delete(e.code), sig);
    window.addEventListener('blur', () => tast.clear(), sig);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }, sig);
    window.addEventListener('pagehide', () => pause(true), sig);
    window.addEventListener('resize', ordnen, sig);

    function toene() {
      for (const [art, i] of z.ereignisse) {
        if (art === 'wand') klang({ f: 330, d: .03, l: .12, w: .5 });
        else if (art === 'aufschlag') FX.tor();
        else if (art === 'schlag') klang({ f: i ? 587 : 440, d: .05, l: .2, w: .4 });
        else if (art === 'ruettel') { klang({ f: i ? 587 : 440, f2: 1400, d: .12, l: .22, w: .2 }); summ(15); ui.ruettelBis[i] = ui.t + .7; }
        else if (art === 'punkt') { FX.treffer(); summ(40); }
        else if (art === 'ende') { bPause.style.display = 'none'; FX.rekord(); summ([60, 60, 120]); hymne = setTimeout(() => { ui.hymne = true; spielHymne(ui.namen[i]); }, 900); }
      }
      z.ereignisse.length = 0;
    }
    function bildlauf(jetzt) {
      raf = requestAnimationFrame(bildlauf);
      const vergangen = zuletzt ? Math.min(.1, (jetzt - zuletzt) / 1000) : 0; zuletzt = jetzt;
      if (!ui.pause) {
        ui.t += vergangen;
        if (ui.sperre > 0) ui.sperre -= vergangen;
        else {
          if (z.phase === 'warten' && ui.bereit[0] && ui.bereit[1]) { los(z); FX.weiter(); }
          const ein = [0, 1].map(i => ({ ziel: ziel[i], richt: (tast.has(i ? 'ArrowRight' : 'KeyD') ? 1 : 0) - (tast.has(i ? 'ArrowLeft' : 'KeyA') ? 1 : 0) }));
          for (rest += vergangen; rest >= DT; rest -= DT) schritt(z, DT, ein);
          toene();
          if (z.ruettel && z.phase === 'spiel') { ui.spur.push([z.ball.x, z.ball.y]); if (ui.spur.length > 4) ui.spur.shift(); } else ui.spur.length = 0;
          if (z.phase === 'ende' && z.pt > 9) return schluss({ sieger: z.sieger, stand: [...z.stand] });
        }
      }
      malen(z, ui); zeigen(); if (schau) schau(z, ui);
    }
    ordnen(); malen(z, ui); zeigen();
    raf = requestAnimationFrame(bildlauf);
  });
}
