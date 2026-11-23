-- RGPD : les scans sont conservés 13 mois, puis supprimés automatiquement.
-- 13 mois = une année complète de comparaison (même mois l'an dernier) + 1 mois de marge.
-- Planification quotidienne avec pg_cron (extension fournie par Supabase).

create function purge_old_scans()
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_deleted bigint;
begin
  delete from scan_events where created_at < now() - interval '13 months';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Personne ne peut l'appeler depuis le site : seule la tâche planifiée l'exécute.
revoke all on function purge_old_scans() from public, anon, authenticated;

create extension if not exists pg_cron;

-- Tous les jours à 3 h (heure UTC).
select cron.schedule('purge-old-scans', '0 3 * * *', 'select public.purge_old_scans()');
