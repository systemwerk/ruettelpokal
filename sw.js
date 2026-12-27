// Start ohne Netz: immer zuerst das Netz fragen, nur bei Ausfall den Zwischenspeicher nehmen.
// Neue Dateien hier eintragen. Was (noch) fehlt, wird uebersprungen.
const DATEIEN = [
  './', 'style.css', 'manifest.webmanifest', 'fonts/ruettel-hoch.woff2', 'bilder/zeichen-192.png', 'bilder/zeichen-180.png',
  'js/main.js', 'js/stand.js', 'js/gfx.js', 'js/bilder.js', 'js/font.js', 'js/flagge.js', 'js/symbole.js', 'js/ton.js', 'js/zufall.js',
  'js/spiele/alle.js', 'js/spiele/teile.js', 'js/spiele/skisprung.js', 'js/spiele/biathlon.js', 'js/spiele/bob.js', 'js/spiele/sprint.js',
  'js/spiele/turmsprung.js', 'js/spiele/kajak.js', 'js/spiele/schwimmen.js', 'js/spiele/rennen.js',
  'js/pong.js', 'js/zimmerspiele.js', 'js/bestenliste.js', 'js/bestenliste-zugang.js',
];
// Unter derselben Adresse liegen weitere Projekte, deshalb nur Speicher mit eigenem Vorsatz anfassen.
const VORSATZ = 'ruettelpokal-', SPEICHER = VORSATZ + '1';
const GEDULD = 5000; // so lange darf die Startseite auf ein zaehes Netz warten

const ORT = self.registration.scope, LISTE = new Set(DATEIEN.map(d => new URL(d, ORT).href));
const ausSpeicher = new Set(); // Seiten, die aus dem Speicher gestartet sind: die bekommen auch ihre Module von dort
const warte = ms => new Promise(ok => setTimeout(ok, ms));
// 'no-cache' fragt beim Server nach, statt eine bis zu zehn Minuten alte Kopie zu nehmen
const holen = async (a, signal) => { const r = await fetch(a, { cache: 'no-cache', signal }); if (r.status >= 500) throw new Error('Server meldet ' + r.status); return r; };
const gemerkt = async a => (await caches.open(SPEICHER)).match(a, { ignoreSearch: true, ignoreVary: true });

// Erst alles vollstaendig laden, dann ablegen: Bricht das Netz ab, bleibt der alte Stand ganz.
async function vorladen() {
  const neu = await Promise.all([...LISTE].map(async u => { const r = await holen(u); if (!r.ok) return null; await r.clone().arrayBuffer(); return [u, r]; }));
  const c = await caches.open(SPEICHER); await Promise.all(neu.filter(Boolean).map(([u, r]) => c.put(u, r)));
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(vorladen()); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(VORSATZ) && n !== SPEICHER) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(ORT)) return; // Fremdes laeuft unberuehrt weiter
  if (e.request.mode !== 'navigate') { e.respondWith(datei(e)); return; }
  const stopp = new AbortController(), netz = holen(e.request, stopp.signal);
  e.respondWith(seite(e, netz, stopp));
  // Nach jedem Start mit Netz den ganzen Satz auffrischen, etwas spaeter, damit das Spiel zuerst laedt
  e.waitUntil(netz.then(async r => { if (r.ok) { await warte(3000); await vorladen(); } }).catch(() => {}));
});
async function seite(e, netz, stopp) {
  const r = await Promise.race([netz, warte(GEDULD)]).catch(() => null); if (r) return r;
  const alt = await gemerkt(e.request) || await gemerkt(ORT); if (!alt) return netz;
  stopp.abort(); // sonst haelt die haengende Anfrage auch den naechsten Start auf
  ausSpeicher.add(e.resultingClientId); return alt;
}
async function datei(e) {
  const alt = ausSpeicher.has(e.clientId) && await gemerkt(e.request); if (alt) return alt;
  try {
    const r = await holen(e.request), u = e.request.url;
    if (r.ok && !LISTE.has(u) && !u.includes('?')) { const k = r.clone(); e.waitUntil(caches.open(SPEICHER).then(c => c.put(u, k))); } // fehlt oben in der Liste: trotzdem merken
    return r;
  } catch (f) { const g = await gemerkt(e.request); if (g) return g; throw f; }
}
