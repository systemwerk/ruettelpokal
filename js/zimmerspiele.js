// Zimmerspiele: Platzierung, Medaillenspiegel und die Bilder dazu. Der Ablauf steht in main.js.
import * as g from './gfx.js';
import { flagge, malFlagge } from './flagge.js';
import { klemm, weich, rng } from './zufall.js';
import { publikum } from './spiele/teile.js';
import { kasten } from './bilder.js';
const { W, H } = g;
export const NAME = 'Zimmerspiele'; // steht so auf den Tasten und in den Bildern
const METALL = [7, 15, 10], WORT = ['GOLD', 'SILBER', 'BRONZE'];

// ---------- Rechnen ----------
// Platz je Ergebnis, 0 = Erster. Gleiche Werte teilen sich den Platz, der naechste bleibt dann frei.
export const plaetze = (sp, erg) => erg.map(a => erg.filter(c => sp.besser * (c.w - a.w) > 0).length);
// Ergebnisse einer Disziplin, bester zuerst: [{name, wert, rang}]
export function rangfolge(sp, spieler, erg) {
  const p = plaetze(sp, erg); return erg.map((e, i) => ({ name: spieler[i], wert: e.w, rang: p[i] })).sort((a, b) => a.rang - b.rang);
}
// Medaillenspiegel ueber alle fertigen Disziplinen: erst Gold, dann Silber, dann Bronze
export function spiegel(spieler, spiele, erg) {
  const z = spieler.map(name => ({ name, m: [0, 0, 0] }));
  spiele.forEach((sp, d) => { if (erg[d]?.length === spieler.length) plaetze(sp, erg[d]).forEach((p, i) => { if (p < 3) z[i].m[p]++; }); });
  const vor = (a, b) => b.m[0] - a.m[0] || b.m[1] - a.m[1] || b.m[2] - a.m[2];
  for (const a of z) a.rang = z.filter(c => vor(c, a) < 0).length;
  return z.sort(vor);
}
// Zweierlaeufe an einer Tastatur. Je Disziplin rueckt die Reihe weiter, damit nicht immer dieselben gegeneinander antreten.
export function laeufe(anzahl, disziplin) {
  const r = Array.from({ length: anzahl }, (_, i) => (i + disziplin) % anzahl), o = [];
  for (let i = 0; i < anzahl; i += 2) o.push(r.slice(i, i + 2)); return o;
}

// ---------- Bilder ----------
function arena(t, jubel) {
  g.himmel(0, 100, [0, 6, 6, 4]); for (let i = 0; i < 24; i++) { const r = rng(i * 57 + 9); g.rect(r() * W, 24 + r() * 50, 1, 1, (t + i * .6) % 4 < .3 ? 12 : 1); }
  g.rect(0, 84, W, 5, 12); g.rect(0, 89, W, 65, 11); publikum(0, 92, W, 7, 0, t, jubel, 3);
  g.rect(0, 152, W, 88, 5); g.raster(0, 152, W, 88, 5, 13, .2); g.rect(0, 152, W, 2, 1);
}
function feuerschale(x, y, t, an) { // an 0..1: wie hoch die Flamme steht
  if (an > 0) for (const [b, h, f, v] of [[13, 30, 2, 0], [10, 23, 8, 1], [7, 16, 7, 2], [3, 8, 1, 3]]) { const z = Math.sin(t * 9 + v) * 3, hh = h * an * (1 + .12 * Math.sin(t * 13 + v * 2)); g.poly([x - b, y, x + b, y, x + b * .7, y - hh * .5, x + z, y - hh, x - b * .7, y - hh * .45], f); }
  g.poly([x - 18, y - 1, x + 18, y - 1, x + 9, y + 9, x - 9, y + 9], 0); g.poly([x - 15, y + 1, x + 15, y + 1, x + 7, y + 7, x - 7, y + 7], 8); g.rect(x - 15, y + 1, 30, 1, 7);
  g.mrect(x - 4, y + 9, 8, 34, 0); g.mrect(x - 2, y + 9, 4, 34, 12);
}
function kopfband(s, t) { g.rect(0, 0, W, 24, 0); g.gross(s, 160, 4, 7, { m: 'm', reihe: y => [14, 3, 1, 7][(y >> 1) + (t * 6 | 0) & 3] }); }
function konfetti(t, n = 60) { for (let i = 0; i < n; i++) { const r = rng(i * 37 + 2), a = r(), b = r(); g.mrect((a * W + Math.sin(t * 2 + i) * 12 + W) % W, 24 + (b * 190 + t * (26 + 30 * r())) % 190, 4, 3, [2, 7, 13, 3, 4, 1, 14][i % 7]); } }
function feuerwerk(t) {
  for (let i = 0; i < 4; i++) { const u = t * .7 + i * .37, n = Math.floor(u), a = u - n, r = rng(n * 91 + i * 13), x = 30 + r() * 260, y = 36 + r() * 30, f = [7, 3, 10, 13, 1][r() * 5 | 0]; if (a > .8) continue;
    for (let k = 0; k < 14; k++) { const w = k / 14 * Math.PI * 2, d = weich(a * 1.2) * 26; g.rect(x + Math.cos(w) * d, y + Math.sin(w) * d * .8 + a * a * 10, 2, 2, a > .55 && k & 1 ? 11 : f); } }
}
export function eroeffnung(spieler, t) { // alle marschieren mit ihrer Fahne ein, dann brennt das Feuer
  const an = weich(klemm((t - 2) / 1.2, 0, 1)); arena(t, an > 0 ? 1 : .4); feuerschale(160, 112, t, an);
  spieler.forEach((n, i) => {
    const r = i >> 2, inReihe = Math.min(4, spieler.length - r * 4), ziel = 160 + (i % 4 - (inReihe - 1) / 2) * 78, u = klemm((t - i * .12) / 1.8, 0, 1), x = ziel - (1 - u) * 330, y = (spieler.length > 4 ? 168 : 194) + r * 46, f = flagge(n);
    const p = u < 1 ? g.lauf(t * 1.5, .5) : {}; g.mrect(x + 7, y - 36, 2, 34, 15);
    g.figur(x, y - 16, 34, { ...p, av: 60, uv: 110 }, { hemd: f.hemd, bein: f.hemd2, wade: f.hemd2, umriss: 0, schuh: 0 }); malFlagge(n, x + 9, y - 36, 2, t + i);
    g.text(n.slice(0, 9), x, y + 3, 1, { m: 'm', bg: 0 });
  });
  kopfband(NAME.toUpperCase(), t); if (an >= 1) g.hoch('DIE SPIELE SIND ERÖFFNET!', 160, 34, 7, { m: 'm', bg: 2 });
}
// Zeitplan der Siegerehrung in Sekunden: der letzte Platz steigt zuerst aufs Podest, die Hymne kommt zum Schluss
export const AUFTRITT = (i, n) => .4 + (n - 1 - i) * .8;
export const HYMNE_AB = 3.2;
// leute: [{name, rang 0..2, text}], bester zuerst. Bei Gleichstand koennen es mehr als drei sein.
export function podest(leute, t, { kopf, titel, ende } = {}) {
  arena(t, t > 2 ? 1 : .4); if (ende) feuerwerk(t); const n = leute.length, eng = n > 3, b = eng ? Math.min(36, 280 / n / 2 - 2) : 36;
  const pl = leute.map((l, i) => ({ ...l, h: [62, 44, 32][l.rang], x: eng ? 160 + (i - (n - 1) / 2) * (290 / n) : [160, 82, 238][i], ab: AUFTRITT(i, Math.min(n, 3)) })), hoch = weich(klemm((t - HYMNE_AB) / 2.6, 0, 1));
  for (const { name, rang, x } of pl) { const s = eng ? 2 : 4 - (rang > 0); g.mrect(x - 1, 28, 3, 130, 12); if (hoch > 0) malFlagge(name, x + 2, 112 - hoch * [66, 54, 44][rang], s, t + rang); }
  pl.forEach(({ name, rang, h, x, ab }, i) => {
    const y0 = 212 - h, f = flagge(name), u = klemm((t - ab) / .5, 0, 1), gr = eng ? 40 : 54;
    g.mrect(x - b, y0, 2 * b, h + 6, 0); g.mrect(x - b + 2, y0 + 2, 2 * b - 4, h + 2, 1); g.mrect(x - b + 2, y0 + 2, 2 * b - 4, 6, METALL[rang]); g.gross(rang + 1, x, y0 + 12, 0, { m: 'm', sx: 2, sy: h > 36 ? 3 : 1 });
    if (u <= 0) return;
    const w = Math.sin(t * 6 + i) * (rang ? 5 : 12), freude = u >= 1 && !(hoch > 0 && hoch < 1); // waehrend die Fahnen steigen, stehen alle still
    const a = !freude ? { av: 6, uv: 8, ah: -6, uh: -4 } : rang ? { av: 18 + w, uv: 150 + w, ah: -14, uh: -4 } : { av: 158 + w, uv: 172 + w, ah: 166 - w, uh: 178 - w };
    const p = g.figur(x, y0 + 2 - gr / 2 + (1 - u) * h - Math.sin(u * Math.PI) * 22, gr, { rumpf: 0, sv: 5, wv: 0, sh: -5, wh: -2, ...a }, { hemd: f.hemd, bein: f.hemd2, wade: f.hemd2, umriss: 0, schuh: 0, haar: [9, 0, 8, 7, 11][name.length % 5] });
    if (t > ab + .7) { const [sx, sy] = p.schulter, l = gr * .2; g.linie(sx - 4, sy, sx, sy + l, 2, 2); g.linie(sx + 4, sy, sx, sy + l, 6, 2); g.ell(sx, sy + l + 2, 6, 5, 0); g.ell(sx, sy + l + 2, 4, 4, METALL[rang]); }
  });
  if (t > HYMNE_AB + 2.6 || ende && t > 2.4) konfetti(t);
  kopfband(kopf || 'SIEGEREHRUNG', t); if (titel) g.hoch(titel, 160, 26, 1, { m: 'm', bg: 0 });
  g.rect(0, 216, W, 24, 0); for (const { name, x, ab, text, rang } of pl) if (t > ab) { if (eng) g.text(name.slice(0, Math.max(3, 290 / n / 8 - 1 | 0)), x, 219, METALL[rang], { m: 'm' }); else g.text(name, x, 219, METALL[rang], { m: 'm' }); if (!eng) g.text(text, x, 230, 1, { m: 'm' }); }
  if (eng) g.text(leute[0].text, 160, 230, 1, { m: 'm' });
}
function tafel(kopf, n, t) { g.himmel(0, H, [6, 6, 0]); for (let i = 0; i < 30; i++) { const r = rng(i * 71 + 3); g.rect(r() * W, 26 + r() * 200, 1, 1, (t + i * .4) % 4 < .4 ? 1 : 14); } g.rect(0, 0, W, 24, 0); g.gross(kopf, 160, 4, 7, { m: 'm' }); return Math.min(26, 176 / n); }
export function rangliste(sp, zeilen, t, offen) { // Ergebnisse einer Disziplin; offen: so viele fehlen noch
  const h = tafel(sp.name, zeilen.length, t); kasten(8, 32, 304, zeilen.length * h + 10, 14);
  zeilen.forEach((z, i) => { if (t < i * .12) return; const y = 38 + i * h, m = h / 2 - 8; if (z.rang < 3) g.rect(14, y + m - 1, 18, 18, METALL[z.rang]); g.hoch(z.rang + 1, 23, y + m, z.rang < 3 ? 0 : 1, { m: 'm' }); malFlagge(z.name, 42, y + m + 4, 1); g.hoch(z.name, 66, y + m, 1); g.hoch(sp.wert(z.wert), 302, y + m, 7, { m: 'r' }); });
  g.hoch(offen ? (offen === 1 ? 'EINER FEHLT NOCH' : offen + ' FEHLEN NOCH') : 'ENDERGEBNIS', 160, 222, 15, { m: 'm' });
}
export function medaillenspiegel(zeilen, t, fuss) {
  const h = tafel('MEDAILLENSPIEGEL', zeilen.length, t) - 2; [0, 1, 2].forEach(m => { const x = 214 + m * 38; g.ell(x, 36, 8, 8, 0); g.ell(x, 36, 6, 6, METALL[m]); }); kasten(8, 46, 304, zeilen.length * h + 8, 14);
  zeilen.forEach((z, i) => { if (t < i * .12) return; const y = 50 + i * h, m = h / 2 - 8; g.hoch(z.rang + 1, 23, y + m, 1, { m: 'm' }); malFlagge(z.name, 42, y + m + 4, 1); g.hoch(z.name, 66, y + m, i ? 1 : 7); z.m.forEach((a, k) => g.hoch(a, 214 + k * 38, y + m, a ? METALL[k] : 11, { m: 'm' })); });
  if (fuss) g.hoch(fuss, 160, 222, 15, { m: 'm' });
}
export const medaillenText = m => m.map((a, i) => a ? a + '× ' + WORT[i][0] + WORT[i].slice(1).toLowerCase() : '').filter(Boolean).join(', ') || 'keine Medaille';
export const medaillenKurz = m => m.map((a, i) => a + WORT[i][0]).join(' ');
// Wer im Doppelbild schon fertig ist, sieht sein Ergebnis und wartet
export function wartet(sp, wert, name) { kasten(50, 84, 220, 66, 7); g.gross(sp.wert(wert), 160, 94, 7, { m: 'm' }); g.hoch(name + ' SPIELT NOCH', 160, 124, 1, { m: 'm' }); }
