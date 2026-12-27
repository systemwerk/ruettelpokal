// Ablauf: Einschalten, Titel, Pokal oder einzelne Disziplin, Ergebnis, Siegerehrung.
import * as gfx from './gfx.js';
import * as b from './bilder.js';
import { norm } from './font.js';
import { flagge } from './flagge.js';
import { symbol } from './symbole.js';
import { SPIELE, GRUPPEN, spielMit } from './spiele/alle.js';
import { beta, offen as frei } from './stand.js';
import * as bl from './bestenliste.js';
import * as zs from './zimmerspiele.js';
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
    rest += dt; const s = lauf.spiele;
    while (rest >= SCHRITT) { rest -= SCHRITT; s.forEach((x, i) => { if (!x.fertig) x.schritt(SCHRITT, lauf.eingabe(i)); }); if (s.every(x => x.fertig)) { const l = lauf; malSpiele(l); lauf = null; l.fertig(s.map(x => x.ergebnis)); return; } }
    malSpiele(lauf);
  } else if (lauf) malSpiele(lauf, () => { b.kasten(84, 88, 152, 56, 7); gfx.gross('PAUSE', 160, 108, 7, { m: 'm' }); });
  else { szene(ruhig.matches ? 6 : (jetzt - szeneAb) / 1000); gfx.zeigen(); }
}
function malSpiele(l, drueber) { // ein Bild oder zwei nebeneinander
  l.spiele.forEach((s, i) => { if (l.spiele.length > 1) gfx.cls(1); s.malen(); if (drueber) drueber(); else if (l.spiele.length > 1 && s.fertig && !l.spiele[1 - i].fertig) zs.wartet(l.sp, s.ergebnis.wert, l.wer[1 - i]); gfx.zeigen(i); });
}

// ---------- Tasten im Gehaeuse ----------
function taste({ t, u, haupt, gross, id, sym, klasse, probe }, ab) {
  const k = document.createElement('button'); k.type = 'button'; k.className = 'taste' + (haupt ? ' haupt' : '') + (gross ? ' gross' : '') + (sym ? ' mit' : '') + (klasse ? ' ' + klasse : '');
  if (sym) k.innerHTML = symbol(sym);
  const s = document.createElement('span'); s.textContent = t; k.append(s);
  if (u) { const z = document.createElement('small'); z.textContent = u; k.append(z); }
  if (probe) { const z = document.createElement('b'); z.className = 'beta'; z.textContent = 'Beta'; k.append(z); }
  k.addEventListener('click', () => { starten(); FX.weiter(); summ(8); ab(id); }); return k;
}
let abbruch = null; // was die Taste oben links gerade ausloest
function stoppBild(sym, t) { // Zurueck im Menue, Pause im Spiel
  if (stopp.dataset.t === t) return; stopp.dataset.t = t; stopp.innerHTML = symbol(sym); const s = document.createElement('span'); s.textContent = t; stopp.append(s);
}
// Zeigt Tasten und wartet auf eine davon. aufbau(fertig) liefert die Elemente.
function frage(aufbau, { zurueck, modus = 'menue', oben = ['links', 'Zurück'] } = {}) {
  return new Promise(ok => {
    const fertig = w => { if (deck.dataset.lauf !== nr) return; abbruch = null; ok(w); };
    const nr = deck.dataset.lauf = String(Math.random());
    geraet.className = modus; deck.replaceChildren(...aufbau(fertig).filter(Boolean));
    stopp.hidden = zurueck === undefined; stoppBild(...oben); abbruch = zurueck === undefined ? null : () => fertig(zurueck); gfx.groesse();
    if (mitTasten) (deck.querySelector('input') || deck.querySelector('.haupt') || deck.querySelector('button'))?.focus();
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
// l und r gehoeren dem ersten Spieler, l2 und r2 dem zweiten im Doppelbild
const PLATZ = [['l', 'r'], ['l2', 'r2']], finger = new Map(), halten = { l: 0, r: 0, l2: 0, r2: 0 }, offen = { l: 0, r: 0, l2: 0, r2: 0 }; let pads = {};
const zuZweit = () => lauf?.spiele.length > 1;
function druck(s, an) {
  if (an) { halten[s]++; offen[s] = Math.min(3, offen[s] + 1); summ(6); } else halten[s] = Math.max(0, halten[s] - 1);
  pads[s]?.classList.toggle('unten', halten[s] > 0);
}
function loslassen() { finger.clear(); tastatur.clear(); for (const s in halten) halten[s] = offen[s] = 0; for (const s in pads) pads[s].classList.remove('unten'); }
const spielt = () => lauf && !lauf.pause;
addEventListener('pointerdown', e => {
  starten(); mitTasten = false;
  if (!spielt()) { if (e.target === leinwand) { neigZiel = e.offsetX < leinwand.clientWidth / 2 ? -1 : 1; FX.taste(); } return; }
  if (e.target.closest('#leiste button')) return;
  const x = e.clientX / innerWidth, s = zuZweit() ? PLATZ.flat()[Math.max(0, Math.min(3, x * 4 | 0))] : x < .5 ? 'l' : 'r'; finger.set(e.pointerId, s); druck(s, true);
}, { passive: true });
const hoch = e => { starten(); neigZiel = 0; const s = finger.get(e.pointerId); if (s) { finger.delete(e.pointerId); druck(s, false); } };
addEventListener('pointerup', hoch); addEventListener('pointercancel', hoch);
addEventListener('touchstart', e => { if (spielt() && !e.target.closest('#leiste button')) e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => { if (!e.target.closest?.('.anleitung, .namen')) e.preventDefault(); }, { passive: false });
addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
addEventListener('dblclick', e => e.preventDefault());
const tastatur = new Map(), SEITE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, SEITE2 = { KeyA: 'l', KeyD: 'r', ArrowLeft: 'l2', ArrowRight: 'r2' };
const tastaturDa = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches; let mitTasten = false; // zuletzt mit der Tastatur bedient?
const RICHTUNG = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
function springe([dx, dy]) { // Pfeiltasten wandern zur naechsten Taste in dieser Richtung
  const k = [...deck.querySelectorAll('button:not(:disabled), input:not(:disabled)')], a = document.activeElement; if (!k.length) return;
  if (!k.includes(a)) { (deck.querySelector('.haupt') || k[0]).focus(); return; }
  const mitte = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mitte(a); let best = 1e9, ziel = null;
  for (const e of k) { const [u, v] = mitte(e), vor = (u - x) * dx + (v - y) * dy, quer = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (e !== a && vor > 4 && !(dx && quer > 20) && vor + quer * .5 < best) { best = vor + quer * .5; ziel = e; } }
  ziel?.focus();
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') { mitTasten = true; abbruch?.(); return; }
  if (e.key === 'Enter' && e.repeat && e.target.tagName === 'BUTTON') { e.preventDefault(); return; } // gehalten soll nicht durch die Tafeln rauschen
  if (e.key === 'Enter' && !e.repeat && !spielt() && !duellLaeuft && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); mitTasten = true; deck.querySelector('.haupt')?.click(); return; } // nichts ausgewaehlt: die rote Taste
  if (!spielt() && !duellLaeuft && !e.metaKey && !e.ctrlKey && !e.altKey) { mitTasten = true; const w = RICHTUNG[e.code]; if (w && (e.target.tagName !== 'INPUT' || w[1])) { e.preventDefault(); springe(w); } }
  const s = (zuZweit() ? SEITE2 : SEITE)[e.code]; if (!s || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (spielt()) { e.preventDefault(); if (!e.repeat && !tastatur.has(e.code)) { tastatur.set(e.code, s); druck(s, true); } } else if (!e.repeat) neigZiel = SEITE[e.code] === 'l' ? -1 : 1;
});
addEventListener('keyup', e => { neigZiel = 0; const s = tastatur.get(e.code); if (s) { tastatur.delete(e.code); druck(s, false); } });
function eingabe(platz = 0) { // ein Tipp je Rechenschritt, damit auch schnelle Tipps zwischen zwei Bildern zaehlen
  const [l, r] = PLATZ[platz], lp = offen[l] > 0, rp = offen[r] > 0; if (lp) offen[l]--; if (rp) offen[r]--;
  return { l: halten[l] > 0 || lp, r: halten[r] > 0 || rp, lp, rp };
}

// ---------- Eine Disziplin spielen ----------
// name: einer, oder zwei Namen als Feld fuer das Doppelbild; dann kommen auch zwei Ergebnisse zurueck
const TASTEN1 = ['A oder ←', 'D oder →'], TASTEN2 = [['A', 'D'], ['←', '→']];
async function spiele(sp, name, { seed, geist, pokal }) {
  const wer = [].concat(name), doppel = wer.length > 1;
  const rek = lade('rekorde', {})[sp.id]?.[0];
  const wort = p => p.querySelector('span');
  const neu = () => wer.map((name, i) => {
    const [pl, pr] = PLATZ[i], k = { seed, name, farben: flagge(name), geist: geist || null, rekordWeite: rek?.x || 0, tasten(l, r) { if (pads[pl]) { wort(pads[pl]).textContent = l; wort(pads[pr]).textContent = r; } } };
    return sp.neu(k);
  });
  musikStop(); loslassen(); setzeRand(sp.rand); let spiel;
  const feld = () => {
    geraet.className = doppel ? 'doppel' : 'spiel'; stopp.hidden = false; stoppBild('pause', 'Pause'); const alt = pads; pads = {};
    wer.forEach((_, i) => PLATZ[i].forEach((s, j) => {
      const d = block('taste daumen ' + 'lr'[j]), z = document.createElement('span'); d.innerHTML = symbol(j ? 'rechts' : 'links'); z.textContent = alt[s] && spiel ? wort(alt[s]).textContent : sp.tasten[j]; d.append(z);
      if (tastaturDa) { const u = document.createElement('small'); u.textContent = doppel ? TASTEN2[i][j] : TASTEN1[j]; d.append(u); } pads[s] = d;
    }));
    deck.dataset.lauf = ''; deck.replaceChildren(...(doppel ? wer.map((n, i) => block('platz', satz(n, 'satz wer'), ...PLATZ[i].map(s => pads[s]))) : Object.values(pads))); gfx.teilen(wer.length);
  };
  const still = () => spiel.forEach(s => s.still());
  feld(); spiel = neu(); leinwand.setAttribute('aria-label', sp.name);
  const aus = await new Promise(ok => {
    const pausiere = async () => {
      if (!lauf || lauf.pause) return; lauf.pause = true; loslassen(); schlafen(true);
      const w = await wahl([{ id: 'weiter', t: 'Weiter', sym: 'fort', haupt: true }, !pokal && { id: 'neu', t: 'Von vorn', sym: 'vorn' }, { id: 'ab', t: pokal ? 'Zum Titel' : 'Aufhören', sym: pokal ? 'haus' : 'links', u: pokal ? pokal === 'zimmer' ? 'Die Spiele warten auf euch' : 'Der Pokal wartet auf dich' : '' }], { zurueck: 'weiter', modus: doppel ? 'doppel' : 'menue', oben: ['fort', 'Weiter'] });
      schlafen(false);
      if (w === 'ab') { still(); lauf = null; pads = {}; ok(null); return; }
      if (w === 'neu') { still(); pads = {}; feld(); spiel = neu(); lauf.spiele = spiel; } else feld();
      rest = 0; lauf.pause = false; abbruch = pausiere;
    };
    rest = 0; lauf = { spiele: spiel, sp, wer, eingabe, pause: false, fertig: e => ok(doppel ? e : e[0]) }; abbruch = pausiere;
  });
  abbruch = null; pads = {}; loslassen(); gfx.teilen(1); return aus;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (spielt()) abbruch?.(); schlafen(true); } else if (!lauf?.pause) schlafen(false); });

async function anleitung(sp, name, seed, { zwei, ...o } = {}) { // zwei: beide Namen, wenn gleichzeitig gespielt wird
  const vor = sp.neu({ seed, name, farben: flagge(name), tasten() {}, geist: null, rekordWeite: 0 });
  const l = document.createElement('ul'); l.className = 'anleitung'; let dran = -1;
  // Hat die Disziplin einen Trickfilm, zeigt er die Bedienung; der Satz, der gerade vorgefuehrt wird, bekommt den Pfeil
  zeige(t => { const n = vor.vorfuehren ? vor.vorfuehren(t) : (vor.malen(), -1); b.info(sp, t, zwei ? '' : name); if (n !== dran && !ruhig.matches) { dran = n; [...l.children].forEach((z, i) => z.classList.toggle('jetzt', i === n)); } }, sp.rand, sp.name + '. ' + sp.hilfe.join(' ')); for (const h of [...sp.hilfe, zwei ? `${zwei[0]} spielt links mit A und D, ${zwei[1]} rechts mit ← und →.` : tastaturDa && 'Tastatur: ← und → oder A und D, Esc hält an.'].filter(Boolean)) { const z = document.createElement('li'); z.textContent = h; l.append(z); }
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
async function anzahl(ab = 1) { // wie viele spielen mit? ab bis 8, die letzte Wahl ist hervorgehoben
  const alt = lade('anzahl', 0); zeige(t => b.anzahlBild(t), 6, 'Wie viele spielen mit?'); warteMusik();
  const zahl = f => n => { const k = taste({ id: n, t: String(n), haupt: n === alt, klasse: 'zahl' }, f); k.setAttribute('aria-label', n + ' Spieler'); return k; };
  const n = await frage(f => [satz('Wie viele spielen mit? Danach geht das Handy reihum.'), block('tasten', reihe(...[1, 2, 3, 4, 5].filter(n => n >= ab).slice(0, 4).map(zahl(f))), reihe(...[5, 6, 7, 8].filter(n => n > ab + 3).map(zahl(f))))], { zurueck: 0 });
  if (n) sichere('anzahl', n); return n;
}
async function mannschaft(ab) { // Spielerzahl, dann Namen; zurueck bei den Namen fuehrt wieder zur Zahl
  for (;;) { const n = await anzahl(ab); if (!n) return null; const l = await namen({ anzahl: n }); if (l) return l; }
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
        w = await wahl([{ id: 'nochmal', t: 'Nochmal', sym: 'vorn', haupt: true }, listeDa() && bl.nameFuer(name) && !drin && { id: 'liste', t: 'In die Bestenliste', sym: 'rekorde', u: 'Öffentlich sichtbar, Spitzname reicht', probe: beta('LISTE') }, { id: 'teilen', sym: 'teilen', t: kopiert ? 'Link ist kopiert' : gegner ? 'Zurückschicken' : 'Herausfordern', u: kopiert ? 'Jetzt im Chat einfügen' : 'Link mit deinem Ergebnis' }, { id: 'zurueck', t: 'Zurück', sym: 'links' }], { zurueck: 'zurueck' });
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
    // Jede Gruppe ist eine Spalte unter ihrem Bild; hat eine Gruppe mehr Spiele, werden ihre Tasten flacher
    const je = GRUPPEN.map((_, i) => SPIELE.filter(s => s.gruppe === i).length), ggt = (a, c) => c ? ggt(c, a % c) : a, zeilen = je.reduce((a, c) => a * c / ggt(a, c)), viel = Math.max(...je) > 3;
    const w = await frage(f => { const raster = block('neun', ...SPIELE.map(s => { const k = taste({ id: s.id, t: s.kurz, sym: s.id, klasse: je[s.gruppe] > 3 ? 'flach' : '', probe: beta(GRUPPEN[s.gruppe]) }, f); k.style.gridColumn = s.gruppe + 1; k.style.gridRow = 'span ' + zeilen / je[s.gruppe]; return k; })); raster.style.gridTemplateRows = `repeat(${zeilen}, minmax(0, 1fr))`;
      return [raster, taste({ id: 'name', t: 'Es spielt: ' + name, sym: 'einzeln', klasse: 'klein' }, f)]; }, { zurueck: null, modus: viel ? 'menue viel' : 'menue' });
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
    const w = await wahl([[{ id: -1, t: 'Vorige', sym: 'links', klasse: 'klein' }, { id: 1, t: 'Nächste', sym: 'rechts', klasse: 'klein' }], { id: 0, t: 'Zurück', sym: 'links', haupt: true }], { zurueck: 0 });
    if (!w) return; i = (i + w + SPIELE.length) % SPIELE.length;
  }
}

// ---------- Duell zu zweit ----------
async function duell() {
  const wer = await namen({ zwei: true }); if (!wer) return;
  let erg = null; for (;;) {
    zeige(t => b.duell(wer, erg, t), 6, erg ? `${wer[erg.sieger]} gewinnt ${Math.max(...erg.stand)} zu ${Math.min(...erg.stand)}` : `${wer[0]} gegen ${wer[1]}`); if (!erg) warteMusik();
    const w = await frage(f => [!erg && satz(DUELLHILFE), block('tasten', taste({ id: 1, t: erg ? 'Revanche' : 'Los', haupt: true, gross: true }, f), erg && taste({ id: 0, t: 'Zum Titel', sym: 'haus' }, f))], { zurueck: 0 }); if (!w) return;
    musikStop(); duellLaeuft = true; abbruch = null; try { erg = await spielePong({ eltern: document.body, namen: wer }) || erg; } finally { duellLaeuft = false; }
  }
}

// ---------- Pokal ----------
const PUNKTE = [5, 3, 2, 1], ZAHLWORT = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][SPIELE.length] || SPIELE.length;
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
// Alle treten reihum in Disziplin st.i an; false, wenn jemand abbricht. ort: unter welchem Namen der Stand gespeichert wird
async function reihumSpielen(st, ort) {
  const allein = st.spieler.length === 1, sp = spielMit(st.liste[st.i]); st.erg[st.i] ??= [];
  while (st.erg[st.i].length < st.spieler.length) {
    sichere(ort, st); const da = st.erg[st.i], name = st.spieler[da.length];
    if (!allein) { spielHymne(name); zeige(t => b.reihum(name, t, sp), 0, 'Jetzt dran: ' + name); if (!await wahl([{ id: 1, t: `Ich bin ${name}`, u: da.length || st.i ? 'Handy weitergeben' : 'Du fängst an', haupt: true, gross: true }], { zurueck: 0 })) return false; } else warteMusik();
    if (!await anleitung(sp, name, st.seeds[st.i])) return false;
    const vorn = da.length ? da.reduce((a, c, j) => !a || besser(sp, c.w, a.w) ? { ...c, name: st.spieler[j] } : a, null) : null;
    const e = await spiele(sp, name, { seed: st.seeds[st.i], pokal: ort, geist: vorn?.spur ? { name: vorn.name, farben: flagge(vorn.name), spur: vorn.spur } : null }); if (!e) return false;
    const neu = merke(sp, name, e.wert, e.weite); da.push({ w: e.wert, ...(e.spur ? { spur: e.spur } : {}) }); sichere(ort, st);
    const platz = da.length > 1 ? 1 + da.filter(a => besser(sp, a.w, e.wert)).length : 0; warteMusik();
    zeige(t => b.ergebnis({ name, sp, wert: e.wert, text: e.text, medaille: medaille(sp, e.wert), neu, platz }, t), 6, `${name}: ${sp.wert(e.wert)}`);
    await wahl([{ id: 1, t: 'Weiter', haupt: true, gross: true }]);
  }
  return true;
}
async function pokal(st) {
  const allein = st.spieler.length === 1;
  for (; st.i < st.liste.length; st.i++) {
    const sp = spielMit(st.liste[st.i]); if (!await reihumSpielen(st, 'pokal')) return;
    const z = wertung(st, st.i), letzte = st.i === st.liste.length - 1;
    if (!allein || !letzte) { zeige(t => b.tabelle(null, sp, z, t, letzte), 6, z.map((s, i) => `${i + 1}. ${s.name}, ${s.punkte} Punkte`).join('. ')); if (!await wahl([{ id: 1, t: letzte ? 'Zur Siegerehrung' : 'Nächste Disziplin', u: letzte ? '' : spielMit(st.liste[st.i + 1]).name, haupt: true, gross: !!letzte }], { zurueck: 0 })) { st.i++; if (!letzte) sichere('pokal', st); return; } }
  }
  const z = wertung(st, st.liste.length - 1); sichere('pokal', null); spielHymne(z[0].name); FX.jubel(1); summ([60, 40, 60, 40, 160]);
  zeige(t => b.ehrung(z, t, allein), 6, `Der Pokal geht an ${z[0].name}`);
  let w, kopiert; do {
    w = await wahl([{ id: 'nochmal', t: 'Revanche', sym: 'vorn', u: 'Gleiche Leute, neue Runde', haupt: true }, { id: 'teilen', t: kopiert ? 'Text ist kopiert' : 'Ergebnis verschicken', sym: 'teilen' }, { id: 'titel', t: 'Zum Titel', sym: 'haus' }]);
    if (w === 'teilen') kopiert = await verschicke(`Rüttelpokal: ${z.map((s, i) => `${i + 1}. ${s.name} (${s.punkte})`).join(', ')}.`, HIER) === 'kopiert';
  } while (w === 'teilen');
  if (w === 'nochmal') return pokal(neuerPokal(st.spieler, st.liste));
}
const neuerPokal = (spieler, liste) => ({ spieler, liste, seeds: liste.map(id => wuerfle(spielMit(id))), i: 0, erg: [] });
const pokalGueltig = st => st && Array.isArray(st.spieler) && st.spieler.length && Array.isArray(st.liste) && st.liste.every(spielMit) && st.i < st.liste.length && Array.isArray(st.erg);
async function programm() { // welche Disziplinen? null = zurueck
  zeige(t => b.programmBild(t), 0, 'Welche Spiele?'); warteMusik();
  const w = await frage(f => [reihe(...GRUPPEN.map((n, i) => taste({ id: i, t: n, sym: n.toLowerCase(), u: beta(n) ? 'Beta' : SPIELE.filter(s => s.gruppe === i).length + ' Spiele', haupt: !beta(n) && GRUPPEN.some(beta) }, f))), block('tasten', taste({ id: 3, t: 'Querbeet', sym: 'querbeet', u: 'Aus jeder Gruppe eins, ausgelost', probe: GRUPPEN.some(beta) }, f), taste({ id: 4, t: 'Alle ' + ZAHLWORT, sym: 'alle', u: 'Der große Pokal', haupt: !GRUPPEN.some(beta), probe: GRUPPEN.some(beta) }, f))], { zurueck: null });
  if (w === null) return null;
  const l = w === 4 ? SPIELE : w === 3 ? [0, 1, 2].map(i => { const a = SPIELE.filter(s => s.gruppe === i); return a[Math.random() * a.length | 0]; }) : SPIELE.filter(s => s.gruppe === w);
  return l.map(s => s.id);
}
async function neuerAblauf() {
  const spieler = await mannschaft(); if (!spieler) return;
  const liste = await programm(); if (liste) await pokal(neuerPokal(spieler, liste));
}

// ---------- Zimmerspiele ----------
const gleichzeitigGeht = () => tastaturDa || mitTasten || (innerHeight >= 600 && innerWidth > innerHeight); // Tastatur oder grosses Tablet quer
async function neueSpiele() {
  const alt = lade('zimmer', null);
  if (pokalGueltig(alt)) {
    zeige(t => zs.medaillenspiegel(zs.spiegel(alt.spieler, alt.liste.map(spielMit), alt.erg), t, `SPIEL ${alt.i + 1} VON ${alt.liste.length}`), 6, zs.NAME); warteMusik();
    const w = await wahl([{ id: 'fort', t: 'Spiele fortsetzen', sym: 'fort', u: alt.spieler.join(', ').slice(0, 30), haupt: true }, { id: 'neu', t: 'Neue Spiele', sym: 'zimmer' }], { zurueck: 0 }); if (!w) return; if (w === 'fort') return zimmerspiele(alt);
  }
  const spieler = await mannschaft(2); if (!spieler) return; const liste = await programm(); if (!liste) return; let doppel = false;
  if (gleichzeitigGeht()) {
    zeige(t => zs.eroeffnung(spieler, Math.min(t, 1.9)), 6, 'Wie wird gespielt?');
    const w = await wahl([{ id: 'zwei', t: 'Zwei gleichzeitig', u: 'Doppelbild: A und D gegen ← und →', haupt: true }, { id: 'reihum', t: 'Einer nach dem anderen', u: 'Alle an denselben Tasten' }], { zurueck: 0 }); if (!w) return; doppel = w === 'zwei';
  }
  await zimmerspiele({ ...neuerPokal(spieler, liste), doppel });
}
async function zuZweitSpielen(st) { // Zweierlaeufe im Doppelbild, bei ungerader Zahl spielt einer allein; false = abgebrochen
  const sp = spielMit(st.liste[st.i]), n = st.spieler.length; if (st.erg[st.i]?.length === n) return true;
  st.vor ??= Array(n).fill(null); const seed = st.seeds[st.i];
  for (const l of zs.laeufe(n, st.i)) {
    if (l.every(i => st.vor[i])) continue; sichere('zimmer', st); const wer = l.map(i => st.spieler[i]); warteMusik();
    if (!await anleitung(sp, wer[0], seed, wer[1] ? { zwei: wer } : {})) return false;
    const e = await spiele(sp, wer[1] ? wer : wer[0], { seed, pokal: 'zimmer' }); if (!e) return false;
    [].concat(e).forEach((x, j) => { merke(sp, wer[j], x.wert, x.weite); st.vor[l[j]] = { w: x.wert }; }); sichere('zimmer', st); warteMusik();
    const da = st.vor.map((x, i) => [x, st.spieler[i]]).filter(x => x[0]), z = zs.rangfolge(sp, da.map(x => x[1]), da.map(x => x[0]));
    zeige(t => zs.rangliste(sp, z, t, n - da.length), 6, z.map(x => `${x.rang + 1}. ${x.name}, ${sp.wert(x.wert)}`).join('. ')); await wahl([{ id: 1, t: 'Weiter', haupt: true, gross: true }]);
  }
  st.erg[st.i] = st.vor; delete st.vor; sichere('zimmer', st); return true;
}
async function siegerehrung(leute, o, tasten) { // Podest, dann Hymne fuer den ersten Platz
  musikStop(); const ab = ruhig.matches ? 0 : 1000, n = Math.min(3, leute.length), uhren = [];
  for (let i = 0; i < n; i++) uhren.push(setTimeout(() => { FX.treffer(); FX.jubel(i ? .3 : 1); }, zs.AUFTRITT(i, n) * ab)); uhren.push(setTimeout(() => spielHymne(leute[0].name), zs.HYMNE_AB * ab));
  zeige(t => zs.podest(leute, t, o), 6, `${o.titel || o.kopf}: ` + leute.map(l => `${['Gold', 'Silber', 'Bronze'][l.rang]} ${l.name}`).join(', '));
  try { return await tasten(); } finally { uhren.forEach(clearTimeout); }
}
async function zimmerspiele(st) {
  const alle = st.liste.map(spielMit), stand = () => zs.spiegel(st.spieler, alle, st.erg), weiter = (t, u) => wahl([{ id: 1, t, u, haupt: true, gross: !u }], { zurueck: 0 });
  if (!st.i && !st.erg.length && !st.vor) { sichere('zimmer', st); warteMusik(); FX.jubel(1); zeige(t => zs.eroeffnung(st.spieler, t), 6, `${zs.NAME}: ${st.spieler.join(', ')}`); if (!await weiter('Spiele beginnen', 'Zuerst: ' + alle[0].name)) return; }
  for (; st.i < alle.length; st.i++) {
    const sp = alle[st.i]; if (!await (st.doppel ? zuZweitSpielen(st) : reihumSpielen(st, 'zimmer'))) return;
    const leute = zs.rangfolge(sp, st.spieler, st.erg[st.i]).filter(z => z.rang < 3).map(z => ({ ...z, text: sp.wert(z.wert) }));
    if (!await siegerehrung(leute, { titel: sp.name }, () => weiter('Zum Medaillenspiegel'))) return; // beim Fortsetzen kommt die Ehrung noch einmal
    const z = stand(), naechste = alle[st.i + 1]; warteMusik(); zeige(t => zs.medaillenspiegel(z, t, `NACH ${st.i + 1} VON ${alle.length} SPIELEN`), 6, 'Medaillenspiegel. ' + z.map(x => `${x.rang + 1}. ${x.name}: ${zs.medaillenText(x.m)}`).join('. '));
    if (!await weiter(naechste ? 'Nächste Disziplin' : 'Zur Schlussfeier', naechste?.name)) return;
  }
  const z = stand(); sichere('zimmer', null); summ([60, 40, 60, 40, 160]); let kopiert;
  const w = await siegerehrung(z.filter(x => x.rang < 3).map(x => ({ ...x, text: zs.medaillenKurz(x.m) })), { kopf: 'SCHLUSSFEIER', titel: z[1].rang ? 'GESAMTSIEG: ' + z[0].name : 'GETEILTER GESAMTSIEG', ende: true }, async () => {
    for (;;) { const w = await wahl([{ id: 'nochmal', t: 'Revanche', sym: 'vorn', u: 'Gleiche Leute, neue Spiele', haupt: true }, { id: 'teilen', t: kopiert ? 'Text ist kopiert' : 'Medaillenspiegel verschicken', sym: 'teilen' }, { id: 'titel', t: 'Zum Titel', sym: 'haus' }]);
      if (w !== 'teilen') return w; kopiert = await verschicke(`${zs.NAME} beim Rüttelpokal: ${z.map(x => `${x.rang + 1}. ${x.name} (${zs.medaillenText(x.m)})`).join(', ')}.`, HIER) === 'kopiert'; } });
  if (w === 'nochmal') return zimmerspiele({ ...neuerPokal(st.spieler, st.liste), doppel: st.doppel });
}

// ---------- Los geht's ----------
async function rekordTafel() { zeige(t => b.rekorde(lade('rekorde', {}), t), 6, 'Rekorde auf diesem Handy'); await frage(f => [satz('Die besten Ergebnisse auf diesem Handy.'), listeDa() && taste({ id: 2, t: 'Bestenliste für alle', probe: beta('LISTE') }, f), taste({ id: 1, t: 'Zurück', sym: 'links', haupt: true, klasse: 'unten-an' }, f)], { zurueck: 1 }) === 2 && await weltListe(); }
async function los() {
  const gegner = ausLink();
  await frage(f => [taste({ id: 1, t: 'Einschalten', haupt: true, gross: true }, f), satz('Zwei Daumen genügen. Mit Ton macht es mehr Spaß.')]);
  if (!ruhig.matches) { FX.laden(); zeige(b.laden, 14, 'Lädt'); deck.replaceChildren(); const roehre = $('roehre');
    setTimeout(() => roehre.classList.add('laedt'), 500); setTimeout(() => roehre.classList.remove('laedt'), 1600); await new Promise(r => setTimeout(r, 2200)); }
  if (gegner) {
    spielHymne(gegner.n); zeige(t => b.fordert(gegner, gegner.sp, t), 2, `${gegner.n} fordert dich heraus: ${gegner.sp.name}, ${gegner.sp.wert(gegner.w)}`);
    if (await wahl([{ id: 1, t: 'Annehmen', haupt: true, gross: true }, { id: 0, t: 'Zum Titel', sym: 'haus' }], { zurueck: 0 })) { const n = await meinName(); if (n) await einzeln(gegner.sp, n, gegner); }
  }
  for (let kopiert = false; ;) {
    const st = lade('pokal', null), fort = pokalGueltig(st);
    if (szene !== titelBild) zeige(titelBild, 6, 'Rüttelpokal'); titelMusik();
    const w = await wahl([fort && { id: 'fort', t: 'Pokal fortsetzen', sym: 'fort', klasse: 'knapp', u: `Spiel ${Math.min(st.i + 1, st.liste.length)} von ${st.liste.length}: ${st.spieler.join(', ')}`, haupt: true }, [{ id: 'neu', t: 'Neuer Pokal', u: 'Um Punkte', sym: 'pokal', haupt: !fort }, frei('ZIMMER') && { id: 'zimmer', t: zs.NAME, u: 'Um Medaillen', sym: 'zimmer', haupt: !fort, probe: beta('ZIMMER') }], frei('DUELL') ? [{ id: 'einzeln', t: 'Eine Disziplin', u: 'Allein üben', sym: 'einzeln' }, { id: 'duell', t: 'Duell zu zweit', u: 'Ballspiel', sym: 'duell', probe: beta('DUELL') }] : { id: 'einzeln', t: 'Eine Disziplin', sym: 'einzeln', u: 'Üben und andere herausfordern' }, [{ id: 'rekorde', t: 'Rekorde', sym: 'rekorde', klasse: 'klein' }, { id: 'teilen', t: kopiert ? 'Link kopiert' : 'Verschicken', sym: 'teilen', klasse: 'klein' }]]);
    if (w === 'teilen') { kopiert = await verschicke(`Rüttelpokal: ${ZAHLWORT} Disziplinen, zwei Daumen. Wer holt den Pokal?`, HIER) === 'kopiert'; continue; }
    kopiert = false;
    if (w === 'fort') await pokal(st); if (w === 'neu') await neuerAblauf(); if (w === 'zimmer') await neueSpiele(); if (w === 'einzeln') await disziplinen(); if (w === 'duell') await duell(); if (w === 'rekorde') await rekordTafel();
  }
}
const titelBild = t => b.titel(t, neig);
function sicht() { const v = visualViewport; document.documentElement.style.setProperty('--sicht', Math.round(v ? v.height : innerHeight) + 'px'); if (v && v.offsetTop) scrollTo(0, 0); gfx.groesse(); }
visualViewport?.addEventListener('resize', sicht); addEventListener('resize', sicht); addEventListener('orientationchange', () => setTimeout(sicht, 250)); sicht();
// Zweiter Herausforderungs-Link im selben Tab: neu laden, sonst bliebe die alte stehen. Ein Pokal ist gespeichert.
addEventListener('hashchange', () => { if (/[#&]d=/.test(location.hash)) location.reload(); });
requestAnimationFrame(takt); los();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
