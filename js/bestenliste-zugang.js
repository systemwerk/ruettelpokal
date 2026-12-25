// Zugang zum Speicher der Bestenliste. Beide leer heisst: Bestenliste aus,
// aktiv() liefert false, nichts geht ins Netz.
// ADRESSE: die Projekt-Adresse, etwa 'https://abcdefgh.supabase.co'
// SCHLUESSEL: nur der oeffentliche Schluessel (publishable/anon). Er darf im
// Code stehen: in der Datenbank darf er nichts ausser den beiden Funktionen
// aus server/bestenliste.sql aufrufen. Niemals den geheimen Schluessel
// (secret/service_role) hier eintragen.
export const ADRESSE = '';
export const SCHLUESSEL = '';
