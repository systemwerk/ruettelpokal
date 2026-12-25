// Prueft die Regeln des Daumenduells ohne Browser: Abpraller, Punkte, schneller Ball, ganze Partie.
//   node test/pong.mjs [--bild datei.png]
import * as P from '../js/pong.js';
import { BITS, norm } from '../js/font.js';
const { FW, FH, DT, SY, SB, SD, BR, RAND } = P;
let fehler = 0, n = 0;
const ok = (b, was) => { n++; if (!b) { fehler++; console.log('FEHLER', was); } };
const still = [{}, {}];
function imSpiel(ball, s0 = FW / 2, s1 = FW / 2) {
  const z = P.neu(1); z.phase = 'spiel'; Object.assign(z.ball, ball); z.s[0].x = s0; z.s[1].x = s1; return z;
}
const lauf = (z, sek, ein = still, bis = () => false) => { for (let t = 0; t < sek && !bis(z); t += DT) P.schritt(z, DT, ein); return z; };
const hat = (z, art) => z.ereignisse.some(e => e[0] === art);

// 1. Name und Hilfe
ok(norm(P.NAME).length <= 14 && [...P.NAME].every(c => BITS[c]), 'NAME passt nicht in 14 Zeichen der Schrift');
ok(P.HILFE.split(/[.!?](?:\s|$)/).filter(Boolean).length <= 3, 'HILFE hat mehr als drei Saetze');

// 2. Seitenwaende: Ball bleibt im Feld, Richtung kehrt um
for (const vx of [-200, 200, -3000, 3000]) {
  const z = imSpiel({ x: FW / 2, y: FH / 2, vx, vy: 1 }); let aus = false;
  lauf(z, .6, still, z => { aus ||= z.ball.x < RAND + BR - 1e-6 || z.ball.x > FW - RAND - BR + 1e-6; return false; });
  ok(!aus && hat(z, 'wand'), 'Seitenwand bei vx=' + vx);
}
{ const z = imSpiel({ x: 20, y: FH / 2, vx: -200, vy: 0 }); lauf(z, .2); ok(z.ball.vx > 0, 'linke Wand dreht vx nicht um'); }

// 3. Schlaeger: Mitte gerade zurueck, Rand schraeg, Tempo steigt
for (const i of [0, 1]) {
  const ri = i === 0 ? 1 : -1;
  for (const [ab, erwartet] of [[0, 0], [-18, -1], [18, 1]]) {
    const z = imSpiel({ x: FW / 2 + ab, y: FH / 2, vx: 0, vy: ri * P.T0 });
    lauf(z, 2, still, z => z.treffer > 0);
    ok(z.treffer === 1 && z.ball.vy * ri < 0, `Schlaeger ${i} wirft nicht zurueck (Versatz ${ab})`);
    ok(Math.sign(Math.round(z.ball.vx)) === erwartet, `Winkel bei Versatz ${ab}, Spieler ${i}: vx=${z.ball.vx}`);
    ok(Math.abs(Math.hypot(z.ball.vx, z.ball.vy) - P.T0 * P.TPLUS) < 1e-6, 'Tempo nach erstem Treffer');
    ok(Math.abs(z.ball.vy) >= Math.cos(P.WMAX) * P.T0, 'Ball fliegt zu flach');
  }
}
// Ruettelschlag: bewegter Schlaeger schlaegt schaerfer, ruhiger nicht
{
  const z = imSpiel({ x: FW / 2, y: SY[0] - 40, vx: 0, vy: P.T0 }, FW / 2 - 40);
  lauf(z, 2, [{ richt: 1 }, {}], z => z.treffer > 0);
  ok(z.treffer === 1 && z.ruettel && Math.abs(Math.hypot(z.ball.vx, z.ball.vy) - P.T0 * P.TPLUS * P.RFAKT) < 1e-6, 'Ruettelschlag fehlt');
  for (let t = 0; t < 3 && z.treffer < 2; t += DT) { z.s[1].x = z.ball.x; P.schritt(z, DT, still); } // Gegner steht still am richtigen Ort
  ok(z.treffer === 2 && !z.ruettel, 'Ruettelschlag haelt ueber den naechsten Treffer an');
}
// Tempo hat eine Obergrenze
{ const z = imSpiel({ x: FW / 2, y: FH / 2, vx: 0, vy: 200 }); lauf(z, 120, still, z => z.treffer >= 40); ok(z.treffer >= 40 && z.tempo === P.TMAX, 'Tempogrenze: ' + z.tempo); }

// 4. Punkte: wer verfehlt, verliert den Punkt und schlaegt auf
for (const i of [0, 1]) {
  const ri = i === 0 ? 1 : -1, z = imSpiel({ x: 30, y: FH / 2, vx: 0, vy: ri * 300 }, 200, 200);
  lauf(z, 2, still, z => z.phase !== 'spiel');
  ok(z.phase === 'punkt' && z.stand[1 - i] === 1 && z.stand[i] === 0 && z.auf === i, 'Punkt gegen Spieler ' + i);
  lauf(z, 1.2); ok(z.phase === 'aufschlag' && z.tempo === P.T0, 'nach dem Punkt kein Aufschlag');
  z.s[i].x = 77; lauf(z, .5, [{ ziel: 77 }, { ziel: 77 }]);
  ok(Math.abs(z.ball.x - z.s[i].x) < 1e-6, 'Ball klebt beim Aufschlag nicht am Schlaeger');
  lauf(z, 1); ok(z.phase === 'spiel' && z.ball.vy * ri < 0, 'Aufschlag fliegt nicht zum Gegner');
}
// Partie endet genau beim Zielstand
{ const z = imSpiel({ x: 30, y: FH / 2, vx: 0, vy: 300 }, 200); z.stand = [2, 6]; lauf(z, 2, still, z => z.phase !== 'spiel'); ok(z.phase === 'ende' && z.sieger === 1 && z.stand[1] === 7, 'Ende bei 7'); lauf(z, 3); ok(z.phase === 'ende' && z.stand[1] === 7, 'nach dem Ende laeuft es weiter'); }

// 5. Schneller Ball: rutscht bei keinem Tempo und keinem Versatz durch den Schlaeger
for (const i of [0, 1]) for (const v of [380, 494, 1500, 6000, 40000, 250000]) for (let k = 0; k < 60; k++) {
  const ri = i === 0 ? 1 : -1, ab = -SB / 2 + SB * k / 59, start = FH / 2 + k * .37;
  const z = imSpiel({ x: FW / 2 + ab, y: start, vx: 0, vy: ri * v });
  lauf(z, 1, still, z => z.treffer > 0 || z.phase !== 'spiel');
  ok(z.treffer === 1 && z.phase === 'spiel', `Ball rutscht durch: Spieler ${i}, Tempo ${v}, Versatz ${ab.toFixed(1)}`);
  ok(Math.abs(z.ball.y - (SY[i] - ri * (SD / 2 + BR))) < v * DT + 1e-6, 'Ball sitzt nach dem Treffer falsch');
}
// schraeg und schnell, mit Wandkontakt kurz vor dem Schlaeger
for (const v of [494, 1200, 2000]) for (let k = 0; k < 40; k++) { // seitlich hoechstens 16 Punkte je Schritt, der Schlaeger kann folgen
  const w = -1.2 + 2.4 * k / 39, z = imSpiel({ x: FW / 2, y: FH / 2, vx: Math.sin(w) * v, vy: Math.cos(w) * v });
  // Schlaeger so breit wie das Feld denken: er steht dort, wo der Ball ankommt
  let t = 0; while (z.phase === 'spiel' && z.treffer === 0 && t < 2) { z.s[0].x = z.ball.x; z.s[0].v = 0; P.schritt(z, DT, still); t += DT; }
  ok(z.treffer === 1, `schraeger schneller Ball rutscht durch (Tempo ${v}, Winkel ${w.toFixed(2)})`);
}

// 6. Ganze Partien mit nachgeahmten Spielern: enden bei 7, gleicher Startwert gleicher Verlauf
function partie(seed, k0, k1) {
  const z = P.neu(seed), r = [0, 0]; let t = 0, schlaege = 0; P.los(z);
  while (z.phase !== 'ende' && t < 900) {
    const ein = [k0, k1].map((k, i) => { if (z.r && (t * 10 | 0) !== ((t - DT) * 10 | 0)) r[i] = (Math.sin(seed * 9.1 + t * (3 + i)) * (1 - k)) * 40; return { ziel: z.ball.x + r[i] }; });
    P.schritt(z, DT, ein); schlaege += z.ereignisse.filter(e => e[0] === 'schlag' || e[0] === 'ruettel').length; z.ereignisse.length = 0; t += DT;
  }
  return { z, t, schlaege };
}
for (let s = 1; s <= 6; s++) {
  const a = partie(s, .3, .2), b = partie(s, .3, .2);
  ok(a.z.phase === 'ende' && Math.max(...a.z.stand) === 7 && a.z.stand[a.z.sieger] === 7 && Math.min(...a.z.stand) < 7, 'Partie ' + s + ' endet nicht sauber');
  ok(a.t === b.t && a.z.stand.join() === b.z.stand.join(), 'Partie ' + s + ' nicht wiederholbar');
  console.log(`Partie ${s}: ${a.z.stand.join(':')} nach ${a.t.toFixed(0)} s, ${a.schlaege} Schlaege`);
}

// 7. Bild: malt ohne Absturz in den eigenen Speicher und laesst den gemeinsamen Puffer in Ruhe
{
  const { buf } = await import('../js/gfx.js'); buf.fill(9);
  const ui = { namen: ['ÄNNCHEN', 'OPA WILLI'], t: 0, bereit: [true, false], pause: false, ruhig: false, tasten: false, ruettelBis: [0, 0], spur: [] };
  const bilder = [];
  const z = P.neu(3); P.malen(z, ui); bilder.push(P.puffer.slice());
  P.los(z); lauf(z, 2.2); z.stand = [3, 6]; P.malen(z, ui); bilder.push(P.puffer.slice());
  ui.pause = true; P.malen(z, ui); bilder.push(P.puffer.slice()); ui.pause = false;
  z.phase = 'ende'; z.sieger = 1; z.stand = [3, 7]; z.pt = 2; P.malen(z, ui); bilder.push(P.puffer.slice());
  ok(buf.every(v => v === 9), 'gemeinsamer Puffer wurde beschrieben');
  ok(bilder.every(b => b.some(v => v !== 0) && b.every(v => v < 16)), 'Bild leer oder Farbe ausserhalb der Palette');
  const i = process.argv.indexOf('--bild');
  if (i > 0) {
    const { png } = await import('./png.mjs'), { PAL } = await import('../js/gfx.js'), k = 2, w = (FW * k + 6) * bilder.length, h = FH * k, rgb = Buffer.alloc(w * h * 3, 40);
    bilder.forEach((b, nr) => { for (let y = 0; y < h; y++) for (let x = 0; x < FW * k; x++) { const c = parseInt(PAL[b[(y / k | 0) * FW + (x / k | 0)]].slice(1), 16), o = (y * w + nr * (FW * k + 6) + x) * 3; rgb[o] = c >> 16; rgb[o + 1] = c >> 8 & 255; rgb[o + 2] = c & 255; } });
    png(rgb, w, h, process.argv[i + 1]);
  }
}
console.log(fehler ? `${fehler} von ${n} Pruefungen FEHLGESCHLAGEN` : `alle ${n} Pruefungen bestanden`);
process.exit(fehler ? 1 : 0);
