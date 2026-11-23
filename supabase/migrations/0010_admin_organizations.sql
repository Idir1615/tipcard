-- Espace admin (étape 2) : gestion des entreprises et de leurs membres.
-- Même principe que 0008 : rôle vérifié dans chaque fonction + écriture dans le journal.

-- Renommer une entreprise.
create function admin_rename_organization(p_org uuid, p_name text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if length(trim(p_name)) not between 1 and 120 then raise exception 'invalid name'; end if;

  update organizations set name = trim(p_name) where id = p_org;
  if not found then raise exception 'organization not found'; end if;
  perform log_admin_action('rename_organization', p_org::text, jsonb_build_object('name', trim(p_name)));
end;
$$;
revoke all on function admin_rename_organization(uuid, text) from public, anon;
grant execute on function admin_rename_organization(uuid, text) to authenticated;

-- Rattacher un utilisateur inscrit à une entreprise (ex. : donner à Thibault l'accès à une entreprise de démo).
-- MVP : un utilisateur appartient à une seule entreprise.
create function admin_add_member(p_org uuid, p_user uuid, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_role not in ('owner', 'manager') then raise exception 'invalid role'; end if;
  if not exists (select 1 from organizations where id = p_org) then raise exception 'organization not found'; end if;
  if exists (select 1 from organization_members where user_id = p_user) then raise exception 'already member'; end if;

  insert into organization_members (organization_id, user_id, role) values (p_org, p_user, p_role);
  perform log_admin_action('add_member', p_org::text, jsonb_build_object('user_id', p_user, 'role', p_role));
end;
$$;
revoke all on function admin_add_member(uuid, uuid, text) from public, anon;
grant execute on function admin_add_member(uuid, uuid, text) to authenticated;

-- Changer le rôle d'un membre.
create function admin_set_member_role(p_org uuid, p_user uuid, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_role not in ('owner', 'manager') then raise exception 'invalid role'; end if;
  -- Une entreprise garde toujours au moins un propriétaire.
  if p_role = 'manager' and not exists (
    select 1 from organization_members where organization_id = p_org and role = 'owner' and user_id <> p_user
  ) then raise exception 'last owner'; end if;

  update organization_members set role = p_role where organization_id = p_org and user_id = p_user;
  if not found then raise exception 'member not found'; end if;
  perform log_admin_action('set_member_role', p_org::text, jsonb_build_object('user_id', p_user, 'role', p_role));
end;
$$;
revoke all on function admin_set_member_role(uuid, uuid, text) from public, anon;
grant execute on function admin_set_member_role(uuid, uuid, text) to authenticated;

-- Retirer un membre d'une entreprise (son compte reste, il pourra créer ou rejoindre une entreprise).
create function admin_remove_member(p_org uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if not exists (
    select 1 from organization_members where organization_id = p_org and role = 'owner' and user_id <> p_user
  ) and exists (select 1 from organization_members where organization_id = p_org and user_id <> p_user) then
    raise exception 'last owner';
  end if;

  delete from organization_members where organization_id = p_org and user_id = p_user;
  if not found then raise exception 'member not found'; end if;
  perform log_admin_action('remove_member', p_org::text, jsonb_build_object('user_id', p_user));
end;
$$;
revoke all on function admin_remove_member(uuid, uuid) from public, anon;
grant execute on function admin_remove_member(uuid, uuid) to authenticated;
