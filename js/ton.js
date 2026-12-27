// Drei Stimmen plus Rauschen, nachempfunden: Pulswelle mit wandernder Breite,
// Saegezahn, Dreieck, schnelle Arpeggien im 50-Hz-Takt.
import { rng, hash } from './zufall.js';
import { norm } from './font.js';
let ac, haupt, musik, effekt, rausch, an = true;
try { an = localStorage.getItem('rp_ton') !== '0'; } catch {}
export const tonAn = () => an;
export function tonSchalten() { an = !an; try { localStorage.setItem('rp_ton', an ? '1' : '0'); } catch {} if (haupt) haupt.gain.value = an ? .55 : 0; return an; }
export function starten() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A({ latencyHint: 'interactive' });
    const druck = ac.createDynamicsCompressor(); druck.threshold.value = -14; druck.ratio.value = 6; druck.connect(ac.destination);
    haupt = ac.createGain(); haupt.gain.value = an ? .55 : 0; haupt.connect(druck);
    musik = ac.createGain(); musik.gain.value = .5; musik.connect(haupt);
    effekt = ac.createGain(); effekt.gain.value = .9; effekt.connect(haupt);
    rausch = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = rausch.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function schlafen(ja) { if (!ac) return; if (ja) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }
const HZ = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 11 };
export function hz(n) { if (typeof n === 'number') return 440 * 2 ** ((n - 69) / 12); return 440 * 2 ** ((midi(n) - 69) / 12); }
function midi(n) { let m = HZ[n[0]], i = 1; if (n[1] === '#') { m++; i++; } if (n[1] === 'b') { m--; i++; } return m + 12 * (+n[i] + 1); }

// Einzelner Klang. art: puls|saege|dreieck|rausch
export function klang(o) {
  if (!ac || (!an && !o.immer)) return;
  const t = Math.max(ac.currentTime, o.t || 0) + (o.nach || 0), d = o.d || .1, ziel = o.ziel || effekt, l = (o.l ?? .3);
  const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l, t + (o.a || .003));
  g.gain.setTargetAtTime(l * (o.s ?? .6), t + (o.a || .003), (o.ab || .05)); g.gain.setTargetAtTime(0, t + d, o.r || .03);
  let aus = g;
  if (o.filter) { const f = ac.createBiquadFilter(); f.type = o.ftyp || 'lowpass'; f.frequency.setValueAtTime(o.filter, t); if (o.filter2) f.frequency.exponentialRampToValueAtTime(o.filter2, t + d); f.Q.value = o.q ?? 1; g.connect(f); aus = f; }
  aus.connect(ziel);
  const ende = t + d + (o.r || .03) * 6;
  if (o.art === 'rausch') {
    const q = ac.createBufferSource(); q.buffer = rausch; q.loop = true; q.playbackRate.setValueAtTime(o.f || 1, t);
    if (o.f2) q.playbackRate.exponentialRampToValueAtTime(o.f2, t + d);
    q.connect(g); q.start(t, Math.random()); q.stop(ende); return;
  }
  const f = typeof o.f === 'string' ? hz(o.f) : o.f;
  const setz = p => {
    p.setValueAtTime(f, t);
    if (o.f2) p.exponentialRampToValueAtTime(o.f2, t + d);
    if (o.arp) for (let i = 0, z = 0; z < d; i++, z += .02) p.setValueAtTime(f * 2 ** (o.arp[i % o.arp.length] / 12), t + z);
    if (o.vib) for (let z = .14; z < d; z += .02) p.setValueAtTime(f * (1 + o.vib * Math.sin(z * 38)), t + z);
  };
  const osz = ac.createOscillator(); osz.type = o.art === 'dreieck' ? 'triangle' : 'sawtooth'; setz(osz.frequency);
  osz.connect(g); osz.start(t); osz.stop(ende);
  if (!o.art || o.art === 'puls') { // Puls = Saegezahn minus verschobener Saegezahn
    const v = ac.createDelay(.02), m = ac.createGain(); m.gain.value = -1;
    const w = o.w || .35; v.delayTime.setValueAtTime(w / f, t); v.delayTime.linearRampToValueAtTime((o.w2 ?? w * .55) / f, t + d);
    osz.connect(v); v.connect(m); m.connect(g);
  }
}
// ---------- Musik ----------
let lauf = null;
export function musikStop(weich = .08) { if (lauf) { clearInterval(lauf.id); const g = lauf.g; if (ac) { g.gain.setTargetAtTime(0, ac.currentTime, weich); setTimeout(() => g.disconnect(), weich * 8000); } lauf = null; } }
// stueck: {bpm, schritte, laenge, spiel(schritt, zeit, dauer, k)}
export function musikStart(st) {
  musikStop(.03); if (!ac) return;
  const g = ac.createGain(); g.connect(musik);
  const sd = 60 / st.bpm / 4; let i = 0, t = ac.currentTime + .08;
  const me = lauf = { g, name: st.name };
  const k = o => klang({ ...o, ziel: g });
  const takt = () => {
    if (t < ac.currentTime - .5) t = ac.currentTime + .05; // nach Hintergrundpause nicht nachholen
    while (t < ac.currentTime + .16) {
      if (i >= st.laenge) { if (!st.endlos) { clearInterval(me.id); if (st.danach) setTimeout(() => { if (lauf === me) st.danach(); }, Math.max(0, t - ac.currentTime) * 1000 + 500); return; } i = 0; }
      st.spiel(i, t, sd, k); i++; t += sd;
    }
  };
  me.id = setInterval(takt, 40); takt();
}
export const musikName = () => lauf && lauf.name;
const zeile = s => s.trim().split(/\s+/);
function stimme(z) { // "A4" Note, "-" halten, "." Pause -> [Note, Laenge] je Schritt
  const o = []; for (let i = 0; i < z.length; i++) { if (z[i] === '-' || z[i] === '.') { o.push(null); continue; } let l = 1; while (z[i + l] === '-') l++; o.push([z[i], l]); } return o;
}
const AKK = { m: [0, 3, 7, 12], d: [0, 4, 7, 12], 7: [0, 4, 7, 10] };
const TITEL = (() => {
  const mel = stimme(zeile(`
   A4 - - C5 - - E5 - D5 - C5 - H4 - C5 -   D5 - - H4 - - G4 - A4 - - - - - E4 G4
   A4 - - C5 - - E5 - G5 - F5 - E5 - D5 -   E5 - - - - - D5 C5 H4 - - - E4 - G#4 -
   A4 - - C5 - - E5 - D5 - C5 - H4 - C5 -   D5 - - H4 - - G4 - A4 - - - - - C5 D5
   E5 - - F5 - - E5 - D5 - C5 - D5 - H4 -   C5 - A4 - H4 - G#4 - A4 - - - - - . .
   F5 - - F5 - - E5 F5 G5 - - - E5 - C5 -   D5 - - D5 - - C5 D5 E5 - - - C5 - A4 -
   F5 - - F5 - - E5 F5 G5 - - - A5 - G5 -   F5 - E5 - D5 - C5 - H4 - - - E5 - - -
   F5 - - F5 - - E5 F5 G5 - - - E5 - C5 -   D5 - - D5 - - E5 F5 E5 - - - A5 - - -
   A5 - G5 - F5 - E5 - D5 - F5 - E5 - D5 -   C5 - - H4 - - G#4 - A4 - - - - - . .`));
  const akk = ('A2m A2m G2d A2m F2d G2d C3d E2d A2m A2m G2d A2m F2d G2d E2d A2m ' +
    'F2d C3d G2d A2m F2d C3d G2d E2d F2d C3d G2d A2m F2d G2d E2d A2m').split(' ').map(a => [midi(a.slice(0, 2)), AKK[a[2]]]);
  return { name: 'titel', bpm: 126, laenge: 256, endlos: true, spiel(i, t, sd, k) {
    const m = mel[i]; if (m) k({ f: m[0], t, d: sd * m[1] * .92, l: .2, w: .42, w2: .12, s: .75, vib: m[1] > 3 ? .008 : 0 });
    const [g, form] = akk[i >> 3], q = i & 15;
    if ([0, 3, 6, 8, 11, 14].includes(q)) k({ art: 'saege', f: hz(g + (q === 6 || q === 14 ? 12 : 0)), t, d: sd * 1.1, l: .3, filter: 900, filter2: 260, q: 4, s: .7 });
    if (i % 2 === 0 && i >= 32) k({ f: hz(g + 24), arp: form, t, d: sd * 1.5, l: .085, w: .25, s: .5 });
    if (q % 8 === 0) k({ art: 'dreieck', f: 160, f2: 42, t, d: .09, l: .6 });
    if (q % 8 === 4) k({ art: 'rausch', f: .9, t, d: .07, l: .22, filter: 5200 });
    else if (q % 2 === 0) k({ art: 'rausch', f: 1, t, d: .015, l: .07, ftyp: 'highpass', filter: 7000 });
  } };
})();
export const titelMusik = () => { if (musikName() !== 'titel') musikStart(TITEL); };
const WARTE = { name: 'warte', bpm: 104, laenge: 64, endlos: true, spiel(i, t, sd, k) {
  const g = [45, 45, 41, 43][i >> 4], q = i & 15, f = g === 45 ? AKK.m : AKK.d;
  if (q % 4 === 0) k({ art: 'saege', f: hz(g - (q === 12 ? 5 : 0)), t, d: sd * 1.6, l: .22, filter: 700, filter2: 200, q: 5 });
  if (q % 4 === 2) k({ f: hz(g + 24), arp: f, t, d: sd * 1.2, l: .06, w: .3 });
  if (q % 8 === 4) k({ art: 'rausch', f: 1, t, d: .02, l: .08, ftyp: 'highpass', filter: 6000 });
} };
export const warteMusik = () => { if (musikName() !== 'warte') musikStart(WARTE); };

// Hymne: wird aus den Buchstaben des Namens gewuerfelt, bleibt fuer den Namen immer gleich.
export function hymne(name) {
  const n = norm(name).trim() || '?', r = rng(hash(n) ^ 0xa11), grund = 55 + (r() * 8 | 0), dur = [0, 2, 4, 5, 7, 9, 11];
  const ton = s => grund + 12 * Math.floor(s / 7) + dur[((s % 7) + 7) % 7];
  const folge = r.aus([[0, 3, 4, 0, 5, 3, 4, 0], [0, 4, 5, 3, 0, 3, 4, 0], [0, 0, 3, 4, 5, 1, 4, 0], [0, 5, 3, 4, 0, 5, 4, 0]]);
  const rhyth = r.aus([[6, 2, 4, 4], [4, 4, 6, 2], [8, 4, 4], [3, 1, 4, 4, 4], [4, 2, 2, 8]]), rhyth2 = r.aus([[4, 4, 4, 4], [6, 2, 8], [4, 2, 2, 4, 4]]);
  const mel = new Array(128).fill(null); let lage = 7 + (r() * 3 | 0);
  for (let b = 0; b < 8; b++) {
    let p = b * 16; const st = b === 7 ? [16] : b % 2 ? rhyth2 : rhyth;
    st.forEach((l, j) => {
      const a = [0, 2, 4].map(x => x + folge[b]);
      if (b === 7) lage = 7;
      else if (j === 0 || l >= 4) { let best = 99, z = lage; const wunsch = lage + r.zw(-2.4, 2.6); for (const x of a) for (const o of [0, 7, 14]) if (Math.abs(x + o - wunsch) < best && x + o >= 4 && x + o <= 14) { best = Math.abs(x + o - wunsch); z = x + o; } lage = z; }
      else lage += r() < .5 ? -1 : 1;
      mel[p] = [ton(lage), l]; p += l;
    });
  }
  const marsch = r() < .6;
  return { name: 'hymne', bpm: 92 + (r() * 30 | 0), laenge: 128, spiel(i, t, sd, k) {
    const m = mel[i], b = i >> 4, q = i & 15, g = folge[b];
    if (m) { k({ f: hz(m[0]), t, d: sd * m[1] * .9, l: .2, w: .45, w2: .2, s: .8, vib: m[1] > 5 ? .007 : 0 }); k({ f: hz(m[0] - (g === 4 ? 5 : 8)), t, d: sd * m[1] * .85, l: .07, w: .25 }); }
    if (q % 4 === 0) k({ art: 'saege', f: hz(ton(g + (q % 8 ? 4 : 0)) - 24), t, d: sd * 2.6, l: .28, filter: 800, filter2: 240, q: 3 });
    if (q % 4 === 2) k({ f: hz(ton(g) - 0), arp: [0, ton(g + 2) - ton(g), ton(g + 4) - ton(g)], t, d: sd * 1.4, l: .07, w: .3 });
    if (marsch && (q % 4 === 0 || q > 11)) k({ art: 'rausch', f: 1, t, d: .03, l: .09, filter: 4800 });
  } };
}
// Nach der Hymne bleibt es nicht still: die Wartemusik uebernimmt, bis der naechste Bildschirm etwas anderes will
export const spielHymne = n => musikStart({ ...hymne(n), danach: warteMusik });

// ---------- Effekte ----------
export const FX = {
  taste: () => klang({ f: 660, f2: 880, d: .03, l: .12 }),
  weiter: () => { klang({ f: 'C5', d: .05, l: .2 }); klang({ f: 'G5', d: .09, l: .2, nach: .06 }); },
  falsch: () => klang({ f: 150, f2: 90, d: .16, l: .25, art: 'saege' }),
  laden: () => { for (let i = 0; i < 32; i++) klang({ art: 'saege', f: 300 + Math.random() * 1500, d: .035, l: .06, nach: i * .05 }); },
  tritt: s => klang({ art: 'rausch', f: s ? .5 : .62, d: .018, l: .16, filter: 2200 }),
  schuss: () => { klang({ art: 'rausch', f: 1, f2: .3, d: .16, l: .7, filter: 6000, filter2: 500 }); klang({ art: 'dreieck', f: 220, f2: 40, d: .1, l: .6 }); },
  treffer: () => { klang({ f: 1320, d: .05, l: .22, w: .5 }); klang({ f: 1760, d: .16, l: .2, nach: .05, w: .5 }); },
  daneben: () => klang({ f: 200, f2: 120, d: .14, l: .22, w: .2 }),
  piep: h => klang({ f: h ? 1046 : 523, d: h ? .35 : .12, l: .25, w: .5 }),
  absprung: () => klang({ f: 220, f2: 720, d: .18, l: .22, w: .4 }),
  landung: () => { klang({ art: 'rausch', f: .5, d: .1, l: .5, filter: 1400, filter2: 300 }); klang({ art: 'rausch', f: .9, d: .5, l: .16, nach: .08, filter: 3000, filter2: 700 }); },
  sturz: () => { klang({ art: 'rausch', f: .6, f2: .2, d: .5, l: .5, filter: 2400, filter2: 200 }); klang({ art: 'saege', f: 240, f2: 40, d: .4, l: .3 }); },
  platsch: g => { klang({ art: 'rausch', f: .8, f2: .3, d: .1 + .35 * g, l: .25 + .4 * g, filter: 3800, filter2: 400, r: .12 }); },
  jubel: g => { klang({ art: 'rausch', f: .7, d: .5 + g, a: .15, l: .1 + .22 * g, ftyp: 'bandpass', filter: 900, filter2: 1500, q: .7, r: .35, s: .9 }); klang({ art: 'rausch', f: .5, d: .4 + g, a: .2, l: .08 + .1 * g, ftyp: 'bandpass', filter: 2100, q: 1.2, r: .4, s: .9, nach: .1 }); },
  schlag: () => klang({ art: 'rausch', f: .7, f2: .4, d: .07, l: .2, ftyp: 'bandpass', filter: 1100, q: .8 }),
  gleit: () => klang({ art: 'rausch', f: 1, f2: .7, d: .16, l: .09, ftyp: 'bandpass', filter: 3400, q: .8, r: .06 }),
  stoss: () => { klang({ art: 'dreieck', f: 130, f2: 50, d: .1, l: .6 }); klang({ art: 'rausch', f: .4, d: .06, l: .3, filter: 1200 }); },
  tor: () => klang({ f: 'E5', d: .07, l: .18, w: .5 }),
  karte: i => klang({ f: 392 * 2 ** (i / 6), d: .06, l: .2, w: .3 }),
  ueberholt: () => klang({ f: 520, f2: 260, d: .12, l: .14, w: .2 }),
  sog: () => klang({ f: 330, f2: 990, d: .25, l: .13, w: .15 }),
  rekord: () => ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'].forEach((n, i) => klang({ f: n, d: i === 5 ? .4 : .08, l: .24, nach: i * .09, w: .4 })),
  schlecht: () => ['E4', 'Eb4', 'D4', 'C#4'].forEach((n, i) => klang({ f: n, d: i === 3 ? .4 : .13, l: .2, nach: i * .16, w: .3, vib: i === 3 ? .02 : 0 }))
};
// Dauerton (Motor, Wind, Eis): {setze(frequenz, lautstaerke), aus()}
export function dauer(art) {
  if (!ac) return { setze() {}, aus() {} };
  const g = ac.createGain(); g.gain.value = 0; const f = ac.createBiquadFilter(); f.type = art === 'motor' ? 'lowpass' : 'bandpass'; f.frequency.value = 700; f.Q.value = art === 'motor' ? 3 : .7;
  const qs = [];
  if (art === 'motor') { for (const v of [1, 1.013, .5]) { const o = ac.createOscillator(); o.type = v === .5 ? 'square' : 'sawtooth'; o.v = v; o.connect(f); o.start(); qs.push(o); } }
  else { const q = ac.createBufferSource(); q.buffer = rausch; q.loop = true; q.connect(f); q.start(); qs.push(q); }
  f.connect(g); g.connect(effekt); let zu = false;
  return {
    setze(hz_, l) { if (zu) return; const t = ac.currentTime; g.gain.setTargetAtTime(an ? l : 0, t, .04);
      if (art === 'motor') { for (const o of qs) o.frequency.setTargetAtTime(hz_ * o.v, t, .03); f.frequency.setTargetAtTime(300 + hz_ * 5, t, .05); } else f.frequency.setTargetAtTime(hz_, t, .05); },
    aus() { if (zu) return; zu = true; g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { qs.forEach(q => { try { q.stop(); } catch {} }); g.disconnect(); }, 500); }
  };
}
export function summ(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }
