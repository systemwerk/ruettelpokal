// Bestenliste ueber Handys hinweg. Der Speicher im Netz ist freiwillig: ohne
// Zugang (js/bestenliste-zugang.js leer) ist aktiv() false und nichts passiert.
// Kein Aufruf wirft, keiner dauert laenger als das Zeitlimit. Eingetragen wird
// nur, wenn das Spiel melden() ruft, also auf ausdruecklichen Tastendruck.
// Gesendet werden genau drei Dinge: Disziplin, Name, Wert.
import * as g from './gfx.js';
import { norm } from './font.js';
import { malFlagge } from './flagge.js';
import { SPIELE } from './spiele/alle.js';
import { ADRESSE, SCHLUESSEL } from './bestenliste-zugang.js';
const { W } = g;

export const HINWEIS = 'ÖFFENTLICH SICHTBAR. SPITZNAME REICHT.';

// Moeglicher Wertebereich je Disziplin [von, bis]. Dieselben Zahlen stehen in
// server/bestenliste.sql (rp_regeln); test/bestenliste.mjs prueft den Gleichstand.
// Bemessen an den Probelaeufen aus test/bots.mjs, mit reichlich Luft.
export const GRENZEN = {
  skisprung: [0, 250], biathlon: [40, 600], bob: [45, 600], sprint: [8.5, 60], turmsprung: [0, 600],
  kajak: [40, 600], schwimmen: [42, 600], kueste: [45, 600], pass: [48, 600], nacht: [45, 600]
};
const NAME = /^[A-Z0-9ÄÖÜß][A-Z0-9ÄÖÜß .-]{0,9}$/u;
const finde = s => (s && typeof s === 'object') ? SPIELE.find(x => x.id === s.id) : SPIELE.find(x => x.id === s);
const rund = v => Math.round(v * 100) / 100;

// Name, wie er in der Liste steht: Zeichensatz des Spiels, 1 bis 10 Zeichen. '' = nicht eintragbar.
export function nameFuer(roh) {
  const n = norm(roh ?? '').replace(/\s+/g, ' ').trim();
  return NAME.test(n) ? n : '';
}
export function wertOk(spiel, wert) {
  const sp = finde(spiel), gr = sp && GRENZEN[sp.id];
  return !!gr && typeof wert === 'number' && Number.isFinite(wert) && rund(wert) >= gr[0] && rund(wert) <= gr[1];
}
// Bestes zuerst, je Name nur das beste Ergebnis, Unbrauchbares faellt weg.
export function ordne(spiel, eintraege, n = 10) {
  const sp = finde(spiel); if (!sp || !Array.isArray(eintraege)) return [];
  const best = new Map();
  eintraege.forEach((e, i) => {
    const name = nameFuer(e && e.n), w = e && typeof e.w !== 'boolean' && e.w !== null && e.w !== '' ? Number(e.w) : NaN;
    if (!name || !wertOk(sp, w)) return;
    const a = best.get(name);
    if (!a || sp.besser * (w - a.w) > 0) best.set(name, { n: name, w, i });
  });
  return [...best.values()].sort((a, b) => sp.besser * (b.w - a.w) || a.i - b.i).slice(0, Math.max(0, n)).map(({ n, w }) => ({ n, w }));
}

// ---------- Netz ----------
const z = { adresse: ADRESSE, schluessel: SCHLUESSEL, holen: null, limit: 5000 };
// Nur fuer Tests und die lokale Attrappe (test/attrappe.mjs).
export function einrichten(o = {}) { Object.assign(z, o); z.adresse = String(z.adresse || '').replace(/\/+$/, ''); }
einrichten();
export function aktiv() {
  return !!z.schluessel && /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:|$))/.test(z.adresse);
}
async function ruf(fn, daten) {
  if (!aktiv()) return null;
  let uhr; const ab = typeof AbortController === 'function' ? new AbortController() : null;
  try {
    const kopf = { 'Content-Type': 'application/json', apikey: z.schluessel };
    if (z.schluessel.startsWith('eyJ')) kopf.Authorization = 'Bearer ' + z.schluessel; // alte Schluesselform
    const arbeit = (async () => {
      const a = await (z.holen || fetch)(z.adresse + '/rest/v1/rpc/' + fn, { method: 'POST', headers: kopf, body: JSON.stringify(daten),
        signal: ab ? ab.signal : undefined, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      return a && a.ok ? await a.json() : null;
    })();
    arbeit.catch(() => {});
    const ende = new Promise(r => { uhr = setTimeout(() => { if (ab) ab.abort(); r(null); }, z.limit); });
    return (await Promise.race([arbeit, ende])) ?? null;
  } catch { return null; } finally { clearTimeout(uhr); }
}
// Traegt ein Ergebnis ein. { platz, wert }: Platz des Namens und sein bester Wert dort. null: nicht eingetragen.
export async function melden({ spiel, name, wert } = {}) {
  try {
    const sp = finde(spiel), n = nameFuer(name);
    if (!sp || !n || !wertOk(sp, wert)) return null;
    const a = await ruf('rp_melden', { p_spiel: sp.id, p_name: n, p_wert: rund(wert) });
    const platz = a && a.platz;
    if (!Number.isInteger(platz) || platz < 1) return null;
    return { platz, wert: wertOk(sp, Number(a.wert)) ? Number(a.wert) : rund(wert) };
  } catch { return null; }
}
// [{ n, w }], bestes zuerst; [] = noch leer; null = Fehler oder kein Speicher.
export async function liste(spiel, n = 10) {
  try {
    const sp = finde(spiel); n = Math.min(50, Math.max(1, n | 0 || 10));
    if (!sp) return null;
    const a = await ruf('rp_liste', { p_spiel: sp.id, p_n: n });
    return Array.isArray(a) ? ordne(sp, a, n) : null;
  } catch { return null; }
}

// ---------- Tafel ----------
// eintraege: Feld = Liste zeigen ([] = noch leer), null = keine Verbindung, undefined = laedt.
// eigen (freiwillig): { platz, wert } aus melden(); steht der eigene Name nicht unter den
// ersten zehn, bekommt er mit seinem Platz die letzte Zeile.
export function malListe(spiel, eintraege, t = 0, eigenerName = '', eigen = null) {
  const sp = finde(spiel), ich = nameFuer(eigenerName);
  g.cls(6); g.rect(0, 0, W, 24, 0); g.gross(sp ? sp.name : 'BESTENLISTE', 160, 4, 7, { m: 'm' });
  g.text('BESTENLISTE', 160, 28, sp ? [3, 7, 10][sp.gruppe] : 14, { m: 'm' });
  const meldung = (a, b, f) => { g.rect(40, 92, 240, 64, 0); g.rahmen(40, 92, 240, 64, f); g.hoch(a, 160, 104, f, { m: 'm' }); g.text(b, 160, 134, 15, { m: 'm' }); };
  if (eintraege === undefined) return meldung('LÄDT' + '.'.repeat(1 + (t * 3 | 0) % 3).padEnd(3), 'EINEN MOMENT', 14);
  if (!sp || !Array.isArray(eintraege)) return meldung('KEINE VERBINDUNG', 'SPÄTER NOCH EINMAL VERSUCHEN', 10);
  if (!eintraege.length) return meldung('NOCH LEER', 'PLATZ 1 IST ZU HABEN', 7);
  // Zehn Zeilen. Steht der eigene Name nicht unter den ersten zehn, gehoert ihm die letzte Zeile.
  const zeilen = eintraege.slice(0, 10).map((e, i) => ({ ...e, platz: i + 1 }));
  if (ich && !zeilen.some(e => e.n === ich) && eigen && Number.isInteger(eigen.platz) && eigen.platz > zeilen.length && wertOk(sp, eigen.wert)) {
    if (zeilen.length === 10) zeilen.pop();
    zeilen.push({ n: ich, w: eigen.wert, platz: eigen.platz });
  }
  zeilen.forEach((e, i) => {
    const y = 38 + i * 20, meins = !!ich && e.n === ich;
    g.rect(4, y, 312, 20, meins ? 2 : i & 1 ? 6 : 0);
    if (meins) { g.rahmen(4, y, 312, 20, 7, 1); g.text('▶', 5, y + 7, 7); }
    g.hoch(e.platz + '.', 46, y + 4, [7, 15, 10][e.platz - 1] ?? 14, { m: 'r' });
    malFlagge(e.n, 54, y + 7, 1);
    g.hoch(e.n, 74, y + 4, meins ? 7 : 15);
    g.hoch(sp.wert(e.w), 310, y + 4, 1, { m: 'r' });
  });
}
