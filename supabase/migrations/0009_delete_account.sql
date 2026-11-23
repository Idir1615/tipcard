-- RGPD : un commerçant peut supprimer son compte.
-- - Seul propriétaire de son entreprise : l'entreprise est supprimée (boutiques, scans, membres),
--   et ses cartes physiques sont d'abord REMISES EN STOCK (« pending ») : elles pourront resservir.
-- - Sinon (d'autres membres restent) : seul son rattachement à l'entreprise est supprimé.
-- Le compte de connexion (auth.users) est ensuite supprimé côté serveur avec la clé secrète.

create function delete_my_account_data()
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_other_owners int;
  v_other_members int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  select organization_id into v_org from organization_members where user_id = auth.uid();
  if v_org is null then return; end if; -- inscrit sans entreprise : rien à supprimer ici

  select count(*) filter (where role = 'owner'), count(*)
    into v_other_owners, v_other_members
    from organization_members
   where organization_id = v_org and user_id <> auth.uid();

  if v_other_members = 0 then
    -- Dernier membre : cartes remises en stock, puis suppression de l'entreprise (cascade).
    update cards set status = 'pending', organization_id = null, store_id = null, name = null, activated_at = null
     where organization_id = v_org;
    delete from organizations where id = v_org;
  elsif v_other_owners = 0 then
    -- Il resterait des membres sans propriétaire : on refuse, il faut d'abord transmettre l'entreprise.
    raise exception 'last owner';
  else
    delete from organization_members where organization_id = v_org and user_id = auth.uid();
  end if;
end;
$$;

revoke all on function delete_my_account_data() from public, anon;
grant execute on function delete_my_account_data() to authenticated;
