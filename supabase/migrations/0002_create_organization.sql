-- Création de l'entreprise au premier passage dans le tableau de bord.
-- La table organizations n'a pas de policy d'insertion : on passe par cette fonction,
-- qui crée l'entreprise ET rattache l'utilisateur comme propriétaire, en une fois.
-- MVP : une seule entreprise par utilisateur.

create function create_organization(p_name text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from organization_members where user_id = auth.uid()) then
    raise exception 'already member of an organization';
  end if;

  insert into organizations (name) values (trim(p_name)) returning id into v_org;
  insert into organization_members (organization_id, user_id, role) values (v_org, auth.uid(), 'owner');
  return v_org;
end;
$$;

revoke all on function create_organization(text) from public, anon;
grant execute on function create_organization(text) to authenticated;
