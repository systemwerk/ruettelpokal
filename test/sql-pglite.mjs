// Spielt server/bestenliste.sql in ein echtes Postgres im Arbeitsspeicher (PGlite) ein
// und prueft Regeln und Rechte. Nicht Teil von npm test, weil das Projekt ohne
// Abhaengigkeiten bleibt. Aufruf, PGlite liegt irgendwo ausserhalb:
//   PGLITE=/pfad/node_modules/@electric-sql/pglite/dist/index.js node test/sql-pglite.mjs
// Es ist Postgres, aber kein Supabase: die Rollen anon/authenticated werden hier
// nachgebaut, PostgREST (der Weg vom Handy zur Funktion) kommt nicht vor.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
if (!process.env.PGLITE) { console.log('uebersprungen: PGLITE nicht gesetzt'); process.exit(0); }
const { PGlite } = await import(pathToFileURL(process.env.PGLITE).href);
const sql = fs.readFileSync(new URL('../server/bestenliste.sql', import.meta.url), 'utf8');
const db = new PGlite(); let fehler = 0, n = 0;
const ok = (b, was) => { n++; if (!b) { fehler++; console.log('FEHLER', was); } };
const gleich = (a, b, was) => ok(JSON.stringify(a) === JSON.stringify(b), was + ': ' + JSON.stringify(a) + ' statt ' + JSON.stringify(b));
const scheitert = async (q, p, was) => { try { await db.query(q, p); ok(false, was + ' (ging durch)'); } catch (e) { n++; return e; } };
const melden = async (s, nm, w) => (await db.query('select public.rp_melden($1, $2, $3) as r', [s, nm, w])).rows[0].r;
const liste = async (s, k = 10) => (await db.query('select n, w::float8 as w from public.rp_liste($1, $2)', [s, k])).rows;

console.log((await db.query('select version() as v')).rows[0].v);
await db.exec('create role anon nologin; create role authenticated nologin;');
await db.exec(sql); await db.exec(sql); n++; // zweimal: wiederholbar
await db.exec("insert into public.rp_bestenliste (spiel, name, wert, zeit) values ('bob', 'ALT', 70, now() - interval '2 days')");
await db.exec(sql); gleich(await liste('bob'), [{ n: 'ALT', w: 70 }], 'Eintraege ueberleben erneutes Einspielen');
gleich((await db.query("select relrowsecurity as r from pg_class where relname = 'rp_bestenliste'")).rows[0].r, true, 'RLS ist an');
gleich((await db.query("select count(*)::int as c from pg_policies where tablename = 'rp_bestenliste'")).rows[0].c, 0, 'keine Policy');

await db.exec('set role anon');
for (const q of ['select * from public.rp_bestenliste', "insert into public.rp_bestenliste (spiel, name, wert) values ('bob', 'X', 50)", "update public.rp_bestenliste set wert = 46", 'delete from public.rp_bestenliste', 'truncate public.rp_bestenliste', 'select * from public.rp_regeln()'])
  await scheitert(q, [], 'anon darf nicht: ' + q);
gleich(await melden('bob', 'OMA', 62.571), { platz: 1, wert: 62.57 }, 'erster Eintrag, gerundet');
gleich(await melden('bob', 'TIM', 56.67), { platz: 1, wert: 56.67 }, 'niedriger gewinnt');
gleich(await melden('bob', 'OMA', 69), { platz: 2, wert: 62.57 }, 'schlechter aendert nichts');
gleich(await melden('bob', 'ANNA', 62.57), { platz: 3, wert: 62.57 }, 'Gleichstand: frueher steht vorn');
gleich(await melden('bob', 'OMA', 55), { platz: 1, wert: 55 }, 'Verbesserung ersetzt');
gleich(await liste('bob'), [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }, { n: 'ANNA', w: 62.57 }, { n: 'ALT', w: 70 }], 'Liste aufsteigend');
gleich(await liste('bob', 2), [{ n: 'OMA', w: 55 }, { n: 'TIM', w: 56.67 }], 'n begrenzt'); gleich((await liste('bob', -5)).length, 1, 'n mindestens 1'); gleich((await liste('bob', 9999)).length, 4, 'n hoechstens 50');
await melden('skisprung', 'TIM', 138.5); await melden('skisprung', 'OMA', 151); await melden('skisprung', 'LEO', 99); gleich(await melden('skisprung', 'LEO', 99), { platz: 3, wert: 99 }, 'gleicher Wert nochmal');
gleich(await liste('skisprung'), [{ n: 'OMA', w: 151 }, { n: 'TIM', w: 138.5 }, { n: 'LEO', w: 99 }], 'hoeher gewinnt');
gleich(await liste('gibtsnicht'), [], 'unbekannte Disziplin: leere Liste');
for (const [s, nm, w, was] of [['x', 'OMA', 58, 'Disziplin'], [null, 'OMA', 58, 'Disziplin null'], ['bob', 'oma', 58, 'Kleinschrift'], ['bob', '', 58, 'leer'], ['bob', 'ELFZEICHENXY', 58, 'zu lang'], ['bob', 'OMA ', 58, 'Leerzeichen am Ende'],
  ['bob', '<B>', 58, 'Sonderzeichen'], ['bob', "O'; DROP--", 58, 'SQL im Namen'], ['bob', null, 58, 'Name null'], ['bob', 'OMA', 3, 'zu klein'], ['bob', 'OMA', 601, 'zu gross'], ['bob', 'OMA', null, 'Wert null'], ['bob', 'OMA', 'NaN', 'NaN'], ['bob', 'OMA', 'Infinity', 'unendlich'], ['skisprung', 'OMA', -1, 'negativ']])
  await scheitert('select public.rp_melden($1, $2, $3)', [s, nm, w], 'abgelehnt: ' + was);
gleich((await liste('bob')).length, 4, 'nach Fehlversuchen unveraendert');
gleich(await melden('bob', 'JÜRG ß.-2', 59), { platz: 3, wert: 59 }, 'Umlaute, ß, Punkt, Strich, Ziffer gehen');
// Bremse zaehlt Zeilen, die in der letzten Minute neu oder verbessert wurden: bisher 7, 13 gehen noch
let durch = 0; for (let i = 0; i < 16; i++) { try { await melden('kajak', 'K' + i, 60 + i); durch++; } catch (e) { ok(e.code === '53400', 'Bremse meldet 53400, war ' + e.code); } }
gleich(durch, 13, 'Bremse: 20 je Minute');
gleich(await melden('bob', 'OMA', 80), { platz: 1, wert: 55 }, 'bei voller Bremse: nicht verbessertes Ergebnis nennt trotzdem den Platz');
await db.exec('reset role'); await db.exec("update public.rp_bestenliste set zeit = zeit - interval '2 minutes'"); 
// Obergrenze 200 Namen je Disziplin: der schlechteste weicht
await db.exec("insert into public.rp_bestenliste (spiel, name, wert, zeit) select 'pass', 'N' || i, 100 + i, now() - interval '3 days' from generate_series(1, 200) i");
await db.exec('set role anon');
gleich(await melden('pass', 'ZULANGSAM', 400), { platz: null, wert: 400 }, 'volle Liste: schlechter als alle kommt nicht hinein');
gleich(await melden('pass', 'FLOTT', 90), { platz: 1, wert: 90 }, 'volle Liste: besser kommt hinein');
await db.exec('reset role');
gleich((await db.query("select count(*)::int as c, max(wert)::float8 as m from public.rp_bestenliste where spiel = 'pass'")).rows[0], { c: 200, m: 299 }, 'es bleiben 200, der schlechteste ist weg');
gleich((await db.query("select column_name as c from information_schema.columns where table_name = 'rp_bestenliste' order by ordinal_position")).rows.map(r => r.c), ['spiel', 'name', 'wert', 'zeit'], 'gespeichert: nur vier Spalten');
// Tagesbremse
await db.exec("delete from public.rp_bestenliste; insert into public.rp_bestenliste (spiel, name, wert, zeit) select s, 'T' || i, 100 + i, now() - interval '2 hours' from generate_series(1, 200) i, (values ('pass'), ('nacht')) v(s)");
await db.exec('set role anon'); const e = await scheitert('select public.rp_melden($1, $2, $3)', ['bob', 'OMA', 58], 'Tagesbremse bei 400'); ok(e && e.code === '53400', 'Tagesbremse meldet 53400');
console.log(fehler ? fehler + ' FEHLER' : 'sql: ' + n + ' Prüfungen in Ordnung'); process.exit(fehler ? 1 : 0);
