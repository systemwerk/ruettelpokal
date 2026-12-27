// Nachgeahmte Spieler. k = Koennen 0..1, r = Zufall. Reaktionszeit und Fehler haengen am Koennen.
const verz = (n) => { const q = []; return v => { q.push(v); return q.length > n ? q.shift() : q[0]; }; };
export const BOTS = {
  skisprung(s, k, r) {
    const seh = verz(Math.round(120 * (.32 - .12 * k))); let ziel = null, land = null, vers = 0;
    return t => {
      if (s.versuch !== vers) { vers = s.versuch; ziel = -2 - r() * 1 + (r() - .5) * (1 - k) * 12; land = 2.5 + (r() - .5) * (1 - k) * 5; }
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'anlauf') return { l: s.s > ziel && s.q === null };
      if (s.phase === 'flug') { const v = seh(s.p + s.pv * .35 * k); if (s.y > 20 && s.hoeheTest() < land) return { l: 1, r: 1 }; const tot = 3 + 6 * (1 - k); return { l: v > tot, r: v < -tot }; }
      return { l: s.phase === 'wertung' && s.pt > 3 && (t * 2 | 0) & 1 };
    };
  },
  sprint(s, k, r) {
    const rate = 5 + 5 * k; let nae = 0, seite = 0, bis = 0;
    return t => {
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'aus') return { l: s.pt > 3 };
      if (s.phase !== 'lauf' || s.pt < .32 - .12 * k) return {};
      if (t >= nae) { if (r() > .02 * (1 - k)) seite ^= 1; nae = t + (1 / rate) * (.75 + .5 * r()); bis = t + .05; }
      return t < bis ? (seite ? { r: 1 } : { l: 1 }) : {};
    };
  },
  biathlon(s, k, r) {
    let seite = 0, bis = 0, wart = .5; const seh = verz(Math.round(120 * (.24 - .1 * k)));
    return t => {
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'ziel') return { l: s.pt > 3 };
      if (s.phase === 'ski') { if (s.seit > wart) { seite ^= 1; bis = t + .06; wart = .46 + (r() - .5) * .5 * (1 - k) + .02; } return t < bis ? (seite ? { r: 1 } : { l: 1 }) : {}; }
      const d = seh(Math.hypot(s.gx + s.dx - s.zielX(), s.dy)); const schuss = s.warte < -.3 && d < 7 + 9 * (1 - k); return { l: s.warte < .1 && s.luft > .05 && s.nr < 5, r: schuss && (t * 8 | 0) & 1 };
    };
  },
  bob(s, k, r) {
    const seh = verz(Math.round(120 * (.3 - .14 * k))); let seite = 0, nae = 0, bis = 0;
    return t => {
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'ziel') return { l: s.pt > 3 };
      if (s.phase === 'schieben') { if (t >= nae) { seite ^= 1; nae = t + 1 / (5 + 5 * k); bis = t + .05; } return t < bis ? (seite ? { r: 1 } : { l: 1 }) : {}; }
      const v = seh(s.w + s.wv * .3 * (.3 + .7 * k)), tot = .55 + .3 * (1 - k); return { l: v > tot, r: v < -tot };
    };
  },
  turmsprung(s, k, r) {
    let nr = 0, plan, kr;
    return t => {
      if (nr !== s.nr) { nr = s.nr; plan = { brett: r() * 3 | 0, rueck: r() < .5, los: 2.2 + r() * .3, art: k > .4 && r() < .4, fehl: (r() - .5) * (1 - k) * 50 }; kr = .97 - (1 - k) * r() * .6; }
      if (s.phase === 'hoehe') { const an = s.pt > .5 && (t * 5 | 0) & 1; return s.brett === plan.brett ? { r: an } : { l: an }; } if (s.phase === 'richtung') return s.pt > .5 ? plan.rueck ? { r: 1 } : { l: 1 } : {};
      if (s.phase === 'warten') return { l: s.pt > .5 && s.balken > kr }; if (s.phase === 'wertung') return { l: s.pt > 3 && (t * 2 | 0) & 1 }; if (s.phase !== 'luft' || s.pt < .1) return {};
      // Rest bis zum Wasser vorausrechnen: strecken, wenn die Restdrehung senkrecht endet
      const rest = (-s.vy + Math.sqrt(s.vy * s.vy + 2 * 4.3 * Math.max(0, 9.9 - s.y))) / 4.3, end = (s.w + rest * .30 * 360 + s.hock * 30 + plan.fehl) / 180;
      if (s.aus === nr) return {}; const ziel = Math.abs(end - Math.round(end)) < .05; if (rest < 1.05 && ziel || rest < .3) { s.aus = nr; return {}; } if (s.aus !== undefined && s.aus !== nr) s.aus = undefined;
      return s.pt < 1.15 && plan.art ? { r: 1 } : { l: 1 };
    };
  },
  kajak(s, k, r) {
    let nae = 0, bis = 0, seite = 0, irr = 0, irrT = 0; const seh = verz(Math.round(120 * (.3 - .14 * k)));
    return t => {
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'ziel') return { l: s.pt > 3 };
      if (t > irrT) { irrT = t + 1.3; irr = (r() - .5) * 34 * (1 - k); }
      const st = s.steine.find(a => a.y > s.y && a.y < s.y + 60 && Math.abs(a.x - s.x) < a.r + 12), T = s.tore.find(a => a.y > s.y - 2), zy = T ? T.y : s.y + 90, zx = T ? T.x : s.mitte(s.y + 60);
      let w = Math.atan((zx + irr - s.x) / Math.max(20, zy - s.y)) * 1.5; if (st) w = s.x < st.x ? -.7 : .7; const fehler = seh(w - s.h - s.hv * .25);
      if (t >= nae) { seite = fehler > .12 ? 1 : fehler < -.12 ? 0 : seite ^ 1; nae = t + 1 / (3.2 + 2.6 * k); bis = t + .07; }
      return t < bis ? (seite ? { r: 1 } : { l: 1 }) : {};
    };
  },
  schwimmen(s, k, r) {
    const streu = () => (r() + r() - 1) * (.15 + .33 * (1 - k)); let nr = -1, fehler = 0, bis = 0, seite = 1, luft = 0, kehr = streu(), los = .16 + .25 * (1 - k) + r() * .08;
    const beide = { l: 1, r: 1 }, taste = () => seite === 2 ? { r: 1 } : { l: 1 };
    return t => {
      if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'ziel') return { l: s.pt > 3 }; if (s.phase === 'block') return s.pt > los ? beide : {};
      if (s.phase === 'flug') return s.pt < .1 ? beide : {}; if (s.phase === 'wand') return 50 - s.d < .8 + (kehr + .02) * s.v ? beide : {}; if (s.phase !== 'zug') return {};
      if (t < bis) return taste();
      // Zug nr: der Zeiger kommt in T - seit Sekunden an, fehler verschiebt den Tipp nach vorn oder hinten
      if (nr < s.nr) { nr = s.nr; fehler = streu(); luft = s.luft < .16 + .22 * k && r() < .25 + .75 * k; }
      if (fehler < 1 && s.seit >= s.T + Math.min(-.01, fehler)) { fehler = 9; seite = s.seite; if (r() < .12 * (1 - k)) return {}; bis = t + (luft ? 1.05 : .09); return taste(); }
      return {};
    };
  }
};
const fahrer = (s, k, r) => {
  const seh = verz(Math.round(120 * (.28 - .13 * k))); let irr = 0, irrT = 0, spur = 0, st = 0;
  return t => {
    if (s.phase === 'warten') return { l: s.pt > .6 }; if (s.phase === 'ziel') return { l: s.pt > 3 }; if (s.phase !== 'fahrt') return {};
    if (t > irrT) { irrT = t + 1; irr = (r() - .5) * .9 * (1 - k); }
    if (t > st) { st = t + .12; const frei = [-.62, 0, .62].map(x => { let d = 9e9; for (const a of s.autos) { const q = a.z - s.z - 950; if (q > -300 && q < 200 * 34 && Math.abs(a.x - x) < a.b + .05) d = Math.min(d, q); } return d - Math.abs(x - s.x) * 900 - (Math.abs(x - s.x) > .9 ? 1500 : 0); }); if (r() < .5 + .5 * k) spur = [-.62, 0, .62][frei.indexOf(Math.max(...frei))]; }
    const S = s.S[Math.min(s.S.length - 1, s.seg + 4)], p = s.v / 12600, vor = S.k * p * p * .31 / 2.5, d = seh(spur + irr - s.x), u = d * 3.2 + vor;
    return { l: u < -.35 && (u < -.8 || (t * 14 | 0) & 1), r: u > .35 && (u > .8 || (t * 14 | 0) & 1) };
  };
};
Object.assign(BOTS, { kueste: fahrer, pass: fahrer, nacht: fahrer });
