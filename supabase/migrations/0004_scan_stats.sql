-- Statistiques des scans, regroupées par la base (rapide, même avec beaucoup de scans).
-- security invoker : la RLS s'applique, chaque commerçant ne compte que SES scans.
-- Les jours sont calculés à l'heure de Paris.

create function scan_stats(p_since timestamptz)
returns table (day date, card_id uuid, store_id uuid, source text, device_type text, redirected boolean, scans bigint)
language sql stable security invoker set search_path = public as $$
  select (created_at at time zone 'Europe/Paris')::date as day,
         card_id, store_id, source, device_type, redirected,
         count(*) as scans
  from scan_events
  where created_at >= p_since
  group by 1, 2, 3, 4, 5, 6;
$$;

revoke all on function scan_stats(timestamptz) from public, anon;
grant execute on function scan_stats(timestamptz) to authenticated;
