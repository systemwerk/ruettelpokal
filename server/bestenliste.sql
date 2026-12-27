-- RÜTTELPOKAL: Bestenliste. Fuer ein eigenes, leeres Supabase-Projekt gedacht
-- (nicht in eine Datenbank mit anderen Daten einspielen).
-- Einspielen: Supabase-Dashboard -> SQL Editor -> alles einfuegen -> Run.
-- Gefahrlos wiederholbar: vorhandene Eintraege bleiben erhalten.
-- Danach Projekt-Adresse und den oeffentlichen Schluessel (publishable/anon)
-- in js/bestenliste-zugang.js eintragen.
--
-- Was hier gilt:
--  * Gespeichert wird nur: Disziplin, Name, Wert, Zeitpunkt. Je Disziplin und
--    Name genau eine Zeile, naemlich das beste Ergebnis.
--  * Von aussen (oeffentlicher Schluessel) geht kein Lesen, Schreiben, Aendern
--    oder Loeschen an der Tabelle. Erlaubt sind nur rp_liste und rp_melden.
--  * rp_melden prueft: bekannte Disziplin, Wert im moeglichen Bereich, Name
--    1 bis 10 Zeichen aus dem Zeichensatz des Spiels.
--  * Bremse gegen Massen-Eintraege, fuer alle Handys zusammen: hoechstens 20
--    neue oder verbesserte Zeilen je Minute und 400 je Tag, hoechstens 200
--    Namen je Disziplin (ist die Liste voll, weicht der schlechteste).
--    Gezaehlt wird an der Spalte zeit, es wird dafuer nichts Zusaetzliches
--    gespeichert, auch keine Netzadresse.
--  * Aufraeumen kann nur der Besitzer im Dashboard, z. B.:
--      delete from public.rp_bestenliste where name = 'XYZ';
--      truncate public.rp_bestenliste;

create table if not exists public.rp_bestenliste (
  spiel text not null,
  name  text not null,
  wert  numeric(8,2) not null,
  zeit  timestamptz not null default now(),
  primary key (spiel, name)
);
create index if not exists rp_bestenliste_zeit on public.rp_bestenliste (zeit);
alter table public.rp_bestenliste enable row level security;
-- Bewusst keine Policy: mit eingeschaltetem RLS ist die Tabelle fuer anon zu.
revoke all on table public.rp_bestenliste from public, anon, authenticated;

drop function if exists public.rp_melden(text, text, numeric);
drop function if exists public.rp_liste(text, integer);
drop function if exists public.rp_regeln();

-- besser: 1 = hoeher gewinnt, -1 = niedriger gewinnt. Bereich wie GRENZEN in js/bestenliste.js.
create function public.rp_regeln()
returns table (spiel text, besser integer, von numeric, bis numeric)
language sql immutable
set search_path = ''
as $$
  values
    ('skisprung',   1,  0,   250),
    ('biathlon',   -1,  40,  600),
    ('bob',        -1,  45,  600),
    ('sprint',     -1,  8.5, 60),
    ('turmsprung',  1,  0,   600),
    ('kajak',      -1,  40,  600),
    ('schwimmen',  -1,  42,  600),
    ('kueste',     -1,  45,  600),
    ('pass',       -1,  48,  600),
    ('nacht',      -1,  45,  600)
$$;

create function public.rp_liste(p_spiel text, p_n integer default 10)
returns table (n text, w numeric)
language sql stable security definer
set search_path = ''
as $$
  select b.name, b.wert
  from public.rp_bestenliste b
  join public.rp_regeln() g on g.spiel = b.spiel
  where b.spiel = p_spiel
  order by b.wert * g.besser desc, b.zeit asc, b.name asc
  limit least(greatest(coalesce(p_n, 10), 1), 50)
$$;

create function public.rp_melden(p_spiel text, p_name text, p_wert numeric)
returns json
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  r record;
  v_wert numeric(8,2);
  v_alt public.rp_bestenliste%rowtype;
  v_schlecht public.rp_bestenliste%rowtype;
  v_platz integer;
begin
  select * into r from public.rp_regeln() g where g.spiel = p_spiel;
  if not found then
    raise exception 'unbekannte disziplin' using errcode = '22023';
  end if;
  if p_name is null or p_name !~ '^[A-Z0-9ÄÖÜß][A-Z0-9ÄÖÜß .-]{0,9}$' or p_name <> pg_catalog.btrim(p_name) then
    raise exception 'name ungueltig' using errcode = '22023';
  end if;
  if p_wert is null or not (p_wert >= r.von and p_wert <= r.bis) then
    raise exception 'wert ausserhalb des bereichs' using errcode = '22023';
  end if;
  v_wert := pg_catalog.round(p_wert, 2);

  -- Ein Eintrag nach dem anderen, damit Bremse und Obergrenze stimmen.
  perform pg_catalog.pg_advisory_xact_lock(7411, 1);
  select * into v_alt from public.rp_bestenliste b where b.spiel = p_spiel and b.name = p_name;

  if v_alt.name is null or (v_wert - v_alt.wert) * r.besser > 0 then
    if (select count(*) from public.rp_bestenliste b where b.zeit > now() - interval '1 minute') >= 20
       or (select count(*) from public.rp_bestenliste b where b.zeit > now() - interval '1 day') >= 400 then
      raise exception 'zu viele eintraege, spaeter noch einmal' using errcode = '53400';
    end if;
    if v_alt.name is null and (select count(*) from public.rp_bestenliste b where b.spiel = p_spiel) >= 200 then
      select * into v_schlecht from public.rp_bestenliste b where b.spiel = p_spiel
        order by b.wert * r.besser asc, b.zeit desc limit 1;
      if (v_wert - v_schlecht.wert) * r.besser <= 0 then
        return pg_catalog.json_build_object('platz', null, 'wert', v_wert);
      end if;
      delete from public.rp_bestenliste b where b.spiel = p_spiel and b.name = v_schlecht.name;
    end if;
    insert into public.rp_bestenliste as b (spiel, name, wert, zeit) values (p_spiel, p_name, v_wert, now())
      on conflict (spiel, name) do update set wert = excluded.wert, zeit = excluded.zeit;
  end if;

  select * into v_alt from public.rp_bestenliste b where b.spiel = p_spiel and b.name = p_name;
  select count(*) + 1 into v_platz from public.rp_bestenliste b
    where b.spiel = p_spiel and b.name <> p_name
      and (b.wert * r.besser > v_alt.wert * r.besser
           or (b.wert = v_alt.wert and (b.zeit < v_alt.zeit or (b.zeit = v_alt.zeit and b.name < p_name))));
  return pg_catalog.json_build_object('platz', v_platz, 'wert', v_alt.wert);
end
$$;

revoke all on function public.rp_regeln() from public, anon, authenticated;
revoke all on function public.rp_liste(text, integer) from public;
revoke all on function public.rp_melden(text, text, numeric) from public;
grant execute on function public.rp_liste(text, integer) to anon, authenticated;
grant execute on function public.rp_melden(text, text, numeric) to anon, authenticated;
