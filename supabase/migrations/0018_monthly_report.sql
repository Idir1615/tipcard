-- Rapport mensuel par email (scans du mois écoulé), envoyé le 1er de chaque mois.
-- Destinataires : admins d'organisation (toute l'entreprise) et responsables (leur boutique). Pas les collaborateurs.
-- Chacun peut le désactiver dans Paramètres. L'envoi est fait côté serveur (clé secrète), jamais par le navigateur.

alter table organization_members add column monthly_report boolean not null default true;

-- Activer / désactiver SON rapport (uniquement sa propre ligne).
create function set_monthly_report(p_enabled boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update organization_members set monthly_report = p_enabled where user_id = auth.uid();
  if not found then raise exception 'not member'; end if;
end;
$$;
revoke all on function set_monthly_report(boolean) from public, anon;
grant execute on function set_monthly_report(boolean) to authenticated;
