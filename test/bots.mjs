// Spielt jede Disziplin mit nachgeahmten Spielern (gut, mittel, schwach) durch.
//   node test/bots.mjs [disziplin] [--bild datei.png] [--koennen gut|mittel|schwach] [--n 5] [--zeiten 1,2,3]
import { buf } from '../js/gfx.js'; import { rng } from '../js/zufall.js'; import { flagge } from '../js/flagge.js';
import { bogen } from './png.mjs'; import fs from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const nur = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
const { SPIELE } = await import('../js/spiele/alle.js');
const { BOTS } = await import('./koennen.mjs');
const STUFE = { gut: 1, mittel: .55, schwach: .15 };
export function spiele(sp, k, seed, beiBild) {
  const r = rng(seed * 77 + 3), dt = 1 / 120; let t = 0;
  const s = sp.neu({ seed: 4711 + seed, name: 'TEST', farben: flagge('TEST' + seed), tasten() {}, rekordWeite: 121, geist: null });
  const bot = BOTS[sp.id](s, k, r); let alt = { l: false, r: false };
  while (!s.fertig && t < 400) {
    const b = bot(t, dt) || {}; const e = { l: !!b.l, r: !!b.r, lp: !!b.l && !alt.l ? 1 : 0, rp: !!b.r && !alt.r ? 1 : 0 }; alt = e;
    s.schritt(dt, e); t += dt; if (beiBild) beiBild(s, t);
  }
  return { ...s.ergebnis, dauer: t, s };
}
let fehler = 0;
for (const sp of SPIELE) {
  if (nur && sp.id !== nur) continue;
  const bild = arg('bild');
  if (bild) {
    const zeiten = arg('zeiten'), z = zeiten ? zeiten.split(',').map(Number) : null, b = []; let i = 0, nx = 0;
    const abst = +arg('abstand', 2);
    spiele(sp, STUFE[arg('koennen', 'gut')], +arg('seed', 1), (s, t) => { if (z ? i < z.length && t >= z[i] : t >= nx && b.length < 24) { i++; nx += abst; s.malen(); b.push(buf.slice()); } });
    bogen(b, +arg('spalten', 3), bild, +arg('k', 2)); console.log(b.length, 'Bilder');
  } else for (const [n, k] of Object.entries(STUFE)) {
    const N = +arg('n', 8), e = []; for (let i = 0; i < N; i++) { const x = spiele(sp, k, i + 1); if (!x.s.fertig || !Number.isFinite(x.wert)) { fehler++; console.log('FEHLER', sp.id, n, i, x.dauer, x.wert); } e.push(x); }
    const m = e.map(x => x.wert).sort((a, b) => a - b), med = v => sp.medaillen.findIndex(g => sp.besser * (v - g) >= 0);
    console.log(sp.id.padEnd(11), n.padEnd(8), m.map(v => sp.wert(v) + ['*G', '*S', '*B'][med(v)] || '').join('  '), ' Dauer', (e.reduce((a, x) => a + x.dauer, 0) / N).toFixed(0) + 's');
  }
}
process.exit(fehler ? 1 : 0);
