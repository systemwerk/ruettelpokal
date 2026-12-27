// Bestenliste gegen die lokale Attrappe: node test/bestenliste.mjs
import fs from 'node:fs'; import net from 'node:net';
import * as bl from '../js/bestenliste.js'; import { buf } from '../js/gfx.js'; import { SPIELE } from '../js/spiele/alle.js';
import { attrappe } from './attrappe.mjs';
let fehler = 0, n = 0;
const ok = (b, was) => { n++; if (!b) { fehler++; console.log('FEHLER', was); } };
const gleich = (a, b, was) => ok(JSON.stringify(a) === JSON.stringify(b), was + ': ' + JSON.stringify(a) + ' statt ' + JSON.stringify(b));
const dauer = async f => { const t = Date.now(); const r = await f(); return [r, Date.now() - t]; };

// --- ohne Zugang: alles aus, kein Netz ---
let rufe = 0; bl.einrichten({ adresse: '', schluessel: '', holen: () => { rufe++; throw new Error('darf nicht'); } });
ok(bl.aktiv() === false, 'ohne Zugang nicht aktiv');
gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 58 }), null, 'melden ohne Zugang');
gleich(await bl.liste('bob'), null, 'liste ohne Zugang'); ok(rufe === 0, 'ohne Zugang kein Netzaufruf');
bl.einrichten({ adresse: 'http://boese.example', schluessel: 'x' }); ok(!bl.aktiv(), 'unverschluesselte fremde Adresse zaehlt nicht');
bl.einrichten({ adresse: 'https://x.supabase.co', schluessel: '' }); ok(!bl.aktiv(), 'Adresse ohne Schluessel zaehlt nicht');

// --- Regeln ohne Netz ---
gleich(bl.nameFuer(' jürgen '), 'JÜRGEN', 'Name wird Grossschrift'); gleich(bl.nameFuer('MAXIMILIAN'), 'MAXIMILIAN', '10 Zeichen gehen');
for (const s of ['', '   ', 'MAXIMILIANS', '<B>', '-OMA', 'A★B', null, undefined]) gleich(bl.nameFuer(s), '', 'Name abgelehnt ' + String(s));
ok(bl.wertOk('bob', 56.67) && !bl.wertOk('bob', 3) && !bl.wertOk('bob', NaN) && !bl.wertOk('bob', Infinity) && !bl.wertOk('bob', '58') && !bl.wertOk('gibtsnicht', 58), 'wertOk');
gleich(Object.keys(bl.GRENZEN), SPIELE.map(s => s.id), 'Grenzen fuer genau die Disziplinen des Spiels');
for (const s of SPIELE) ok(s.medaillen.every(m => bl.wertOk(s, m)), 'Medaillenwerte liegen im Bereich: ' + s.id);
// dieselben Zahlen in SQL und Attrappe
const sql = fs.readFileSync(new URL('../server/bestenliste.sql', import.meta.url), 'utf8'), ausSql = {};
for (const m of sql.matchAll(/\('(\w+)',\s*(-?1),\s*([\d.]+),\s*([\d.]+)\)/g)) ausSql[m[1]] = [+m[2], +m[3], +m[4]];
gleich(ausSql, Object.fromEntries(SPIELE.map(s => [s.id, [s.besser, ...bl.GRENZEN[s.id]]])), 'SQL-Regeln gleich Spielregeln');
ok(sql.includes("'^[A-Z0-9ÄÖÜß][A-Z0-9ÄÖÜß .-]{0,9}$'"), 'SQL prueft denselben Namens-Zeichensatz');
gleich(bl.ordne('bob', [{ n: 'A', w: 70 }, { n: 'B', w: 60 }, { n: 'A', w: 58 }, { n: 'C', w: 60 }, { n: 'X', w: 1 }, { n: '', w: 60 }, { n: 'D', w: null }, null]),
  [{ n: 'A', w: 58 }, { n: 'B', w: 60 }, { n: 'C', w: 60 }], 'ordne: niedriger gewinnt, je Name das beste, Muell raus');
gleich(bl.ordne('skisprung', [{ n: 'A', w: 100 }, { n: 'B', w: '140.5' }, { n: 'A', w: 150 }], 1), [{ n: 'A', w: 150 }], 'ordne: hoeher gewinnt, n begrenzt');

// --- gegen die Attrappe ---
let jetzt = 1e12; const a = attrappe({ uhr: () => jetzt }); const adresse = await a.start();
bl.einrichten({ adresse, schluessel: 'attrappe', holen: null, limit: 5000 }); ok(bl.aktiv(), 'mit Zugang aktiv');
gleich(await bl.liste('bob'), [], 'leere Liste ist [] und nicht null');
gleich(await bl.melden({ spiel: 'bob', name: 'oma', wert: 62.571 }), { platz: 1, wert: 62.57 }, 'erster Eintrag, gerundet');
gleich(JSON.parse(a.st.rufe.at(-1).roh), { p_spiel: 'bob', p_name: 'OMA', p_wert: 62.57 }, 'gesendet wird nur Disziplin, Name, Wert');
ok(a.st.rufe.at(-1).kopf.apikey === 'attrappe' && !a.st.rufe.at(-1).kopf.cookie && !a.st.rufe.at(-1).kopf.referer, 'Kopfzeilen: Schluessel ja, Cookie und Herkunftsseite nein');
jetzt += 1000; gleich(await bl.melden({ spiel: 'bob', name: 'TIM', wert: 56.67 }), { platz: 1, wert: 56.67 }, 'schneller ist vorn (niedriger gewinnt)');
jetzt += 1000; gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 70 }), { platz: 2, wert: 62.57 }, 'schlechteres Ergebnis aendert nichts');
jetzt += 1000; gleich(await bl.melden({ spiel: 'bob', name: 'ANNA', wert: 62.57 }), { platz: 3, wert: 62.57 }, 'Gleichstand: wer frueher war, steht vorn');
jetzt += 1000; gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 55 }), { platz: 1, wert: 55 }, 'Verbesserung ersetzt den alten Wert');
gleich(await bl.liste('bob'), [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }, { n: 'ANNA', w: 62.57 }], 'Liste bob aufsteigend');
gleich(await bl.liste('bob', 2), [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }], 'Liste auf n begrenzt');
gleich(await bl.liste(SPIELE[2]), await bl.liste('bob'), 'Spiel als Objekt geht auch');
for (const [nm, w] of [['TIM', 138.5], ['OMA', 151], ['LEO', 99]]) { jetzt += 1000; await bl.melden({ spiel: 'skisprung', name: nm, wert: w }); }
gleich(await bl.liste('skisprung'), [{ n: 'OMA', w: 151 }, { n: 'TIM', w: 138.5 }, { n: 'LEO', w: 99 }], 'Liste skisprung absteigend (hoeher gewinnt)');
gleich((await bl.liste('bob')).length, 3, 'Disziplinen bleiben getrennt');

// ungueltige Werte: schon das Modul lehnt ab, ohne Netz
let vorher = a.st.rufe.length;
for (const e of [{ spiel: 'bob', name: 'OMA', wert: 3 }, { spiel: 'bob', name: 'OMA', wert: 9999 }, { spiel: 'bob', name: 'OMA', wert: NaN }, { spiel: 'bob', name: 'OMA', wert: '58' },
  { spiel: 'bob', name: 'OMA', wert: -Infinity }, { spiel: 'gibtsnicht', name: 'OMA', wert: 58 }, { spiel: 'bob', name: '', wert: 58 }, { spiel: 'bob', name: 'ELFZEICHENXY', wert: 58 },
  { spiel: 'bob', name: '<SCRIPT>', wert: 58 }, { spiel: 'skisprung', name: 'OMA', wert: 251 }, {}, undefined])
  gleich(await bl.melden(e), null, 'abgelehnt ' + JSON.stringify(e));
ok(a.st.rufe.length === vorher, 'ungueltige Eintraege gehen gar nicht erst ins Netz');
// und die Gegenstelle lehnt dasselbe ab, wenn jemand am Modul vorbei schickt
const direkt = async d => (await fetch(adresse + '/rest/v1/rpc/rp_melden', { method: 'POST', headers: { apikey: 'attrappe', 'Content-Type': 'application/json' }, body: JSON.stringify(d) })).status;
for (const d of [{ p_spiel: 'bob', p_name: 'OMA', p_wert: 3 }, { p_spiel: 'x', p_name: 'OMA', p_wert: 58 }, { p_spiel: 'bob', p_name: 'oma', p_wert: 58 }, { p_spiel: 'bob', p_name: 'ELFZEICHENXY', p_wert: 58 }, { p_spiel: 'bob', p_name: 'OMA', p_wert: '58' }, { p_spiel: 'bob', p_name: 'OMA ', p_wert: 58 }])
  ok(await direkt(d) === 400, 'Gegenstelle lehnt ab ' + JSON.stringify(d));
gleich((await bl.liste('bob')).length, 3, 'nach den Fehlversuchen unveraendert');
// unbrauchbare Antworten
a.st.art = 'kaputt'; gleich(await bl.liste('bob'), null, 'Antwort ohne JSON'); gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 50 }), null, 'melden bei Antwort ohne JSON');
a.st.art = 'fehler'; gleich(await bl.liste('bob'), null, 'Serverfehler'); a.st.art = 'gut';
bl.einrichten({ schluessel: 'falsch' }); gleich(await bl.liste('bob'), null, 'falscher Schluessel'); bl.einrichten({ schluessel: 'attrappe' });
bl.einrichten({ holen: async () => ({ ok: true, json: async () => [{ n: 'B', w: 60 }, { n: 'A', w: 58 }, { n: '<I>', w: 50 }, { n: 'C', w: -5 }, 7] }) });
gleich(await bl.liste('bob'), [{ n: 'A', w: 58 }, { n: 'B', w: 60 }], 'fremde Antwort wird gesiebt und neu sortiert');
bl.einrichten({ holen: async () => ({ ok: true, json: async () => ({ platz: 'eins' }) }) }); gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 50 }), null, 'Platz ohne Zahl');
bl.einrichten({ holen: () => { throw new Error('bumm'); } }); gleich(await bl.liste('bob'), null, 'holen wirft sofort');
bl.einrichten({ holen: null });

// Bremse: hoechstens 20 Schreibvorgaenge je Minute
jetzt += 120000; let durch = 0; for (let i = 0; i < 25; i++) if (await bl.melden({ spiel: 'kajak', name: 'K' + i, wert: 60 + i })) durch++;
gleich(durch, 20, 'Bremse laesst 20 je Minute durch'); jetzt += 61000; ok(await bl.melden({ spiel: 'kajak', name: 'SPAETER', wert: 99 }), 'nach einer Minute geht es weiter');

// Zeitlimit: Gegenstelle antwortet nie
a.st.art = 'haengt'; bl.einrichten({ limit: 300 });
let [r, ms] = await dauer(() => bl.liste('bob')); ok(r === null && ms >= 250 && ms < 1500, 'liste bricht nach dem Zeitlimit ab (' + ms + ' ms)');
[r, ms] = await dauer(() => bl.melden({ spiel: 'bob', name: 'OMA', wert: 50 })); ok(r === null && ms < 1500, 'melden bricht nach dem Zeitlimit ab (' + ms + ' ms)');
bl.einrichten({ holen: () => new Promise(() => {}) }); [r, ms] = await dauer(() => bl.liste('bob')); ok(r === null && ms < 1500, 'auch wenn der Abruf das Abbrechen missachtet (' + ms + ' ms)');
bl.einrichten({ holen: null, limit: 5000 }); a.st.art = 'gut';
ok(bl.aktiv() && (await bl.liste('bob')).length === 3, 'Standard-Zeitlimit 5 s, danach geht es normal weiter');
await a.stopp();

// Netz weg: niemand hoert an der Adresse
[r, ms] = await dauer(() => bl.liste('bob')); ok(r === null && ms < 4000, 'Netz weg: liste null (' + ms + ' ms)');
gleich(await bl.melden({ spiel: 'bob', name: 'OMA', wert: 50 }), null, 'Netz weg: melden null');
const frei = await new Promise(res => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
bl.einrichten({ adresse: 'http://127.0.0.1:' + frei }); gleich(await bl.liste('bob'), null, 'Netz weg: fremder toter Port');

// Tafel: alle Zustaende zeichnen ohne Fehler und sehen verschieden aus
const bilder = [undefined, null, [], [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }]].map(e => { bl.malListe('bob', e, 1, 'TIM'); return Buffer.from(buf).toString('latin1'); });
ok(new Set(bilder).size === 4, 'vier Zustaende, vier Bilder');
bl.malListe('bob', [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }], 1, 'OMA'); ok(Buffer.from(buf).toString('latin1') !== bilder[3], 'eigener Name wird hervorgehoben');
for (const s of SPIELE) bl.malListe(s, Array.from({ length: 10 }, (_, i) => ({ n: 'MAXIMILIAN', w: bl.GRENZEN[s.id][1] })), 2, 'X', { platz: 187, wert: bl.GRENZEN[s.id][0] });
bl.malListe('gibtsnicht', [], 0); bl.malListe(null, 'quatsch', NaN, null); n++;
ok(typeof bl.HINWEIS === 'string' && bl.HINWEIS.length <= 40, 'Hinweis passt in eine Bildzeile');

console.log(fehler ? fehler + ' FEHLER' : 'bestenliste: ' + n + ' Prüfungen in Ordnung');
process.exit(fehler ? 1 : 0);
