// Kontaktbogen der Bestenlisten-Tafel: node test/bestenliste-bild.mjs datei.png
import { malListe } from '../js/bestenliste.js'; import { buf } from '../js/gfx.js'; import { bogen } from './png.mjs';
const o = [], f = fn => { fn(); o.push(buf.slice()); };
const namen = ['OMA', 'TIM', 'ANNA', 'JÜRGEN', 'MAXIMILIAN', 'LEO', 'EVA', 'OPA', 'RÜDIGER', 'ÖZI 2'];
const bob = namen.map((n, i) => ({ n, w: 56.67 + i * 2.31 })), ski = namen.slice(0, 4).map((n, i) => ({ n, w: 151 - i * 9.5 }));
f(() => malListe('bob', bob, 1, 'JÜRGEN')); f(() => malListe('skisprung', ski, 1, 'LEO', { platz: 5, wert: 96.5 })); f(() => malListe('nacht', bob, 1, 'ÄNNE', { platz: 187, wert: 101.4 })); 
f(() => malListe('kueste', undefined, 1.4)); f(() => malListe('turmsprung', [], 1)); f(() => malListe('sprint', null, 1));
bogen(o, 3, process.argv[2] || 'bestenliste.png', 2);
