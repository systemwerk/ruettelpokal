// Bilder ausserhalb der Disziplinen: Einschalten, Titel, Ergebnisse, Tabelle, Siegerehrung.
import * as g from './gfx.js';
import { flagge, malFlagge } from './flagge.js';
import { klemm, weich, rng } from './zufall.js';
import { berge, tanne, publikum, flocken } from './spiele/teile.js';
import { SPIELE, GRUPPEN } from './spiele/alle.js';
import { beta } from './stand.js';
const { W, H } = g;
const REGEN = [6, 14, 3, 13, 7, 10, 8, 2, 9]; // Farbfolge der Rasterbalken
const balken = t => y => REGEN[((Math.floor(y / 3 - t * 9) % 18) + 18) % 18 >> 1];
export const advent = (d = new Date()) => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() < 7);

// Startbild im 40-Spalten-Raster: Kopfzeilen, READY., dann tippt sich der Ladebefehl ein.
const zeile = (n, s) => g.text(s, 0, 8 + n * 8, 14), BEFEHL = 'LOAD"POKAL",8,1';
const cursor = (sp, n, t) => { if (t % .7 < .35) g.rect(sp * 8, 8 + n * 8, 8, 8, 14); };
function kopf() { g.cls(6); zeile(1, '   **** RÜTTELPOKAL BASIC V2 ****'); zeile(3, ' 64K RAM SYSTEM  38911 BASIC BYTES FREE'); zeile(5, 'READY.'); }
export function boot(t) {
  kopf(); const n = klemm(Math.floor((t - 1.2) / .11), 0, BEFEHL.length);
  zeile(6, BEFEHL.slice(0, n)); if (n > 0 && n < BEFEHL.length) g.rect(n * 8, 56, 8, 8, 14); else cursor(n, 6, t);
}
export function laden(t) {
  kopf(); zeile(6, BEFEHL); zeile(8, 'SEARCHING FOR POKAL'); if (t > .5) zeile(9, 'LOADING');
  if (t > 1.6) { zeile(10, 'READY.'); zeile(11, 'RUN'.slice(0, Math.floor((t - 1.7) / .1))); }
}
// Der Pokal: ein Joystick steckt im Kelch. neig -1..1
export function pokal(x, y, s, neig, muetze) {
  const P = (a, b) => [x + a * s, y + b * s], pol = (l, ...f) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(...P(l[i], l[i + 1])); g.poly(o, ...f); };
  // Sockel mit Feuerknopf
  pol([-20, 34, 20, 34, 24, 48, -24, 48], 0); pol([-18, 36, 18, 36, 21.5, 46, -21.5, 46], 11); g.ell(...P(-11, 40.5), 5 * s, 3.4 * s, 0); g.ell(...P(-11, 40), 4 * s, 2.5 * s, 2); g.ell(...P(-12, 39.2), 1.6 * s, .8 * s, 10); pol([2, 38, 16, 38, 17, 44, 2, 44], 7); 
  pol([-6, 20, 6, 20, 9, 35, -9, 35], 0); pol([-4, 20, 4, 20, 7, 34, -7, 34], 8); pol([-4, 20, 0, 20, -1, 34, -7, 34], 7);
  // Henkel
  for (const d of [-1, 1]) { const q = [[17, -10], [27, -11], [29, -2], [23, 8], [12, 12]]; for (let i = 0; i < 4; i++) g.glied(...P(d * q[i][0], q[i][1]), ...P(d * q[i + 1][0], q[i + 1][1]), 5.4 * s, 0); for (let i = 0; i < 4; i++) g.glied(...P(d * q[i][0], q[i][1]), ...P(d * q[i + 1][0], q[i + 1][1]), 3 * s, d < 0 ? 7 : 8); }
  // Kelch hinten, Stick, Kelch vorn
  g.ell(...P(0, -16), 21 * s, 5 * s, 0); g.ell(...P(0, -16), 19 * s, 3.6 * s, 9);
  const w = neig * .42, kx = Math.sin(w) * 38, ky = -16 - Math.cos(w) * 36; g.glied(...P(0, -14), ...P(kx * .9, -16 - Math.cos(w) * 30), 8 * s, 0); g.glied(...P(0, -14), ...P(kx * .9, -16 - Math.cos(w) * 30), 4.6 * s, 11); g.glied(...P(-1, -15), ...P(kx * .9 - 1, -16 - Math.cos(w) * 30), 1.4 * s, 12);
  g.ell(...P(kx, ky), 11 * s, 10.4 * s, 0); g.ell(...P(kx, ky), 9.4 * s, 9 * s, 2); g.ell(...P(kx - 1, ky - 1), 7 * s, 6.6 * s, 2, 10, .3); g.ell(...P(kx - 3.4, ky - 3.6), 2.6 * s, 2 * s, 1);
  if (muetze) { const m = (a, b) => [kx + a * Math.cos(w) - b * Math.sin(w), ky + b * Math.cos(w) + a * Math.sin(w)], z = -neig * 5; pol([...m(-10, -5), ...m(10, -5), ...m(12 + z, -14), ...m(17 + z, -20), ...m(4, -21), ...m(-6, -14)], 0); pol([...m(-8, -6), ...m(8, -6), ...m(10 + z, -13), ...m(15 + z, -18), ...m(4, -19), ...m(-5, -13)], 2); g.glied(...P(...m(-9, -5)), ...P(...m(9, -5)), 5.4 * s, 0); g.glied(...P(...m(-9, -5)), ...P(...m(9, -5)), 3.4 * s, 1); g.ell(...P(...m(17 + z, -19)), 4.4 * s, 4 * s, 0); g.ell(...P(...m(17 + z, -19)), 3 * s, 2.8 * s, 1); }
  pol([-20, -16, 20, -16, 17, 4, 9, 18, 4, 21, -4, 21, -9, 18, -17, 4], 0); pol([-18, -14, 18, -14, 15, 3, 8, 16, 3, 19, -3, 19, -8, 16, -15, 3], 7); pol([5, -14, 18, -14, 15, 3, 8, 16, 3, 19], 8); pol([1, -14, 7, -14, 4, 19, 1, 19], 7, 8, .5); pol([-14, -12, -10, -12, -8, 6, -11, 2], 1);
  pol([-20, -17, 20, -17, 19, -12, -19, -12], 0); pol([-18.5, -16, 18.5, -16, 18, -13, -18, -13], 7);
}
const LAUFTEXT = '   WILLKOMMEN BEIM RÜTTELPOKAL!   NEU: ZIMMERSPIELE MIT SIEGEREHRUNG UND MEDAILLENSPIEGEL, AM COMPUTER AUCH ZU ZWEIT GLEICHZEITIG!   SKISPRUNG, BIATHLON, BOB … 100 METER, TURMSPRUNG, KAJAK, SCHWIMMEN … KÜSTE, PASS UND NACHTRENNEN.   HANDY REIHUM WEITERGEBEN, JEDER NAME BEKOMMT SEINE EIGENE FLAGGE UND SEINE EIGENE HYMNE.   LINKS UND RECHTS AM BILD TIPPEN, DANN WACKELT DER POKAL.   WER KEINEN PLATZ AUF DEM SOFA HAT, SPIELT PER LINK MIT.   ';
export function titel(t, neig) {
  g.himmel(0, 176, [0, 6, 6, 4, 10, 7]);
  for (let i = 0; i < 26; i++) { const r = rng(i * 91 + 4); g.rect(r() * W, r() * 80, 1, 1, (t + i * .7) % 5 < .3 ? 12 : 1); }
  berge(168, 62, 210, 31, 4, 1, 6, 62); berge(176, 30, 420, 12, 14, 1, 6, 36);
  // links Winter, rechts Kueste, vorn die Strasse
  g.poly([0, 150, 60, 168, 112, 184, 112, 200, 0, 200], 1); g.poly([0, 150, 60, 168, 112, 184, 112, 188, 58, 173, 0, 156], 14); for (let i = 0; i < 5; i++) tanne(8 + i * 23, 172 + i * 5, 32 + i % 2 * 9);
  g.rect(196, 172, W, 28, 14); for (let i = 0; i < 9; i++) g.rect(200 + (i * 47 + t * 9) % 120, 175 + i * 2.6, 14, 1, i & 1 ? 1 : 3); g.poly([112, 184, 176, 176, 214, 176, 196, 200, 112, 200], 13); g.poly([190, 178, 214, 176, 224, 184, 206, 200, 190, 200], 7);
  g.rect(0, 196, W, 22, 11); g.rect(0, 196, W, 2, 1); g.rect(0, 216, W, 2, 1); for (let i = -1; i < 11; i++) g.rect(i * 32 - (t * 40) % 32, 206, 16, 2, 7);
  const ax = (t * 46) % 460 - 70; g.rect(ax + 4, 200, 34, 6, 0); g.rect(ax + 12, 195, 18, 7, 0); g.rect(ax + 14, 196, 14, 5, 3); g.rect(ax + 4, 201, 34, 5, 2); g.rect(ax + 36, 202, 3, 2, 7); g.ell(ax + 11, 207, 4, 4, 0); g.ell(ax + 31, 207, 4, 4, 0);
  const s = (t % 7) / 2.6; if (s < 1) { const sx = 12 + s * 118, sy = 122 + s * s * 58; g.figur(sx, sy, 22, { rumpf: 14, kopf: -30, sv: 0, wv: 0, sh: -6, wh: -6, av: -14, uv: -10, ah: -18, uh: -14 }, { rot: 60, hemd: 2, bein: 1, wade: 1, arm: 2, helm: 7, umriss: 0, schuh: 0 }); g.linie(sx - 18, sy + 9, sx + 12, sy + 3, 7, 2); }
  // Schrift: Rasterbalken laufen durch die Buchstaben
  const f = balken(t); for (const [z, x, y] of [['RÜTTEL', 8, 14], ['POKAL', 8, 66]]) { for (const [a, b] of [[4, 4], [2, 2], [-2, 0], [0, -2], [2, 0], [0, 2]]) g.text(z, x + a, y + b, 0, { sx: 4, sy: 6 }); g.text(z, x, y, 0, { sx: 4, sy: 6, reihe: f }); }
  pokal(256, 130, 1.5, neig, advent()); if (advent()) flocken(t, 30, 8, 22);
  g.rect(0, 218, W, 22, 0); const lt = LAUFTEXT, o = (t * 52) % (lt.length * 8); g.hoch(lt, W - o, 221, 0, { reihe: y => [6, 14, 3, 1, 1, 3, 14, 6][(y - 221) >> 1] || 1 });
}
// ---------- Tafeln ----------
function grund(t, f = 6) { g.cls(0); for (let i = 0; i < 9; i++) { const y = 120 + Math.sin(t * .7 + i * .55) * 96; for (let j = -3; j < 4; j++) g.hl(0, W, y + j, j === 0 ? [14, 3, 4, 14, 6, 4, 3, 14, 6][i] : Math.abs(j) < 2 ? f : 11); } }
export function kasten(x, y, w, h, r = 14, f = 0) { g.rect(x, y, w, h, f); g.rahmen(x, y, w, h, r); }
export function medaille(x, y, m, s = 1) { // Zeichen und Farbe: Zahl auf der Medaille
  const c = [[7, 8], [15, 12], [10, 8]][m]; g.poly([x - 9 * s, y - 24 * s, x - 2 * s, y - 24 * s, x + 4 * s, y - 6 * s, x - 3 * s, y - 6 * s], 2); g.poly([x + 9 * s, y - 24 * s, x + 2 * s, y - 24 * s, x - 4 * s, y - 6 * s, x + 3 * s, y - 6 * s], 6);
  g.ell(x, y, 13 * s, 12 * s, 0); g.ell(x, y, 11 * s, 10 * s, c[0]); g.ell(x + 1 * s, y + 1 * s, 8 * s, 7 * s, c[1]); g.ell(x, y, 7.6 * s, 6.8 * s, c[0]); g.text(m + 1, x, y - 4 * s, 0, { m: 'm', sx: s, sy: s });
}
export function info(sp, t, spieler) {
  g.rect(0, 0, W, 24, 0); g.gross(sp.name, 160, 4, 7, { m: 'm' });
  kasten(20, 178, 280, 54, 14); ['1', '2', '3'].forEach((_, i) => { medaille(66 + i * 92, 200, i); g.hoch(sp.wert(sp.medaillen[i]), 66 + i * 92, 214, 1, { m: 'm' }); });
  if (spieler) { const b = spieler.length * 16 + 54; g.rect(0, 24, W, 40, 0); g.rect(0, 62, W, 2, 7); malFlagge(spieler, 160 - b / 2 + 10, 36, 2); g.gross(spieler, 160 - b / 2 + 42, 36, 1); }
}
export function reihum(name, t, sp) {
  grund(t); g.gross('JETZT DRAN:', 160, 22, 15, { m: 'm', bg: 0 }); malFlagge(name, 88, 54, 12, t); g.gross(name, 160, 164, 7, { m: 'm', sx: name.length > 8 ? 3 : 4, sy: 4, sch: 6 }); g.hoch(sp.name, 160, 212, 1, { m: 'm', bg: 0 });
}
export function anzahlBild(t) { // acht Laeufer am Start
  grund(t); g.gross('WIE VIELE SPIELER?', 160, 20, 7, { m: 'm', bg: 0 });
  for (let i = 0; i < 8; i++) { const x = 46 + (i & 3) * 76, y = 92 + (i >> 2) * 82; g.figur(x, y, 54, g.lauf(t * 1.4 + i * .13, 1), { hemd: [2, 7, 5, 3, 10, 13, 14, 1][i], bein: [1, 2, 7, 4, 6, 9, 1, 2][i], umriss: 0, schuh: 1 }); g.hoch(String(i + 1), x, y + 31, 1, { m: 'm', bg: 0 }); }
}
export function spielerBild(liste, tippt, t) {
  grund(t); const l = [...liste]; const n = l.length + (tippt ? 1 : 0);
  if (!n) { g.gross('WER SPIELT MIT?', 160, 40, 7, { m: 'm', bg: 0 }); g.hoch('NAME EINTIPPEN, DARAUS ENTSTEHEN', 160, 150, 1, { m: 'm', bg: 0 }); g.hoch('DEINE FLAGGE UND DEINE HYMNE.', 160, 170, 1, { m: 'm', bg: 0 }); malFlagge('RÜTTEL ' + (t / .9 | 0), 124, 76, 6, t); return; }
  if (tippt) { malFlagge(tippt, 94, 18, 11, t); g.gross(tippt, 160, 114, 7, { m: 'm', bg: 0 }); l.forEach((a, i) => { const x = 14 + (i & 3) * 76, y = 150 + (i >> 2) * 42; malFlagge(a, x + 18, y, 2); g.text(a.slice(0, 9), x + 30, y + 21, 1, { m: 'm', bg: 0 }); }); return; }
  l.forEach((a, i) => { const sp = l.length > 4 ? 2 : 1, x = sp === 1 ? 74 : 12 + (i & 1) * 154, y = sp === 1 ? 120 - l.length * 25 + i * 50 : 18 + (i >> 1) * 54; malFlagge(a, x, y, 4, t + i); g.hoch(a, x + 56, y + 9, 1, { bg: 0, sx: sp === 1 && a.length < 9 ? 2 : 1 }); });
}
export function programmBild(t, kopf = 'WELCHE SPIELE?') {
  g.himmel(0, 240, [6, 14, 3]); 
  g.rect(0, 0, 106, H, 14); berge(150, 70, 100, 31, 15, 1, 14, 50); g.rect(0, 150, 320, 90, 1); for (let i = 0; i < 4; i++) tanne(12 + i * 26, 178 + i % 2 * 22, 60);
  g.rect(106, 24, 108, 216, 3); g.ell(190, 70, 13, 12, 7); g.rect(106, 150, 108, 90, 2); g.rect(106, 150, 108, 2, 1); g.rect(106, 194, 108, 2, 1); const p = g.lauf(t * 1.6, 1); g.figur(160, 178, 64, p, { hemd: 7, bein: 6, umriss: 0, schuh: 1 });
  g.rect(214, 24, 106, 216, 0); for (let y = 24; y < 130; y++) g.hl(214, W, y, y < 60 ? 0 : y < 90 ? (y & 1 ? 6 : 0) : y < 112 ? (y & 1 ? 4 : 6) : 4); g.rect(214, 130, 106, 110, 0); g.poly([262, 130, 272, 130, 340, 240, 200, 240], 11); for (let i = 0; i < 5; i++) { const u = ((i / 5 + t * .8) % 1) ** 2; g.mrect(266 - u * 3, 130 + u * 110, 2 + u * 6, 2 + u * 14, 7); } g.rect(204, 24, 10, 216, 0); g.rect(104, 24, 4, 216, 0); g.mrect(246, 196, 44, 16, 2); g.mrect(252, 184, 32, 13, 0); g.mrect(248, 200, 8, 5, 10); g.mrect(280, 200, 8, 5, 10); g.mrect(248, 211, 8, 6, 0); g.mrect(280, 211, 8, 6, 0);
  g.rect(0, 0, W, 24, 0); g.gross(kopf, 160, 4, 7, { m: 'm' }); GRUPPEN.forEach((n, i) => { const x = [52, 158, 268][i]; g.hoch(n, x, 32, 1, { m: 'm', bg: 0 }); if (beta(n)) g.text('BETA', x, 53, 0, { m: 'm', bg: 7 }); });
}
// e: {name, sp, wert, text, medaille, neu (Rekord), alt, gegner:{name,wert}, platz, von}
export function ergebnis(e, t) {
  grund(t); g.rect(0, 0, W, 24, 0); g.gross(e.sp.name, 160, 4, 15, { m: 'm' }); const u = weich(t * 1.6);
  if (e.gegner) {
    const gew = e.sp.besser * (e.wert - e.gegner.wert) > 0, gl = e.wert === e.gegner.wert; g.gross(gl ? 'UNENTSCHIEDEN!' : gew ? 'GESCHLAGEN!' : 'KNAPP VORBEI', 160, 34, gew ? 7 : 1, { m: 'm', bg: gew ? 2 : 0 });
    [[e.name, e.wert, 14], [e.gegner.name, e.gegner.wert, 166]].forEach(([n, w, x], i) => { const s = (i === 0) === gew && !gl; kasten(x, 60, 140, 132, s ? 7 : 11); malFlagge(n, x + 34, 70, 6, s ? t : -1); g.hoch(n, x + 70, 126, 1, { m: 'm' }); g.hoch(e.sp.wert(w), x + 70, 148, s ? 7 : 15, { m: 'm', sx: 1, sy: 3 }); if (s) g.text('★ SIEG ★', x + 70, 178, 7, { m: 'm' }); });
    g.hoch(gew ? 'JETZT ZURÜCKSCHICKEN!' : 'NOCHMAL VERSUCHEN?', 160, 206, 1, { m: 'm', bg: 0 }); return;
  }
  kasten(24, 34, 272, 170, 14); malFlagge(e.name, 40, 48, 6, t); g.gross(e.name, 128, 50, 1, { sx: e.name.length > 9 ? 1 : 2 }); if (e.text) g.hoch(e.text, 128, 74, 15);
  const w = e.sp.wert(e.wert), k = w.length > 8 ? 3 : 4; g.text(w, 160, 112 + (1 - u) * 20, 7, { m: 'm', sx: k, sy: 4, sch: 8, sd: 2 });
  if (e.medaille >= 0) { medaille(62, 178, e.medaille); g.hoch(['GOLD!', 'SILBER!', 'BRONZE!'][e.medaille], 86, 170, [7, 15, 10][e.medaille]); }
  const z = e.medaille < 0 ? 2 : e.medaille - 1; const y = 170, x = e.medaille >= 0 ? 282 : 160, o = { m: e.medaille >= 0 ? 'r' : 'm' };
  if (e.neu && (t * 3 | 0) & 1) g.hoch('NEUER REKORD!', x, y, 1, o); else if (e.neu) g.hoch('NEUER REKORD!', x, y, 7, o); else if (z >= 0) g.hoch(['GOLD', 'SILBER', 'BRONZE'][z] + ' AB ' + e.sp.wert(e.sp.medaillen[z]), x, y, 15, o);
  if (e.platz) g.gross('BISHER PLATZ ' + e.platz, 160, 212, 1, { m: 'm', bg: 0 });
}
export function tabelle(c, sp, zeilen, t, letzte) { // zeilen: [{name, wert, plus, punkte}]
  grund(t); g.rect(0, 0, W, 24, 0); g.gross(letzte ? 'ENDSTAND' : 'ZWISCHENSTAND', 160, 4, 7, { m: 'm' }); const n = zeilen.length, h = Math.min(30, 180 / n); kasten(8, 30, 304, n * h + 10, 14);
  zeilen.forEach((z, i) => { if (t < i * .12) return; const y = 36 + i * h, m = h / 2 - 8; if (i < 3) g.rect(14, y + m - 1, 18, 18, [7, 15, 10][i]); g.hoch(i + 1, 23, y + m, i < 3 ? 0 : 1, { m: 'm' }); malFlagge(z.name, 42, y + m + (h > 24 ? 0 : 3), h > 24 ? 2 : 1.5 | 0); g.hoch(z.name, 76, y + m, 1); g.hoch(sp.wert(z.wert), 226, y + m, 15, { m: 'r' }); g.hoch('+' + z.plus, 262, y + m, z.plus ? 13 : 11, { m: 'r' }); g.hoch(z.punkte, 302, y + m, 7, { m: 'r' }); });
  g.hoch(letzte ? '' : sp.name + ' IST VORBEI', 160, 222, 15, { m: 'm' });
}
export function ehrung(zeilen, t, solo) {
  g.himmel(0, 150, [6, 14, 3, 1]); g.rect(0, 118, W, 60, 11); publikum(0, 122, W, 6, t * 2, t, 1, 7); g.rect(0, 176, W, 64, 5); g.raster(0, 176, W, 64, 5, 13, .22);
  const pl = [[160, 64, 7], [82, 44, 15], [238, 32, 10]], d = zeilen.slice(0, solo ? 1 : 3);
  d.forEach((z, i) => { const [x, h] = pl[i]; g.mrect(x - 70 + 34, 30, 2, 90, 15); });
  for (let i = d.length - 1; i >= 0; i--) { const z = d[i], [x, h, f] = pl[i], o = klemm(t / 5, 0, 1), fl = flagge(z.name), y0 = 212 - h; g.mrect(x - 1, 26, 3, 92, 12); malFlagge(z.name, x + 2, 84 - o * (i === 0 ? 56 : i === 1 ? 40 : 28), 4 - (i > 0), t + i);
    g.mrect(x - 36, y0, 72, h + 6, 0); g.mrect(x - 34, y0 + 2, 68, h + 2, 1); g.mrect(x - 34, y0 + 2, 68, 6, 15); g.gross(i + 1, x, y0 + 12, 0, { m: 'm', sx: 2, sy: h > 36 ? 3 : 1 });
    const w = Math.sin(t * 6 + i) * (i === 0 ? 14 : 4); g.figur(x, y0 + 2 - 27, 54, { rumpf: 0, sv: 5, wv: 0, sh: -5, wh: -2, av: (i === 0 ? 158 : 18) + w, uv: (i === 0 ? 172 : 28) + w, ah: (i === 0 ? 166 : -14) - w, uh: (i === 0 ? 178 : -4) - w }, { hemd: fl.hemd, bein: fl.hemd2, wade: fl.hemd2, umriss: 0, schuh: 0, haar: [9, 0, 8, 7, 11][z.name.length % 5] }); }
  if (t > .5) for (let i = 0; i < 60; i++) { const r = rng(i * 37 + 2), a = r(), b = r(); g.mrect((a * W + Math.sin(t * 2 + i) * 12 + W) % W, (b * 240 + t * (26 + 30 * r())) % 240, 4, 3, [2, 7, 13, 3, 4, 1, 14][i % 7]); }
  g.rect(0, 0, W, 24, 0); g.gross(solo ? 'GESCHAFFT!' : 'SIEGEREHRUNG', 160, 4, 7, { m: 'm', reihe: y => [14, 3, 1, 7][(y >> 1) + (t * 6 | 0) & 3] });
  g.rect(0, 216, W, 24, 0); const n = d.map((z, i) => [z, pl[i][0]]); for (const [z, x] of n) { g.text(z.name, solo ? 160 : x, 219, 7, { m: 'm' }); g.text(z.punkte + (z.punkte === 1 ? ' PUNKT' : ' PUNKTE'), solo ? 160 : x, 230, 1, { m: 'm' }); }
}
export function duell(namen, erg, t) { // erg: null vor dem Spiel, sonst {sieger, stand}
  grund(t); g.rect(0, 0, W, 24, 0); g.gross('DAUMENDUELL', 160, 4, 7, { m: 'm' });
  namen.forEach((n, i) => { const x = 14 + i * 152, s = erg?.sieger === i; kasten(x, 40, 140, 150, s ? 7 : 14); malFlagge(n, x + 28, 54, 7, !erg || s ? t + i : -1); g.gross(n, x + 70, 120, s || !erg ? 1 : 15, { m: 'm', sx: n.length > 8 ? 1 : 2 }); if (erg) g.text(erg.stand[i], x + 70, 146, s ? 7 : 15, { m: 'm', sx: 4, sy: 4 }); });
  if (!erg) { g.rect(140, 96, 40, 28, 2); g.rahmen(140, 96, 40, 28, 7); g.gross('VS', 160, 102, 7, { m: 'm' }); }
  g.hoch(erg ? namen[erg.sieger] + ' GEWINNT!' : 'WER ZUERST SIEBEN HAT', 160, 206, 1, { m: 'm', bg: 0 });
}
export function rekorde(r, t) {
  g.cls(6); g.rect(0, 0, W, 24, 0); g.gross('REKORDE', 160, 4, 7, { m: 'm' });
  SPIELE.forEach((s, i) => { const eng = SPIELE.length > 9, y = 28 + i * (eng ? 20 : 21) + s.gruppe * (eng ? 5 : 6), e = (r[s.id] || [])[0]; g.rect(4, y - 1, 312, eng ? 18 : 19, i & 1 ? 6 : 0); g.hoch(s.kurz, 10, y, [3, 7, 10][s.gruppe]); if (e) { malFlagge(e.n, 214, y + 4, 1); g.hoch(s.wert(e.w), 204, y, 1, { m: 'r' }); g.hoch(e.n, 232, y, 15); } else g.hoch('NOCH FREI', 204, y, 14, { m: 'r' }); });
}

export function fordert(h, sp, t) {
  grund(t); kasten(20, 14, 280, 212, 7); g.gross(h.n, 160, 24, 7, { m: 'm' }); g.hoch('FORDERT DICH HERAUS!', 160, 44, 1, { m: 'm' }); malFlagge(h.n, 106, 70, 9, t); g.gross(sp.name, 160, 154, 15, { m: 'm' }); g.text(sp.wert(h.w), 160, 180, 7, { m: 'm', sx: 3, sy: 4 });
}
// Vorschaubild fuer den Link im Chat, Ausschnitt 300x158
export function vorschau() {
  const t = 2.1; g.himmel(0, 128, [0, 6, 6, 4, 10, 7]); for (let i = 0; i < 26; i++) { const r = rng(i * 91 + 4); g.rect(r() * W, r() * 70, 1, 1, 1); }
  berge(122, 46, 210, 31, 4, 1, 6, 62); berge(130, 26, 420, 12, 14, 1, 6, 36); g.rect(0, 126, W, 14, 1); for (let i = 0; i < 9; i++) tanne(8 + i * 24, 136 + (i * 7 % 5), 30 + i % 3 * 5);
  g.rect(0, 138, W, 40, 11); g.rect(0, 138, W, 2, 1); for (let i = 0; i < 11; i++) g.rect(i * 32 + 6, 148, 16, 2, 7);
  const f = balken(t); for (const [z, y] of [['RÜTTEL', 16], ['POKAL', 72]]) { for (const [a, b] of [[4, 4], [2, 2], [-2, 0], [0, -2], [2, 0], [0, 2]]) g.text(z, 8 + a, y + b, 0, { sx: 4, sy: 6 }); g.text(z, 8, y, 0, { sx: 4, sy: 6, reihe: f }); }
  const ax = 120; g.rect(ax + 4, 143, 34, 6, 0); g.rect(ax + 12, 138, 18, 7, 0); g.rect(ax + 14, 139, 14, 5, 3); g.rect(ax + 4, 144, 34, 5, 2); g.ell(ax + 11, 150, 4, 4, 0); g.ell(ax + 31, 150, 4, 4, 0);
  pokal(246, 96, 1.12, .5, false);
}
// Quadratisches Zeichen 128x128 ab (96,56)
export function zeichen() { g.himmel(0, 240, [6, 6, 14, 14, 3]); g.rect(0, 160, W, 80, 2); g.rect(0, 160, W, 2, 1); pokal(160, 127, 1.0, .55, false); }
