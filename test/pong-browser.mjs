// Spielt das Daumenduell im echten Chrome durch: zwei gleichzeitige Beruehrungen im Handyformat,
// Pause, Abbruch, Tastatur. Braucht einen laufenden Server und Playwright:
//   python3 -m http.server 8142 &
//   PLAYWRIGHT=/pfad/zu/node_modules/playwright node test/pong-browser.mjs [bildordner]
import { createRequire } from 'node:module'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const URL_ = (process.env.ADRESSE || 'http://localhost:8142') + '/test/pong.html', ordner = process.argv[2] || '.';
let fehler = 0; const ok = (b, was) => { console.log(b ? 'ok    ' : 'FEHLER', was); if (!b) fehler++; };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const meldungen = [];
async function seite(opt, zusatz) {
  const ctx = await browser.newContext(opt), page = await ctx.newPage();
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/favicon/.test(m.location().url)) meldungen.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => meldungen.push('pageerror: ' + e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) meldungen.push(r.status() + ' ' + r.url()); });
  await page.goto(URL_ + zusatz); await page.waitForFunction(() => window.__z);
  return { ctx, page };
}
const lage = page => page.evaluate(() => { const r = document.querySelector('.dd-buehne canvas').getBoundingClientRect(), z = window.__z;
  return { l: r.left, t: r.top, w: r.width, h: r.height, z: z && { phase: z.phase, bx: z.ball.x, by: z.ball.y, stand: z.stand, s: z.s.map(s => s.x), pt: z.pt }, pause: window.__ui && window.__ui.pause, erg: window.__erg }; });
const bild = (page, n) => page.screenshot({ path: path.join(ordner, n + '.png') });
const xZu = (g, fx) => g.l + ((fx - 120) / (1.2 * 240) + .5) * g.w; // Umkehrung der Zuordnung Finger -> Feld

// ---- 1. Handy hochkant, zwei Daumen gleichzeitig, ganze Partie bis 7 ----
{
  const { ctx, page } = await seite({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, '?seed=5');
  // Jede Meldung nennt alle aufliegenden Finger. Einzeln abheben kann diese Schnittstelle nicht: touchEnd hebt alle.
  const cdp = await ctx.newCDPSession(page), tip = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p[0], y: p[1], id: p[2], radiusX: 12, radiusY: 12, force: 1 })) });
  let g = await lage(page);
  ok(g.z.phase === 'warten', 'wartet auf beide Daumen');
  const frei = (844 - g.h) / 2;
  ok(Math.abs(g.w - 390) < 1 && g.t > 100 && frei > 100, `Feld ${g.w.toFixed(0)}x${g.h.toFixed(0)}, Daumenstreifen je ${Math.round(g.t)} px`);
  const pb = await page.evaluate(() => { const r = document.querySelector('.dd-pause').getBoundingClientRect(); return [r.width, r.height, r.left + r.width / 2, r.top + r.height / 2]; });
  ok(pb[0] >= 44 && pb[1] >= 44, `Pausentaste ${pb[0].toFixed(0)}x${pb[1].toFixed(0)} px`);
  await bild(page, '1-warten');
  const yU = g.t + g.h + 60, yO = g.t - 60; // Daumen liegen ausserhalb des Feldes
  await tip('touchStart', [[195, yU, 0]]); await page.waitForTimeout(150);
  g = await lage(page); ok(g.z.phase === 'warten', 'ein Daumen allein startet nicht'); await bild(page, '2-einer-bereit');
  await tip('touchStart', [[195, yU, 0], [195, yO, 1]]); await page.waitForTimeout(300);
  g = await lage(page); ok(g.z.phase !== 'warten', 'zwei Daumen starten die Partie');
  let n = 0, pausiert = false, bilder = 0, gegen = 0; const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    g = await lage(page); if (!g.z || g.z.phase === 'ende') break;
    const t = (Date.now() - t0) / 1000;
    // unten spielt gut, oben mit wanderndem Fehler; beide Finger bewegen sich im selben Ereignis
    const a = xZu(g, g.z.bx + Math.sin(t * 2.1) * 12), b = xZu(g, g.z.bx + Math.sin(t * 1.3) * 29);
    const pts = [[a, yU, 0], [b, yO, 1]];
    if (g.z.phase === 'spiel' && n % 2) { await tip('touchMove', pts); gegen++; }
    if (g.z.phase === 'aufschlag') await tip('touchMove', [[xZu(g, 120 + Math.sin(t) * 60), yU, 0], [xZu(g, 120 - Math.sin(t) * 60), yO, 1]]);
    if (g.z.phase === 'spiel' && bilder < 3 && g.z.stand[0] + g.z.stand[1] >= bilder * 2 && g.z.by > 90 && g.z.by < 230) await bild(page, '3-spiel-' + ++bilder);
    if (!pausiert && g.z.stand[0] + g.z.stand[1] >= 3 && g.z.phase === 'spiel') {
      pausiert = true; // dritter Finger tippt die Pausentaste, waehrend beide Daumen aufliegen
      await tip('touchStart', [...pts, [pb[2], pb[3], 2]]); await page.waitForTimeout(250);
      let p = await lage(page); ok(p.pause === true, 'Pausentaste haelt an (dritter Finger)'); await bild(page, '4-pause');
      await tip('touchMove', [[60, yU, 0], [300, yO, 1], [pb[2], pb[3], 2]]); await page.waitForTimeout(400);
      const q = await lage(page); ok(q.z.bx === p.z.bx && q.z.by === p.z.by && q.z.s[0] === p.z.s[0], 'in der Pause steht alles still');
      const w = await page.evaluate(() => { const r = document.querySelector('[aria-label="Weiter"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; });
      ok(w[2] >= 44 && w[3] >= 44, `Weiter-Taste ${w[2].toFixed(0)}x${w[3].toFixed(0)} px`);
      const tippe = async () => { await tip('touchEnd', []); await page.waitForTimeout(300); await tip('touchStart', [[w[0], w[1], 3]]); await page.waitForTimeout(60); await tip('touchEnd', []); await page.waitForTimeout(150); };
      await tippe(); await tip('touchStart', pts);
      p = await lage(page); ok(p.pause === false, 'Weiter setzt fort');
      // Seite geht in den Hintergrund
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
      await page.waitForTimeout(100); p = await lage(page); ok(p.pause === true, 'Hintergrund haelt an');
      await tippe(); p = await lage(page); ok(p.pause === false, 'Weiter nach dem Hintergrund');
      await tip('touchStart', pts);
    }
    n++; await page.waitForTimeout(12);
  }
  g = await lage(page);
  ok(g.z && g.z.phase === 'ende' && Math.max(...g.z.stand) === 7, 'Partie endet bei 7: ' + (g.z && g.z.stand.join(':')) + ` nach ${((Date.now() - t0) / 1000).toFixed(0)} s, ${gegen} Doppelbewegungen`);
  const stand = g.z.stand; await tip('touchEnd', []); await page.waitForTimeout(1800); await bild(page, '5-ende');
  await page.touchscreen.tap(195, 420); await page.waitForTimeout(200);
  const e = await page.evaluate(() => ({ erg: window.__erg, rest: document.querySelectorAll('.dd-wurzel, .dd-wurzel *').length, scroll: [scrollX, scrollY], zoom: visualViewport.scale }));
  ok(e.erg && e.erg.sieger === (stand[0] > stand[1] ? 0 : 1) && e.erg.stand.join() === stand.join(), 'Ergebnis ' + JSON.stringify(e.erg));
  ok(e.rest === 0, 'Flaeche ist weggeraeumt'); ok(e.scroll.join() === '0,0' && e.zoom === 1, 'nichts gescrollt oder gezoomt');
  await ctx.close();
}
// ---- 2. Abbruch ueber die Pause, mit „weniger Bewegung“ ----
{
  const { ctx, page } = await seite({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }, '?seed=2');
  const g = await lage(page); ok((667 - g.h) / 2 >= 60, `kleines Handy: Feld ${g.w.toFixed(0)}x${g.h.toFixed(0)}, Streifen ${Math.round((667 - g.h) / 2)} px`);
  ok(await page.evaluate(() => window.__ui.ruhig === true), '„weniger Bewegung“ erkannt');
  await page.touchscreen.tap(187, 333); await page.waitForTimeout(400); await bild(page, '6-klein-pause');
  await page.touchscreen.tap(...await page.evaluate(() => { const r = document.querySelector('[aria-label="Abbruch"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
  await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__erg === null && !document.querySelector('.dd-wurzel')), 'Abbruch liefert null und raeumt auf');
  await ctx.close();
}
// ---- 3. Rechner: A/D gegen Pfeiltasten, kurze Partie bis 2 ----
{
  const { ctx, page } = await seite({ viewport: { width: 1100, height: 760 } }, '?seed=3&bis=2');
  await bild(page, '7-rechner-warten');
  await page.keyboard.press('KeyA'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(200);
  let g = await lage(page); ok(g.z.phase !== 'warten', 'Tasten machen beide bereit');
  const unten = new Set(), t0 = Date.now(); let bewegt = [false, false];
  const halte = async (k, an) => { if (an && !unten.has(k)) { unten.add(k); await page.keyboard.down(k); } if (!an && unten.has(k)) { unten.delete(k); await page.keyboard.up(k); } };
  while (Date.now() - t0 < 90000) {
    g = await lage(page); if (!g.z || g.z.phase === 'ende') break;
    const d0 = g.z.bx - g.z.s[0], d1 = g.z.bx + 60 - g.z.s[1]; // oben zielt absichtlich daneben
    if (g.z.s[0] !== 120) bewegt[0] = true; if (g.z.s[1] !== 120) bewegt[1] = true;
    await halte('KeyA', d0 < -8); await halte('KeyD', d0 > 8); await halte('ArrowLeft', d1 < -8); await halte('ArrowRight', d1 > 8);
    await page.waitForTimeout(15);
  }
  for (const k of [...unten]) await halte(k, false);
  g = await lage(page); ok(g.z && g.z.phase === 'ende' && bewegt[0] && bewegt[1], 'Tastaturpartie endet: ' + (g.z && g.z.stand.join(':')));
  await bild(page, '8-rechner-ende'); await page.waitForTimeout(1700); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !!window.__erg && !document.querySelector('.dd-wurzel')), 'Eingabetaste beendet die Siegeranzeige');
  await ctx.close();
}
await browser.close();
ok(meldungen.length === 0, 'keine Fehler oder Warnungen in der Konsole' + (meldungen.length ? ': ' + meldungen.join(' | ') : ''));
console.log(fehler ? fehler + ' FEHLER' : 'alles in Ordnung'); process.exit(fehler ? 1 : 0);
