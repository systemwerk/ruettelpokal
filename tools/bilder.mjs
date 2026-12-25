// Schreibt Vorschaubild und App-Zeichen nach bilder/. Nach Aenderungen an vorschau() oder zeichen() neu laufen lassen.
//   node tools/bilder.mjs [zielordner]
import fs from 'node:fs'; import path from 'node:path';
import { buf, W, PAL } from '../js/gfx.js';
import { vorschau, zeichen } from '../js/bilder.js';
import { png } from '../test/png.mjs';

const ziel = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..', 'bilder'));
const FARBE = PAL.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));

// Ausschnitt ab (x0,y0) in ganzen Vielfachen vergroessert: jeder Bildpunkt bleibt ein scharfes Quadrat
function gross(x0, y0, k, b, h) {
  const rgb = Buffer.alloc(b * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) rgb.set(FARBE[buf[(y0 + (y / k | 0)) * W + x0 + (x / k | 0)]], (y * b + x) * 3);
  return rgb;
}
// Quadrat von a auf b Punkte verkleinern, jeder Zielpunkt ist der Flaechenmittelwert
function klein(rgb, a, b) {
  const f = a / b, anteile = Array.from({ length: b }, (_, i) => { const o = []; for (let j = Math.floor(i * f); j < Math.min(a, (i + 1) * f); j++) o.push([j, Math.min(j + 1, (i + 1) * f) - Math.max(j, i * f)]); return o; });
  const aus = Buffer.alloc(b * b * 3);
  for (let y = 0; y < b; y++) for (let x = 0; x < b; x++) for (let c = 0; c < 3; c++) {
    let s = 0; for (const [j, v] of anteile[y]) for (const [i, w] of anteile[x]) s += rgb[(j * a + i) * 3 + c] * v * w;
    aus[(y * b + x) * 3 + c] = Math.round(s / (f * f));
  }
  return aus;
}
function sichern(name, rgb, b, h, hoechstens = Infinity) {
  const datei = path.join(ziel, name); png(rgb, b, h, datei); const n = fs.statSync(datei).size;
  console.log(name.padEnd(24), `${b}x${h}`.padEnd(10), (n / 1024).toFixed(1) + ' KB'); if (n > hoechstens) { console.error('FEHLER: ' + name + ' ist zu gross'); process.exitCode = 1; }
}

fs.mkdirSync(ziel, { recursive: true });
vorschau(); sichern('vorschau.png', gross(0, 0, 4, 1200, 630), 1200, 630, 300 * 1024);
zeichen(); const z = gross(96, 56, 4, 512, 512);
sichern('zeichen-512.png', z, 512, 512);
sichern('zeichen-192.png', klein(z, 512, 192), 192, 192);
sichern('zeichen-180.png', klein(z, 512, 180), 180, 180);
// Android schneidet aussen bis auf einen Kreis mit 80 Prozent Durchmesser weg: weiterer Ausschnitt, gleicher Pokal.
// Nur der Pokal hat schwarze Umrisse, daran laesst er sich finden und genau in die Mitte setzen.
const xs = [], ys = []; buf.forEach((c, i) => { if (c === 0) { xs.push(i % W); ys.push(i / W | 0); } });
const mitte = a => (Math.min(...a) + Math.max(...a) + 1) / 2, k = 3, halb = 512 / k / 2;
const mx = Math.round(mitte(xs) - halb), my = Math.round(mitte(ys) - halb);
const weit = Math.max(...xs.map((x, i) => Math.hypot(Math.abs(x + .5 - mx - halb) + .5, Math.abs(ys[i] + .5 - my - halb) + .5)));
if (weit > halb * .8) { console.error('FEHLER: Pokal ragt aus dem sicheren Kreis'); process.exitCode = 1; }
sichern('zeichen-maske-512.png', gross(mx, my, k, 512, 512), 512, 512);
