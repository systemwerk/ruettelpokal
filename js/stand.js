// Was ist freigegeben? 'fertig' = ohne Zusatz, 'beta' = spielbar mit Hinweis, 'zu' = noch nicht sichtbar.
export const STAND = { WINTER: 'fertig', SOMMER: 'fertig', RENNEN: 'fertig', DUELL: 'fertig', ZIMMER: 'fertig', LISTE: 'zu' };
export const beta = was => STAND[was] === 'beta';
export const offen = was => STAND[was] !== 'zu';
