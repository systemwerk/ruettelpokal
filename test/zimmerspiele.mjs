// Prueft Medaillen, Zweierlaeufe und Doppelbild; mit Dateiname legt es einen Kontaktbogen der Bilder ab.
//   node test/zimmerspiele.mjs [bild.png]
import assert from 'node:assert/strict'; import * as o from '../js/zimmerspiele.js'; import { buf } from '../js/gfx.js'; import { SPIELE, spielMit } from '../js/spiele/alle.js'; import { flagge } from '../js/flagge.js';
const e = (...w) => w.map(w => ({ w })), hoch = spielMit('turmsprung'), tief = spielMit('sprint');
assert.deepEqual(o.plaetze(tief, e(10, 9, 11)), [1, 0, 2]); assert.deepEqual(o.plaetze(hoch, e(300, 310, 290)), [1, 0, 2]);
assert.deepEqual(o.plaetze(tief, e(9, 9, 11, 12)), [0, 0, 2, 3], 'zweimal Gold, kein Silber'); assert.deepEqual(o.plaetze(tief, e(9, 10, 10, 12)), [0, 1, 1, 3], 'zweimal Silber, keine Bronze');
const s = o.spiegel(['A', 'B', 'C'], [tief, hoch, tief], [e(9, 10, 11), e(1, 5, 9), e(9)]); // die dritte Disziplin laeuft noch
assert.deepEqual(s.map(z => [z.name, z.m, z.rang]), [['A', [1, 0, 1], 0], ['C', [1, 0, 1], 0], ['B', [0, 2, 0], 2]]);
for (let n = 2; n <= 8; n++) for (let d = 0; d < SPIELE.length; d++) { const l = o.laeufe(n, d); assert.deepEqual(l.flat().sort(), [...Array(n).keys()]); assert.equal(l.filter(x => x.length === 1).length, n % 2); }
assert.equal(new Set([0, 1, 2].map(d => o.laeufe(3, d).at(-1)[0])).size, 3, 'bei dreien ist jeder einmal allein dran');
// Im Doppelbild teilen sich zwei Spiele den Bildpuffer: jedes muss ihn uebermalen (bis auf ein paar Punkte Schnee am Schanzentisch, die main.js vorher weiss fuellt)
for (const sp of SPIELE) { const x = sp.neu({ seed: 5, name: 'A', farben: flagge('A'), tasten() {}, geist: null, rekordWeite: 0 }), tipp = i => ({ l: i % 40 < 20, r: i % 40 >= 20, lp: i % 40 === 0, rp: i % 40 === 20 });
  for (let i = 0; i < 9600 && !x.fertig; i++) { x.schritt(1 / 120, tipp(i)); if (i % 600 === 0) { buf.fill(99); x.malen(); assert.ok(buf.filter(c => c === 99).length < 60, sp.id + ' laesst Luecken im Bild'); } } x.still(); }
const N = ['OMA', 'ZOE', 'ANNA', 'JÜRGEN', 'MAXIMILIAN', 'LEO', 'EVA', 'OPA'], bilder = [], f = fn => { buf.fill(99); fn(); assert.ok(!buf.includes(99)); bilder.push(buf.slice()); };
const leute = r => r.map((rang, i) => ({ name: N[i + 2] || N[i], rang, text: '1:02,57' }));
f(() => o.eroeffnung(N, 1)); f(() => o.eroeffnung(N, 6)); f(() => o.eroeffnung(N.slice(0, 3), 6)); f(() => o.podest(leute([0, 1, 2]), 1.5, { titel: 'SKISPRUNG' })); f(() => o.podest(leute([0, 1, 2]), 4.5, { titel: 'SKISPRUNG' })); f(() => o.podest(leute([0, 1, 2]), 7, { titel: 'SKISPRUNG' })); f(() => o.podest(leute([0, 0]), 6, { titel: 'BOB' }));
f(() => o.podest(leute([0, 1, 2, 2, 2]), 6, { titel: 'BOB' })); f(() => o.podest(N.map(name => ({ name, rang: 0, text: '9' })), 6, {})); f(() => o.podest(leute([0, 1, 2]).map(x => ({ ...x, text: '2G 1S 0B' })), 6, { kopf: 'SCHLUSSFEIER', titel: 'GESAMTSIEG: ANNA', ende: true }));
f(() => o.medaillenspiegel(N.map((name, i) => ({ name, rang: i, m: [i < 2 ? 3 : 0, i < 4 ? 2 : 0, i < 5 ? 1 : 0] })), 6, 'NACH 3 VON 9 SPIELEN')); f(() => o.medaillenspiegel(s, 6)); f(() => o.rangliste(tief, o.rangfolge(tief, N, e(9, 10, 11, 12, 13, 14, 15, 15)), 6)); f(() => o.rangliste(hoch, o.rangfolge(hoch, N.slice(0, 2), e(300, 299)), 6, 1));
if (process.argv[2]) (await import('./png.mjs')).bogen(bilder, 4, process.argv[2], 1);
console.log('zimmerspiele: alle Prüfungen in Ordnung');
