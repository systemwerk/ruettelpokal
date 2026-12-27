// Lokale Attrappe des Speichers: dieselben zwei Aufrufe und dieselben Regeln wie
// server/bestenliste.sql, aber nur im Arbeitsspeicher. Zum Ausprobieren im Browser:
//   node test/attrappe.mjs 8787
// und im Spiel einrichten({ adresse: 'http://localhost:8787', schluessel: 'attrappe' }).
import http from 'node:http';
import { pathToFileURL } from 'node:url';
const REGELN = { skisprung: [1, 0, 250], biathlon: [-1, 40, 600], bob: [-1, 45, 600], sprint: [-1, 8.5, 60], turmsprung: [1, 0, 600],
  kajak: [-1, 40, 600], schwimmen: [-1, 42, 600], kueste: [-1, 45, 600], pass: [-1, 48, 600], nacht: [-1, 45, 600] };
const NAME = /^[A-Z0-9ÄÖÜß][A-Z0-9ÄÖÜß .-]{0,9}$/u;

// o.art: 'gut' | 'haengt' (antwortet nie) | 'kaputt' (Antwort ist kein JSON) | 'fehler' (500)
export function attrappe(o = {}) {
  const st = { art: 'gut', schluessel: 'attrappe', zeilen: [], rufe: [], uhr: () => Date.now(), ...o }; let lfd = 0;
  const sortiert = spiel => st.zeilen.filter(z => z.spiel === spiel).sort((a, b) => REGELN[spiel][0] * (b.wert - a.wert) || a.zeit - b.zeit || a.lfd - b.lfd);
  const fn = {
    rp_liste({ p_spiel, p_n }) { return [200, sortiert(p_spiel).slice(0, Math.min(50, Math.max(1, p_n ?? 10))).map(z => ({ n: z.name, w: z.wert }))]; },
    rp_melden({ p_spiel, p_name, p_wert }) {
      const r = REGELN[p_spiel]; if (!r) return [400, { message: 'unbekannte disziplin' }];
      if (typeof p_name !== 'string' || !NAME.test(p_name) || p_name !== p_name.trim()) return [400, { message: 'name ungueltig' }];
      if (typeof p_wert !== 'number' || !(p_wert >= r[1] && p_wert <= r[2])) return [400, { message: 'wert ausserhalb des bereichs' }];
      const w = Math.round(p_wert * 100) / 100, jetzt = st.uhr(), alt = st.zeilen.find(z => z.spiel === p_spiel && z.name === p_name);
      if (!alt || (w - alt.wert) * r[0] > 0) {
        if (st.zeilen.filter(z => z.zeit > jetzt - 6e4).length >= 20 || st.zeilen.filter(z => z.zeit > jetzt - 864e5).length >= 400) return [500, { message: 'zu viele eintraege' }];
        if (!alt && sortiert(p_spiel).length >= 200) {
          const s = sortiert(p_spiel).at(-1); if ((w - s.wert) * r[0] <= 0) return [200, { platz: null, wert: w }];
          st.zeilen.splice(st.zeilen.indexOf(s), 1);
        }
        if (alt) { alt.wert = w; alt.zeit = jetzt; alt.lfd = lfd++; } else st.zeilen.push({ spiel: p_spiel, name: p_name, wert: w, zeit: jetzt, lfd: lfd++ });
      }
      const l = sortiert(p_spiel), i = l.findIndex(z => z.name === p_name);
      return [200, { platz: i + 1, wert: l[i].wert }];
    }
  };
  const offen = new Set();
  const srv = http.createServer((req, res) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    let roh = ''; req.on('data', d => { roh += d; if (roh.length > 4096) req.destroy(); });
    req.on('end', () => {
      const name = req.url.replace('/rest/v1/rpc/', ''); st.rufe.push({ name, roh, kopf: req.headers });
      if (st.art === 'haengt') return;
      const antwort = (code, text) => { res.writeHead(code, { 'Content-Type': 'application/json', ...cors }); res.end(text); };
      if (st.art === 'fehler') return antwort(500, '{"message":"kaputt"}');
      if (st.art === 'kaputt') return antwort(200, '<html>kein json');
      if (req.headers.apikey !== st.schluessel) return antwort(401, '{"message":"kein schluessel"}');
      if (req.method !== 'POST' || !fn[name]) return antwort(404, '{"message":"gibt es nicht"}');
      let d; try { d = JSON.parse(roh); } catch { return antwort(400, '{"message":"kein json"}'); }
      const [code, daten] = fn[name](d); antwort(code, JSON.stringify(daten));
    });
  });
  srv.on('connection', s => { offen.add(s); s.on('close', () => offen.delete(s)); });
  return { st, start: (port = 0) => new Promise(r => srv.listen(port, '127.0.0.1', () => r('http://127.0.0.1:' + srv.address().port))),
    stopp: () => new Promise(r => { for (const s of offen) s.destroy(); srv.close(() => r()); }) };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const a = attrappe(); console.log('Attrappe läuft:', await a.start(+process.argv[2] || 8787), ' Schlüssel: attrappe  (Strg+C beendet)');
}
