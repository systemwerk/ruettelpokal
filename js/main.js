// Ablauf: Einschalten, Titel, Pokal oder einzelne Disziplin, Ergebnis, Siegerehrung.
import * as gfx from './gfx.js';
import * as b from './bilder.js';
import { norm } from './font.js';
import { flagge } from './flagge.js';
import { symbol } from './symbole.js';
import { SPIELE, GRUPPEN, spielMit } from './spiele/alle.js';
import { beta, offen as frei } from './stand.js';
import * as bl from './bestenliste.js';
import { spielePong, HILFE as DUELLHILFE } from './pong.js';
import { starten, schlafen, tonAn, tonSchalten, titelMusik, warteMusik, spielHymne, musikStop, FX, summ } from './ton.js';

const $ = id => document.getElementById(id);
const geraet = $('geraet'), deck = $('deck'), stopp = $('stopp'), tonTaste = $('ton'), leinwand = $('bild');
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
gfx.init(leinwand);

// ---------- Speicher ----------
const lade = (k, sonst) => { try { return JSON.parse(localStorage.getItem('rp_' + k)) ?? sonst; } catch { return sonst; } };
const sichere = (k, v) => { try { v === null ? localStorage.removeItem('rp_' + k) : localStorage.setItem('rp_' + k, JSON.stringify(v)); } catch {} };
const besser = (sp, a, c) => sp.besser * (a - c) > 0;
function merke(sp, n, w, x) { // Fuenf beste je Disziplin; true, wenn es der neue Rekord ist
  const r = lade('rekorde', {}), l = r[sp.id] || [], neu = l.length ? besser(sp, w, l[0].w) : medaille(sp, w) >= 0; // der erste Eintrag zaehlt nur mit Medaille als Rekord
  l.push({ n, w, ...(x ? { x } : {}) }); l.sort((p, q) => sp.besser * (q.w - p.w)); r[sp.id] = l.slice(0, 5); sichere('rekorde', r); return neu;
}
const saubererName = s => norm(String(s ?? '')).replace(/\s+/g, ' ').trim().slice(0, 10).trim();

// ---------- Bildtakt ----------
const SCHRITT = 1 / 120;
let szene = t => b.boot(t), szeneAb = performance.now(), lauf = null, zuletzt = 0, rest = 0, duellLaeuft = false;
let neig = 0, neigV = 0, neigZiel = 0;
function zeige(f, rand, wort) { szene = f; szeneAb = performance.now(); if (rand !== undefined) setzeRand(rand); if (wort) { leinwand.setAttribute('aria-label', wort); $('ansage').textContent = wort; } }
function setzeRand(i) { const c = gfx.PAL[i]; document.documentElement.style.setProperty('--rand', c); const alt = document.querySelector('meta[name=theme-color]'), neu = alt.cloneNode(); neu.content = c; alt.replaceWith(neu); }
function takt(jetzt) {
  requestAnimationFrame(takt); if (duellLaeuft) { zuletzt = jetzt; return; }
  const dt = Math.min(.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt;
  neigV += ((neigZiel - neig) * 260 - neigV * 9) * dt; neig += neigV * dt; neig = Math.max(-1.3, Math.min(1.3, neig));
  if (lauf && !lauf.pause) {
    rest += dt; const s = lauf.spiel;
    while (rest >= SCHRITT) { rest -= SCHRITT; s.schritt(SCHRITT, lauf.eingabe()); if (s.fertig) { const l = lauf; lauf = null; s.malen(); l.fertig(s.ergebnis); break; } }
    if (lauf) s.malen();
  } else if (lauf) { lauf.spiel.malen(); b.kasten(84, 88, 152, 56, 7); gfx.gross('PAUSE', 160, 108, 7, { m: 'm' }); }
  else szene(ruhig.matches ? 6 : (jetzt - szeneAb) / 1000);
  gfx.zeigen();
}

// ---------- Tasten im Gehaeuse ----------
function taste({ t, u, haupt, gross, id, sym, klasse, probe }, ab) {
  const k = document.createElement('button'); k.type = 'button'; k.className = 'taste' + (haupt ? ' haupt' : '') + (gross ? ' gross' : '') + (klasse ? ' ' + klasse : '');
  if (sym) k.innerHTML = symbol(sym);
  const s = document.createElement('span'); s.textContent = t; k.append(s);
  if (u) { const z = document.createElement('small'); z.textContent = u; k.append(z); }
  if (probe) { const z = document.createElement('b'); z.className = 'beta'; z.textContent = 'Beta'; k.append(z); }
  k.addEventListener('click', () => { starten(); FX.weiter(); summ(8); ab(id); }); return k;
}
let abbruch = null; // was RUN/STOP gerade ausloest
// Zeigt Tasten und wartet auf eine davon. aufbau(fertig) liefert die Elemente.
function frage(aufbau, { zurueck, modus = 'menue' } = {}) {
  return new Promise(ok => {
    const fertig = w => { if (deck.dataset.lauf !== nr) return; abbruch = null; ok(w); };
    const nr = deck.dataset.lauf = String(Math.random());
    geraet.className = modus; deck.replaceChildren(...aufbau(fertig).filter(Boolean));
    stopp.hidden = zurueck === undefined; abbruch = zurueck === undefined ? null : () => fertig(zurueck); gfx.groesse();
  });
}
const reihe = (...k) => { const d = document.createElement('div'); d.className = 'reihe'; d.append(...k.filter(Boolean)); return d; };
const block = (klasse, ...k) => { const d = document.createElement('div'); d.className = klasse; d.append(...k.filter(Boolean)); return d; };
const satz = (t, klasse = 'satz') => { const p = document.createElement('p'); p.className = klasse; p.textContent = t; return p; };
// liste: Tasten untereinander; ein Feld darin ergibt eine Reihe
const wahl = (liste, o) => frage(f => [block('tasten', ...liste.filter(Boolean).map(x => Array.isArray(x) ? reihe(...x.filter(Boolean).map(y => taste(y, f))) : taste(x, f)))], o);

stopp.addEventListener('click', () => { starten(); FX.taste(); abbruch?.(); });
const tonBild = () => { tonTaste.setAttribute('aria-pressed', tonAn()); tonTaste.lastElementChild.textContent = tonAn() ? 'Ton an' : 'Ton aus'; };
tonTaste.addEventListener('click', () => { starten(); tonSchalten(); tonBild(); FX.taste(); }); tonBild();

// ---------- Eingabe im Spiel ----------
const finger = new Map(), halten = { l: 0, r: 0 }, offen = { l: 0, r: 0 }; let pads = {};
function druck(s, an) {
  if (an) { halten[s]++; offen[s] = Math.min(3, offen[s] + 1); summ(6); } else halten[s] = Math.max(0, halten[s] - 1);
  pads[s]?.classList.toggle('unten', halten[s] > 0);
}
function loslassen() { finger.clear(); tastatur.clear(); halten.l = halten.r = offen.l = offen.r = 0; for (const s in pads) pads[s].classList.remove('unten'); }
const spielt = () => lauf && !lauf.pause;
addEventListener('pointerdown', e => {
  starten();
  if (!spielt()) { if (e.target === leinwand) { neigZiel = e.offsetX < leinwand.clientWidth / 2 ? -1 : 1; FX.taste(); } return; }
  if (e.target.closest('#leiste button')) return;
  const s = e.clientX < innerWidth / 2 ? 'l' : 'r'; finger.set(e.pointerId, s); druck(s, true);
}, { passive: true });
const hoch = e => { neigZiel = 0; const s = finger.get(e.pointerId); if (s) { finger.delete(e.pointerId); druck(s, false); } };
addEventListener('pointerup', hoch); addEventListener('pointercancel', hoch);
addEventListener('touchstart', e => { if (spielt() && !e.target.closest('#leiste button')) e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => { if (!e.target.closest?.('.anleitung, .namen')) e.preventDefault(); }, { passive: false });
addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
addEventListener('dblclick', e => e.preventDefault());
const tastatur = new Map(), SEITE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { abbruch?.(); return; }
  const s = SEITE[e.code]; if (!s || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (spielt()) { e.preventDefault(); if (!e.repeat && !tastatur.has(e.code)) { tastatur.set(e.code, s); druck(s, true); } } else if (!e.repeat) neigZiel = s === 'l' ? -1 : 1;
});
addEventListener('keyup', e => { neigZiel = 0; const s = tastatur.get(e.code); if (s) { tastatur.delete(e.code); druck(s, false); } });
function eingabe() { // ein Tipp je Rechenschritt, damit auch schnelle Tipps zwischen zwei Bildern zaehlen
  const lp = offen.l > 0, rp = offen.r > 0; if (lp) offen.l--; if (rp) offen.r--;
  return { l: halten.l > 0 || lp, r: halten.r > 0 || rp, lp, rp };
}

// ---------- Eine Disziplin spielen ----------
async function spiele(sp, name, { seed, geist, pokal }) {
  const rek = lade('rekorde', {})[sp.id]?.[0];
  const neu = () => {
    const k = { seed, name, farben: flagge(name), geist: geist || null, rekordWeite: rek?.x || 0, tasten(l, r) { if (pads.l) { pads.l.lastElementChild.textContent = l; pads.r.lastElementChild.textContent = r; } } };
    return sp.neu(k);
  };
  musikStop(); loslassen(); setzeRand(sp.rand); let spiel;
  const feld = () => {
    geraet.className = 'spiel'; stopp.hidden = false; const p = s => { const d = block('taste daumen ' + s); d.innerHTML = symbol(s === 'l' ? 'links' : 'rechts'); const z = document.createElement('span'); z.textContent = sp.tasten[s === 'l' ? 0 : 1]; d.append(z); return d; };
    const alt = pads; pads = { l: p('l'), r: p('r') }; if (alt.l && spiel) { pads.l.lastElementChild.textContent = alt.l.lastElementChild.textContent; pads.r.lastElementChild.textContent = alt.r.lastElementChild.textContent; }
    deck.dataset.lauf = ''; deck.replaceChildren(pads.l, pads.r); gfx.groesse();
  };
  feld(); spiel = neu(); leinwand.setAttribute('aria-label', sp.name);
  const aus = await new Promise(ok => {
    const pausiere = async () => {
      if (!lauf || lauf.pause) return; lauf.pause = true; loslassen(); schlafen(true);
      const w = await wahl([{ id: 'weiter', t: 'Weiter', haupt: true }, !pokal && { id: 'neu', t: 'Von vorn' }, { id: 'ab', t: pokal ? 'Zum Titel' : 'Aufhören', u: pokal ? 'Der Pokal wartet auf dich' : '' }], { zurueck: 'weiter' });
      schlafen(false);
      if (w === 'ab') { spiel.still(); lauf = null; pads = {}; ok(null); return; }
      if (w === 'neu') { spiel.still(); pads = {}; feld(); spiel = neu(); lauf.spiel = spiel; } else feld();
      rest = 0; lauf.pause = false; abbruch = pausiere;
    };
    rest = 0; lauf = { spiel, eingabe, pause: false, fertig: e => ok(e) }; abbruch = pausiere;
  });
  abbruch = null; pads = {}; loslassen(); return aus;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (spielt()) abbruch?.(); schlafen(true); } else if (!lauf?.pause) schlafen(false); });

async function anleitung(sp, name, seed, o = {}) {
  const vor = sp.neu({ seed, name, farben: flagge(name), tasten() {}, geist: null, rekordWeite: 0 });
  zeige(t => { vor.malen(); b.info(sp, t, name); }, sp.rand, sp.name + '. ' + sp.hilfe.join(' '));
  const l = document.createElement('ul'); l.className = 'anleitung'; for (const h of sp.hilfe) { const z = document.createElement('li'); z.textContent = h; l.append(z); }
  const w = await frage(f => [l, taste({ id: 'los', t: 'Los', haupt: true, gross: true }, f)], { zurueck: 'zurueck', ...o }); vor.still(); return w === 'los';
}

// ---------- Namen ----------
const ERSATZ = /^SPIELER \d$/; // so heisst, wer keinen Namen eintippt
async function namen({ einer, zwei, anzahl = 8 } = {}) {
  const max = zwei ? 2 : anzahl, ort = zwei ? 'duell' : 'spieler';
  let liste = einer ? [] : lade(ort, []).map(saubererName).filter(Boolean).slice(0, max), tippt = '';
  zeige(t => b.spielerBild(liste, tippt, t), 6, einer ? 'Wie heißt du?' : zwei ? 'Wer spielt gegeneinander?' : 'Wer spielt mit?'); warteMusik();
  const w = await frage(f => {
    const ein = document.createElement('input'); Object.assign(ein, { type: 'text', maxLength: 10, placeholder: 'Name', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, enterKeyHint: 'done' }); ein.setAttribute('aria-label', 'Name'); ein.setAttribute('autocorrect', 'off');
    const melde = satz('', 'satz meldung'); melde.setAttribute('role', 'status'); const chips = block('namen');
    const los = taste({ id: 'los', t: 'Weiter', haupt: true, gross: true }, () => { if (ein.value.trim() && !dazu()) return; if (!einer && !zwei) for (let i = 1; liste.length < max; i++) { const n = 'SPIELER ' + i; if (i > liste.length && !liste.includes(n)) liste.push(n); } if (liste.length >= (zwei ? 2 : 1)) f(liste); else { melde.textContent = liste.length ? 'Es fehlt noch ein Name.' : 'Erst einen Namen eintippen.'; ein.focus(); } }); los.classList.add('unten-an');
    const bau = () => {
      chips.replaceChildren(...liste.map((n, i) => { const k = taste({ t: n + ' ×' }, () => { liste.splice(i, 1); bau(); }); k.setAttribute('aria-label', n + ' entfernen'); return k; }));
      melde.textContent = einer ? 'Daraus entstehen deine Flagge und deine Hymne.' : zwei ? liste.length === 2 ? 'Antippen entfernt einen Namen.' : 'Zwei Namen, dann geht es los.' : liste.length >= max ? 'Alle dabei. Antippen entfernt einen Namen.' : `Spieler ${liste.length + 1} von ${max}: Wie heißt du?`;
      if (!einer && !zwei) ein.placeholder = 'Spieler ' + Math.min(max, liste.length + 1);
      if (!einer) ein.disabled = liste.length >= max;
    };
    const dazu = () => {
      const n = saubererName(ein.value);
      if (!n) { melde.textContent = 'Bitte Buchstaben oder Ziffern.'; FX.falsch(); return false; }
      if (liste.includes(n)) { melde.textContent = n + ' ist schon dabei.'; FX.falsch(); return false; }
      liste.push(n); ein.value = tippt = ''; spielHymne(n); if (einer) f(liste); else bau(); return true;
    };
    ein.addEventListener('input', () => { tippt = saubererName(ein.value); });
    ein.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); starten(); if (dazu() && liste.length >= max) ein.blur(); } });
    ein.addEventListener('focus', () => { geraet.classList.add('tippt'); gfx.groesse(); }); ein.addEventListener('blur', () => { geraet.classList.remove('tippt'); gfx.groesse(); });
    bau(); return [block('eingabe', ein, !einer && taste({ t: 'Dazu' }, dazu)), melde, !einer && chips, los];
  }, { zurueck: null });
  document.activeElement?.blur?.(); if (!w) return null;
  if (einer) { sichere('name', w[0]); return w[0]; } sichere(ort, w.filter(n => !ERSATZ.test(n))); return w;
}
async function anzahl() { // wie viele spielen mit? 1 bis 8, die letzte Wahl ist hervorgehoben
  const alt = lade('anzahl', 0); zeige(t => b.anzahlBild(t), 6, 'Wie viele spielen mit?'); warteMusik();
  const zahl = f => n => { const k = taste({ id: n, t: String(n), haupt: n === alt, klasse: 'zahl' }, f); k.setAttribute('aria-label', n + ' Spieler'); return k; };
  const n = await frage(f => [satz('Wie viele spielen mit? Danach geht das Handy reihum.'), block('tasten', reihe(...[1, 2, 3, 4].map(zahl(f))), reihe(...[5, 6, 7, 8].map(zahl(f))))], { zurueck: 0 });
  if (n) sichere('anzahl', n); return n;
}
const meinName = async () => saubererName(lade('name', '')) || await namen({ einer: true });

// ---------- Verschicken ----------
const HIER = location.origin + location.pathname;
async function verschicke(text, url) {
  try { if (navigator.share) { await navigator.share({ text, url }); return true; } } catch (e) { if (e.name === 'AbortError') return false; }
  try { await navigator.clipboard.writeText(text + ' ' + url); return 'kopiert'; } catch { prompt('Link kopieren:', url); return true; }
}
const forderung = (sp, n, w, s) => verschicke(`${n} fordert dich heraus: ${sp.name}, ${sp.wert(w)}. Schaffst du mehr?`.replace('mehr?', sp.besser > 0 ? 'mehr?' : 'das schneller?'), `${HIER}#d=${sp.id}&p=${w}&n=${encodeURIComponent(n)}&s=${s}`);
function ausLink() { // nur, was genau passt; alles andere wird verworfen
  const q = new URLSearchParams(location.hash.slice(1)), sp = spielMit(q.get('d')), w = Number(q.get('p')), n = saubererName(q.get('n')), s = q.get('s');
  if (location.hash) history.replaceState(null, '', HIER);
  return sp && q.get('p') && Number.isFinite(w) && w > 0 && w < 1000 && n && /^\d{1,10}$/.test(s ?? '') ? { sp, w, n, s: Number(s) >>> 0 } : null;
}
const wuerfle = sp => sp.fest ?? (Math.random() * 1e9 | 0);

// ---------- Einzelne Disziplin ----------
const medaille = (sp, w) => sp.medaillen.findIndex(m => sp.besser * (w - m) >= 0);
async function einzeln(sp, name, gegner) {
  for (;;) {
    const seed = gegner ? gegner.s : wuerfle(sp); if (!await anleitung(sp, name, seed)) return;
    for (let s = seed; ; s = gegner ? gegner.s : wuerfle(sp)) {
      const e = await spiele(sp, name, { seed: s }); if (!e) return;
      const neu = merke(sp, name, e.wert, e.weite), m = medaille(sp, e.wert); spielHymne(name);
      const ergebnisBild = () => zeige(t => b.ergebnis({ name, sp, wert: e.wert, text: e.text, medaille: m, neu, gegner: gegner && { name: gegner.n, wert: gegner.w } }, t), 6, `${name}: ${sp.wert(e.wert)}`); ergebnisBild();
      let w, kopiert, drin; do {
        w = await wahl([{ id: 'nochmal', t: 'Nochmal', haupt: true }, listeDa() && bl.nameFuer(name) && !drin && { id: 'liste', t: 'In die Bestenliste', u: 'Öffentlich sichtbar, Spitzname reicht', probe: beta('LISTE') }, { id: 'teilen', t: kopiert ? 'Link ist kopiert' : gegner ? 'Zurückschicken' : 'Herausfordern', u: kopiert ? 'Jetzt im Chat einfügen' : 'Link mit deinem Ergebnis' }, { id: 'zurueck', t: 'Zurück' }], { zurueck: 'zurueck' });
        if (w === 'teilen') kopiert = await forderung(sp, name, e.wert, s) === 'kopiert';
        if (w === 'liste') { drin = await eintragen(sp, name, e.wert); ergebnisBild(); }
      } while (w === 'teilen' || w === 'liste');
      if (w === 'zurueck') return;
    }
  }
}
async function disziplinen() {
  let name = await meinName(); if (!name) return;
  for (;;) {
    zeige(t => b.programmBild(t, 'DISZIPLIN WÄHLEN'), 0, 'Disziplin wählen'); warteMusik();
    const w = await frage(f => [block('neun', ...SPIELE.map(s => taste({ id: s.id, t: s.kurz, sym: s.id, probe: beta(GRUPPEN[s.gruppe]) }, f))), taste({ id: 'name', t: 'Es spielt: ' + name }, f)], { zurueck: null });
    if (!w) return;
    if (w === 'name') { name = await namen({ einer: true }) || name; continue; }
    await einzeln(spielMit(w), name);
  }
}

// ---------- Bestenliste ----------
const listeDa = () => frei('LISTE') && bl.aktiv();
async function eintragen(sp, name, wert) { // true, wenn das Ergebnis angekommen ist
  let l, eigen = null; zeige(t => bl.malListe(sp, l, t, name, eigen), 6, 'Bestenliste ' + sp.name);
  bl.melden({ spiel: sp, name, wert }).then(async r => { eigen = r; l = r ? await bl.liste(sp) : null; });
  await wahl([{ id: 1, t: 'Weiter', haupt: true, gross: true }], { zurueck: 1 }); return !!eigen;
}
async function weltListe() { // blaettert durch alle Disziplinen
  for (let i = 0; ;) {
    const sp = SPIELE[i]; let l; zeige(t => bl.malListe(sp, l, t, lade('name', '')), 6, 'Bestenliste ' + sp.name); bl.liste(sp).then(x => { l = x; });
    const w = await wahl([[{ id: -1, t: '◀ Vorige' }, { id: 1, t: 'Nächste ▶' }], { id: 0, t: 'Zurück', haupt: true }], { zurueck: 0 });
    if (!w) return; i = (i + w + SPIELE.length) % SPIELE.length;
  }
}

// ---------- Duell zu zweit ----------
async function duell() {
  const wer = await namen({ zwei: true }); if (!wer) return;
  let erg = null; for (;;) {
    zeige(t => b.duell(wer, erg, t), 6, erg ? `${wer[erg.sieger]} gewinnt ${Math.max(...erg.stand)} zu ${Math.min(...erg.stand)}` : `${wer[0]} gegen ${wer[1]}`); if (!erg) warteMusik();
    const w = await frage(f => [!erg && satz(DUELLHILFE), block('tasten', taste({ id: 1, t: erg ? 'Revanche' : 'Los', haupt: true, gross: true }, f), erg && taste({ id: 0, t: 'Zum Titel' }, f))], { zurueck: 0 }); if (!w) return;
    musikStop(); duellLaeuft = true; abbruch = null; try { erg = await spielePong({ eltern: document.body, namen: wer }) || erg; } finally { duellLaeuft = false; }
  }
}

// ---------- Pokal ----------
const PUNKTE = [5, 3, 2, 1];
function wertung(st, i) { // Platz, Tagespunkte und Summe nach Disziplin i
  const summe = st.spieler.map(() => 0), siege = [...summe]; let plus = [];
  for (let d = 0; d <= i; d++) {
    const sp = spielMit(st.liste[d]), e = st.erg[d];
    plus = e.map(a => st.spieler.length === 1 ? [5, 3, 1][medaille(sp, a.w)] || 0 : PUNKTE[e.filter(c => besser(sp, c.w, a.w)).length] || 0);
    plus.forEach((p, j) => { summe[j] += p; if (p === 5) siege[j]++; });
  }
  const letztes = spielMit(st.liste[i]);
  // Bei Punktgleichstand zaehlen erst die Siege, dann das letzte Ergebnis
  return st.spieler.map((name, j) => ({ name, wert: st.erg[i][j].w, plus: plus[j], punkte: summe[j], siege: siege[j] })).sort((p, q) => q.punkte - p.punkte || q.siege - p.siege || letztes.besser * (q.wert - p.wert));
}
async function pokal(st) {
  const allein = st.spieler.length === 1;
  for (; st.i < st.liste.length; st.i++) {
    const sp = spielMit(st.liste[st.i]); st.erg[st.i] ??= [];
    while (st.erg[st.i].length < st.spieler.length) {
      sichere('pokal', st); const da = st.erg[st.i], name = st.spieler[da.length];
      if (!allein) { spielHymne(name); zeige(t => b.reihum(name, t, sp), 0, 'Jetzt dran: ' + name); if (!await wahl([{ id: 1, t: `Ich bin ${name}`, u: da.length || st.i ? 'Handy weitergeben' : 'Du fängst an', haupt: true, gross: true }], { zurueck: 0 })) return; } else warteMusik();
      if (!await anleitung(sp, name, st.seeds[st.i])) return;
      const vorn = da.length ? da.reduce((a, c, j) => !a || besser(sp, c.w, a.w) ? { ...c, name: st.spieler[j] } : a, null) : null;
      const e = await spiele(sp, name, { seed: st.seeds[st.i], pokal: true, geist: vorn?.spur ? { name: vorn.name, farben: flagge(vorn.name), spur: vorn.spur } : null }); if (!e) return;
      const neu = merke(sp, name, e.wert, e.weite); da.push({ w: e.wert, ...(e.spur ? { spur: e.spur } : {}) }); sichere('pokal', st);
      const platz = da.length > 1 ? 1 + da.filter(a => besser(sp, a.w, e.wert)).length : 0; warteMusik();
      zeige(t => b.ergebnis({ name, sp, wert: e.wert, text: e.text, medaille: medaille(sp, e.wert), neu, platz }, t), 6, `${name}: ${sp.wert(e.wert)}`);
      await wahl([{ id: 1, t: 'Weiter', haupt: true, gross: true }]);
    }
    const z = wertung(st, st.i), letzte = st.i === st.liste.length - 1;
    if (!allein || !letzte) { zeige(t => b.tabelle(null, sp, z, t, letzte), 6, z.map((s, i) => `${i + 1}. ${s.name}, ${s.punkte} Punkte`).join('. ')); if (!await wahl([{ id: 1, t: letzte ? 'Zur Siegerehrung' : 'Nächste Disziplin', u: letzte ? '' : spielMit(st.liste[st.i + 1]).name, haupt: true, gross: !!letzte }], { zurueck: 0 })) { st.i++; if (!letzte) sichere('pokal', st); return; } }
  }
  const z = wertung(st, st.liste.length - 1); sichere('pokal', null); spielHymne(z[0].name); FX.jubel(1); summ([60, 40, 60, 40, 160]);
  zeige(t => b.ehrung(z, t, allein), 6, `Der Pokal geht an ${z[0].name}`);
  let w, kopiert; do {
    w = await wahl([{ id: 'nochmal', t: 'Revanche', u: 'Gleiche Leute, neue Runde', haupt: true }, { id: 'teilen', t: kopiert ? 'Text ist kopiert' : 'Ergebnis verschicken' }, { id: 'titel', t: 'Zum Titel' }]);
    if (w === 'teilen') kopiert = await verschicke(`Rüttelpokal: ${z.map((s, i) => `${i + 1}. ${s.name} (${s.punkte})`).join(', ')}.`, HIER) === 'kopiert';
  } while (w === 'teilen');
  if (w === 'nochmal') return pokal(neuerPokal(st.spieler, st.liste));
}
const neuerPokal = (spieler, liste) => ({ spieler, liste, seeds: liste.map(id => wuerfle(spielMit(id))), i: 0, erg: [] });
const pokalGueltig = st => st && Array.isArray(st.spieler) && st.spieler.length && Array.isArray(st.liste) && st.liste.every(spielMit) && st.i < st.liste.length && Array.isArray(st.erg);
async function neuerAblauf() {
  let spieler = null; while (!spieler) { const n = await anzahl(); if (!n) return; spieler = await namen({ anzahl: n }); }
  zeige(t => b.programmBild(t), 0, 'Welche Spiele?'); warteMusik();
  const w = await frage(f => [reihe(...GRUPPEN.map((n, i) => taste({ id: i, t: n, u: beta(n) ? 'Beta' : '3 Spiele', haupt: !beta(n) && GRUPPEN.some(beta) }, f))), block('tasten', taste({ id: 3, t: 'Querbeet', u: 'Aus jeder Gruppe eins, ausgelost', probe: GRUPPEN.some(beta) }, f), taste({ id: 4, t: 'Alle neun', u: 'Der große Pokal', haupt: !GRUPPEN.some(beta), probe: GRUPPEN.some(beta) }, f))], { zurueck: null });
  if (w === null) return;
  const l = w === 4 ? SPIELE : w === 3 ? [0, 1, 2].map(i => { const a = SPIELE.filter(s => s.gruppe === i); return a[Math.random() * a.length | 0]; }) : SPIELE.filter(s => s.gruppe === w);
  await pokal(neuerPokal(spieler, l.map(s => s.id)));
}

// ---------- Los geht's ----------
async function rekordTafel() { zeige(t => b.rekorde(lade('rekorde', {}), t), 6, 'Rekorde auf diesem Handy'); await frage(f => [satz('Die besten Ergebnisse auf diesem Handy.'), listeDa() && taste({ id: 2, t: 'Bestenliste für alle', probe: beta('LISTE') }, f), taste({ id: 1, t: 'Zurück', haupt: true, klasse: 'unten-an' }, f)], { zurueck: 1 }) === 2 && await weltListe(); }
async function los() {
  const gegner = ausLink();
  await frage(f => [taste({ id: 1, t: 'Einschalten', haupt: true, gross: true }, f), satz('Zwei Daumen genügen. Mit Ton macht es mehr Spaß.')]);
  if (!ruhig.matches) { FX.laden(); zeige(b.laden, 14, 'Lädt'); deck.replaceChildren(); const roehre = $('roehre');
    setTimeout(() => roehre.classList.add('laedt'), 500); setTimeout(() => roehre.classList.remove('laedt'), 1600); await new Promise(r => setTimeout(r, 2200)); }
  if (gegner) {
    spielHymne(gegner.n); zeige(t => b.fordert(gegner, gegner.sp, t), 2, `${gegner.n} fordert dich heraus: ${gegner.sp.name}, ${gegner.sp.wert(gegner.w)}`);
    if (await wahl([{ id: 1, t: 'Annehmen', haupt: true, gross: true }, { id: 0, t: 'Zum Titel' }], { zurueck: 0 })) { const n = await meinName(); if (n) await einzeln(gegner.sp, n, gegner); }
  }
  for (let kopiert = false; ;) {
    const st = lade('pokal', null), fort = pokalGueltig(st);
    if (szene !== titelBild) zeige(titelBild, 6, 'Rüttelpokal'); titelMusik();
    const w = await wahl([fort && { id: 'fort', t: 'Pokal fortsetzen', u: `${st.spieler.join(', ').slice(0, 30)}: Spiel ${Math.min(st.i + 1, st.liste.length)} von ${st.liste.length}`, haupt: true }, { id: 'neu', t: 'Neuer Pokal', u: fort ? '' : 'Bis zu acht Leute, Handy reihum', haupt: !fort }, frei('DUELL') ? [{ id: 'einzeln', t: 'Eine Disziplin' }, { id: 'duell', t: 'Duell zu zweit', probe: beta('DUELL') }] : { id: 'einzeln', t: 'Eine Disziplin', u: fort ? '' : 'Üben und andere herausfordern' }, [{ id: 'rekorde', t: 'Rekorde' }, { id: 'teilen', t: kopiert ? 'Link kopiert' : 'Spiel verschicken' }]]);
    if (w === 'teilen') { kopiert = await verschicke('Rüttelpokal: neun Disziplinen, zwei Daumen. Wer holt den Pokal?', HIER) === 'kopiert'; continue; }
    kopiert = false;
    if (w === 'fort') await pokal(st); if (w === 'neu') await neuerAblauf(); if (w === 'einzeln') await disziplinen(); if (w === 'duell') await duell(); if (w === 'rekorde') await rekordTafel();
  }
}
const titelBild = t => b.titel(t, neig);
function sicht() { const v = visualViewport; document.documentElement.style.setProperty('--sicht', Math.round(v ? v.height : innerHeight) + 'px'); if (v && v.offsetTop) scrollTo(0, 0); gfx.groesse(); }
visualViewport?.addEventListener('resize', sicht); addEventListener('resize', sicht); addEventListener('orientationchange', () => setTimeout(sicht, 250)); sicht();
// Zweiter Herausforderungs-Link im selben Tab: neu laden, sonst bliebe die alte stehen. Ein Pokal ist gespeichert.
addEventListener('hashchange', () => { if (/[#&]d=/.test(location.hash)) location.reload(); });
requestAnimationFrame(takt); los();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
