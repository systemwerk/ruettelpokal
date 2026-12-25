// Klickt sich im echten Chrome durch Titel, Pokal, Pause und Herausforderung.
//   PLAYWRIGHT=/pfad/node_modules node test/oberflaeche.mjs [bildordner]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire((process.env.PLAYWRIGHT || process.cwd()) + '/x.js')('playwright');
const W = path.resolve(import.meta.dirname, '..'), ziel = process.argv[2]; const ART = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, a) => { const p = path.join(W, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(W) || !fs.existsSync(p)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': ART[p.split('.').pop()] || 'text/plain' }); a.end(fs.readFileSync(p)); }).listen(0);
const URL0 = `http://127.0.0.1:${srv.address().port}/`; const br = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }); let fehler = 0;
const pruef = (ok, was) => { console.log(ok ? 'ok    ' : 'FEHLER', was); if (!ok) fehler++; };
const geraete = { hoch: [390, 664], klein: [375, 548], schmal: [320, 480], quer: [844, 340], pult: [1280, 800] };
async function neu(name, hash = '', ctx) {
  const [width, height] = geraete[name]; const c = ctx || await br.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: name !== 'pult', isMobile: name !== 'pult', locale: 'de-DE' });
  const s = await c.newPage(); s.on('pageerror', e => { pruef(false, name + ' Skriptfehler: ' + e.message); }); s.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) pruef(false, name + ' Konsole: ' + m.text()); });
  await s.goto(URL0 + hash); const bild = async n => { if (ziel) await s.screenshot({ path: `${ziel}/${name}-${n}.png` }); };
  const druecke = t => s.locator('button.taste', { hasText: t }).first().click();
  const passt = async n => { const d = await s.evaluate(() => { const d = document.querySelector('#deck'), r = d.getBoundingClientRect(), k = [...document.querySelectorAll('#deck .taste, #deck input, #leiste button:not([hidden])')].map(e => [e.textContent, e.getBoundingClientRect()]); return { ueber: k.filter(([, b]) => b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1).map(x => x[0]), klein: k.filter(([, b]) => b.height < 43.5 || b.width < 43.5).map(x => x[0]), breit: [...document.querySelectorAll('.taste span')].filter(e => e.scrollWidth > e.parentElement.clientWidth + 1).map(e => e.textContent), ueberlappt: (() => { const o = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i][1], b = k[j][1]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push(k[i][0] + '/' + k[j][0]); } return o; })() }; });
    pruef(!d.ueber.length && !d.klein.length && !d.breit.length && !d.ueberlappt.length, `${name} ${n} passt ${JSON.stringify(d)}`); };
  return { s, c, bild, druecke, passt };
}
const teil = process.env.TEIL || 'alles';
if (teil === 'alles') for (const g of Object.keys(geraete)) {
  const { s, c, bild, druecke, passt } = await neu(g); await s.waitForTimeout(300); await bild('0-an'); await passt('Einschalten');
  await druecke('Einschalten'); await s.locator('.taste', { hasText: 'Neuer Pokal' }).waitFor(); await s.waitForTimeout(900); await bild('1-titel'); await passt('Titel');
  await druecke('Neuer Pokal'); const ein = s.locator('input'); for (const n of ['Oma', 'Jürgen', 'Zoé 😀']) { await ein.fill(n); await ein.press('Enter'); } await ein.fill('Oma'); await ein.press('Enter');
  pruef((await s.locator('.meldung').textContent()).includes('schon dabei'), g + ' doppelter Name abgelehnt'); await ein.fill(''); await ein.blur(); await s.waitForTimeout(200); await bild('2-namen'); await passt('Namen');
  await druecke('Weiter'); await s.waitForTimeout(300); await bild('3-programm'); await passt('Programm'); await druecke('Winter'); await s.waitForTimeout(300); await bild('4-reihum'); await passt('Reihum');
  await druecke('Ich bin'); await s.waitForTimeout(200); await bild('5-anleitung'); await passt('Anleitung'); await druecke('Los'); await s.waitForTimeout(600); await bild('6-spiel'); 
  pruef(await s.locator('.daumen').count() === 2, g + ' zwei Daumentasten'); await s.locator('#stopp').click(); await s.waitForTimeout(150); await bild('7-pause'); await passt('Pause'); await druecke('Zum Titel');
  await s.locator('.taste', { hasText: 'Pokal fortsetzen' }).waitFor(); pruef(true, g + ' Pokal bleibt gespeichert'); await passt('Titel mit Fortsetzen'); await bild('8-fort');
  await druecke('Eine Disziplin'); await ein.fill('Leo'); await druecke('Weiter'); await s.locator('.neun').waitFor(); await s.waitForTimeout(200); await bild('9-neun'); await passt('Neun'); await s.keyboard.press('Escape'); await druecke('Rekorde'); await s.waitForTimeout(200); await bild('10-rekorde'); await passt('Rekorde'); await c.close();
}
for (const gruppe of teil === 'alles' ? ['Winter'] : teil === 'pokal' ? ['Winter', 'Sommer', 'Rennen'] : []) { // Ganzer Pokal zu zweit, im Zeitraffer und blind getippt
  const c = await br.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'de-DE' });
  await c.addInitScript(() => { let z = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => o(() => { z += 60; f(z); }); performance.now = () => z; });
  const { s, bild, druecke } = await neu('hoch', '', c); await druecke('Einschalten'); await druecke('Neuer Pokal'); for (const n of ['Oma', 'Leo']) { await s.locator('input').fill(n); await s.locator('input').press('Enter'); } await druecke('Weiter'); await druecke(gruppe);
  const cdp = await c.newCDPSession(s), bis = Date.now() + 240000; let i = 0, gesehen = 0, da = false;
  while (Date.now() < bis && !da) {
    if (await s.locator('.daumen').count()) { const x = i++ & 1 ? 300 : 90; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: 560, id: 1 }] }); await s.waitForTimeout(30); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.waitForTimeout(30); continue; }
    const k = s.locator('#deck .taste').first(), t = await k.textContent({ timeout: 3000 }).catch(() => ''); if (t.startsWith('Revanche')) { da = true; break; } if (/^(Weiter|Nächste|Zur Sieger)/.test(t)) { await s.waitForTimeout(400); await bild(`p-${gruppe}-${gesehen++}`); } await k.click({ timeout: 2000 }).catch(() => {}); await s.waitForTimeout(60);
  }
  await s.waitForTimeout(700); await bild(`p-${gruppe}-ehrung`); pruef(da && /geht an (OMA|LEO)/.test(await s.locator('#ansage').textContent()), `${gruppe}-Pokal zu zweit bis zur Siegerehrung, ${gesehen} Tafeln: ${await s.locator('#ansage').textContent()}`); pruef(!(await s.evaluate(() => localStorage.rp_pokal)), gruppe + ' gespeicherter Pokal ist aufgeräumt'); await c.close();
}
if (teil === 'alles') { // Herausforderung annehmen und ein ganzes Rennen mit zwei Fingern fahren
  const { s, c, bild, druecke } = await neu('hoch', '#d=sprint&p=10.02&n=OMA&s=77'); await druecke('Einschalten'); await s.locator('.taste', { hasText: 'Annehmen' }).waitFor(); await s.waitForTimeout(500); await bild('h1-fordert'); pruef(!(await s.evaluate(() => location.hash)), 'Link aus der Adresse genommen');
  await druecke('Annehmen'); await s.locator('input').fill('Leo'); await druecke('Weiter'); await druecke('Los'); const cdp = await c.newCDPSession(s); let i = 0; const ende = Date.now() + 100000;
  while (Date.now() < ende && await s.locator('.daumen').count()) { const x = i++ & 1 ? 300 : 90; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: 560, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.waitForTimeout(45); if (i === 120) await bild('h2-lauf'); }
  await s.locator('.taste', { hasText: 'Zurückschicken' }).waitFor({ timeout: 5000 }); await s.waitForTimeout(700); await bild('h3-ergebnis'); const r = await s.evaluate(() => JSON.parse(localStorage.rp_rekorde).sprint); pruef(r?.length === 1 && r[0].n === 'LEO' && r[0].w > 8 && r[0].w < 40, 'Rekord gespeichert ' + JSON.stringify(r)); await c.close();
}
if (teil === 'alles') for (const h of ['#d=bob&p=abc&n=X&s=1', '#d=quatsch&p=1&n=X&s=1', '#d=bob&p=60&n=%3Cimg%20src=x%3E&s=1', '#%E0%A4%A']) { const { s, c, druecke } = await neu('hoch', h); await druecke('Einschalten'); await s.waitForTimeout(1700); pruef(await s.locator('img').count() === 0 && await s.locator('.taste').count() > 0, 'kaputter Link ' + h); await c.close(); }
await br.close(); srv.close(); console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung'); process.exit(fehler ? 1 : 0);
