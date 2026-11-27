-- Rôles par magasin (décidés avec Idir le 27/11/2026) :
--   - Super admin (platform_admins) : toute la plateforme, via /admin — inchangé.
--   - owner       = « Admin de l'organisation » : toutes les boutiques, toute l'équipe.
--   - manager     = « Responsable de magasin » : UNE boutique (store_id) ; gère ses cartes et ses collaborateurs,
--                   voit les stats de sa boutique et de chaque collaborateur.
--   - collaborator = « Collaborateur » : rattaché à UNE boutique ; voit seulement SA (ses) carte(s) et leurs stats,
--                   sans rien modifier.
-- Les restrictions sont appliquées PAR LA BASE (RLS), pas seulement par l'affichage.
-- Les gestionnaires existants deviennent responsables SANS boutique : ils ne voient plus rien tant que l'admin
-- ne leur a pas attribué leur boutique (Paramètres → Équipe).

-- ============================================================
-- Données
-- ============================================================

alter table organization_members drop constraint organization_members_role_check;
alter table organization_members add constraint organization_members_role_check check (role in ('owner', 'manager', 'collaborator'));
alter table organization_members add column store_id uuid references stores(id) on delete set null;
alter table organization_members add constraint organization_members_owner_no_store check (role <> 'owner' or store_id is null);

-- Carte attribuée à un collaborateur (ex. : la carte d'un serveur).
alter table cards add column assigned_user_id uuid references auth.users(id) on delete set null;
create index cards_assigned_idx on cards (assigned_user_id);

alter table invitations drop constraint invitations_role_check;
alter table invitations add constraint invitations_role_check check (role in ('owner', 'manager', 'collaborator'));
alter table invitations add column store_id uuid references stores(id) on delete cascade;
-- Anciennes invitations « gestionnaire » sans boutique : supprimées (à recréer avec une boutique), sinon la règle ci-dessous échoue.
delete from invitations where role <> 'owner' and store_id is null;
alter table invitations add constraint invitations_store_check check ((role = 'owner') = (store_id is null));

-- ============================================================
-- Fonctions d'accès (utilisées par les policies)
-- ============================================================

-- Responsable de CETTE boutique ?
create function is_store_manager(p_store uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_store is not null and exists (
    select 1 from organization_members where user_id = auth.uid() and role = 'manager' and store_id = p_store
  );
$$;
grant execute on function is_store_manager(uuid) to authenticated;

-- Peut voir cette boutique : admin de l'organisation, ou membre (responsable / collaborateur) de cette boutique.
create function can_read_store(p_store uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from stores s join organization_members m on m.organization_id = s.organization_id and m.user_id = auth.uid()
     where s.id = p_store and (m.role = 'owner' or m.store_id = p_store)
  );
$$;
grant execute on function can_read_store(uuid) to authenticated;

-- La carte est attribuée à l'utilisateur connecté ?
create function is_card_assignee(p_card uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cards where id = p_card and assigned_user_id = auth.uid());
$$;
grant execute on function is_card_assignee(uuid) to authenticated;

-- ============================================================
-- Règles de lecture et d'écriture (RLS)
-- ============================================================

-- Entreprise : seul l'admin de l'organisation peut la renommer (avant : tout membre).
drop policy "members update their organization" on organizations;
create policy "owners update their organization" on organizations for update using (is_org_owner(id)) with check (is_org_owner(id));

-- Boutiques : lecture selon le rôle ; création / suppression par l'admin ; modification par l'admin ou le responsable.
drop policy "members manage stores" on stores;
create policy "read stores by role" on stores for select using (can_read_store(id));
create policy "owners create stores" on stores for insert with check (is_org_owner(organization_id));
create policy "owners or manager update store" on stores for update
  using (is_org_owner(organization_id) or is_store_manager(id))
  with check (is_org_owner(organization_id) or is_store_manager(id));
create policy "owners delete stores" on stores for delete using (is_org_owner(organization_id));

-- Cartes : admin = toutes ; responsable = celles de sa boutique ; collaborateur = les siennes (lecture seule).
drop policy "members read cards" on cards;
create policy "read cards by role" on cards for select
  using (is_org_owner(organization_id) or is_store_manager(store_id) or assigned_user_id = auth.uid());
drop policy "members update cards" on cards;
create policy "owners or manager update cards" on cards for update
  using (is_org_owner(organization_id) or is_store_manager(store_id))
  with check ((is_org_owner(organization_id) or is_store_manager(store_id)) and status in ('active', 'disabled'));

-- Scans : mêmes règles que les cartes.
drop policy "members read scans" on scan_events;
create policy "read scans by role" on scan_events for select
  using (is_org_owner(organization_id) or is_store_manager(store_id) or is_card_assignee(card_id));

-- Sites de l'entreprise : admin uniquement (lecture) ; la déclaration reste réservée à l'admin (request_domain).
drop policy "members read their domains" on organization_domains;
create policy "owners read domains" on organization_domains for select using (is_org_owner(organization_id));

-- Invitations : l'admin voit tout ; le responsable voit celles de sa boutique.
drop policy "members read invitations" on invitations;
create policy "read invitations by role" on invitations for select
  using (is_org_owner(organization_id) or is_store_manager(store_id));

-- ============================================================
-- Fonctions métier mises à jour
-- ============================================================

-- Activer une carte : admin (toute boutique) ou responsable (sa boutique).
create or replace function activate_card(p_code text, p_store_id uuid, p_name text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_card_id uuid;
begin
  select organization_id into v_org from stores where id = p_store_id;
  if v_org is null or not (is_org_owner(v_org) or is_store_manager(p_store_id)) then
    raise exception 'store not found';
  end if;

  update cards
     set organization_id = v_org, store_id = p_store_id, name = p_name, status = 'active', activated_at = now()
   where code = p_code and status = 'pending'
  returning id into v_card_id;

  if v_card_id is null then raise exception 'card not available'; end if;
  return v_card_id;
end;
$$;

-- Retirer une carte : admin ou responsable de sa boutique.
create or replace function detach_card(p_card_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_store uuid;
begin
  select organization_id, store_id into v_org, v_store from cards where id = p_card_id;
  if v_org is null or not (is_org_owner(v_org) or is_store_manager(v_store)) then raise exception 'card not found'; end if;

  update cards
     set status = 'pending', organization_id = null, store_id = null, name = null, activated_at = null, assigned_user_id = null
   where id = p_card_id;
end;
$$;

-- Destination d'une carte : admin ou responsable de sa boutique.
create or replace function set_card_destination(p_card_id uuid, p_type text, p_url text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_store uuid;
begin
  select organization_id, store_id into v_org, v_store from cards where id = p_card_id;
  if v_org is null or not (is_org_owner(v_org) or is_store_manager(v_store)) then raise exception 'card not found'; end if;

  if p_type = 'google_review' then
    update cards set destination_type = 'google_review', destination_url = null where id = p_card_id;
  elsif p_type = 'website' then
    if not is_approved_destination(v_org, p_url) then raise exception 'domain not approved'; end if;
    update cards set destination_type = 'website', destination_url = p_url where id = p_card_id;
  else
    raise exception 'invalid type';
  end if;
end;
$$;

-- Déclarer un site : admin de l'organisation uniquement.
create or replace function request_domain(p_domain text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_domain text := lower(trim(p_domain));
begin
  select organization_id into v_org from organization_members where user_id = auth.uid() and role = 'owner';
  if v_org is null then raise exception 'not owner'; end if;
  if is_blocked_domain(v_domain) then raise exception 'blocked domain'; end if;
  if (select count(*) from organization_domains where organization_id = v_org) >= 10 then raise exception 'too many domains'; end if;

  insert into organization_domains (organization_id, domain) values (v_org, v_domain)
  on conflict (organization_id, domain) do nothing;
end;
$$;

-- Attribuer une carte à un collaborateur (ou la libérer : p_user_id null). Admin ou responsable de la boutique.
-- Le collaborateur doit appartenir à la boutique de la carte.
create function assign_card(p_card_id uuid, p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_store uuid;
begin
  select organization_id, store_id into v_org, v_store from cards where id = p_card_id;
  if v_org is null or not (is_org_owner(v_org) or is_store_manager(v_store)) then raise exception 'card not found'; end if;
  if p_user_id is not null and not exists (
    select 1 from organization_members where organization_id = v_org and user_id = p_user_id and store_id = v_store
  ) then raise exception 'not in store'; end if;

  update cards set assigned_user_id = p_user_id where id = p_card_id;
end;
$$;
revoke all on function assign_card(uuid, uuid) from public, anon;
grant execute on function assign_card(uuid, uuid) to authenticated;

-- ============================================================
-- Équipe
-- ============================================================

-- Inviter : l'admin invite tout rôle (avec une boutique pour responsable / collaborateur) ;
-- le responsable invite uniquement des collaborateurs dans SA boutique.
drop function create_invitation(text, text, text);
create function create_invitation(p_email text, p_role text, p_store_id uuid, p_token_hash text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_my_role text;
  v_my_store uuid;
  v_id uuid;
  v_email text := lower(trim(p_email));
begin
  select organization_id, role, store_id into v_org, v_my_role, v_my_store from organization_members where user_id = auth.uid();
  if v_org is null then raise exception 'not owner'; end if;
  if p_role not in ('owner', 'manager', 'collaborator') then raise exception 'invalid role'; end if;
  if (p_role = 'owner') <> (p_store_id is null) then raise exception 'invalid store'; end if;
  if p_store_id is not null and not exists (select 1 from stores where id = p_store_id and organization_id = v_org) then
    raise exception 'invalid store';
  end if;
  if v_my_role = 'manager' then
    if p_role <> 'collaborator' or p_store_id is distinct from v_my_store then raise exception 'not owner'; end if;
  elsif v_my_role <> 'owner' then
    raise exception 'not owner';
  end if;
  if (select count(*) from invitations where organization_id = v_org and accepted_at is null and expires_at > now()) >= 20 then
    raise exception 'too many invitations';
  end if;
  if exists (
    select 1 from organization_members m join auth.users u on u.id = m.user_id where m.organization_id = v_org and lower(u.email) = v_email
  ) then raise exception 'already member'; end if;

  insert into invitations (organization_id, email, role, store_id, token_hash, invited_by)
  values (v_org, v_email, p_role, p_store_id, p_token_hash, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function create_invitation(text, text, uuid, text) from public, anon;
grant execute on function create_invitation(text, text, uuid, text) to authenticated;

-- Annuler : admin (toutes) ou responsable (celles de sa boutique).
create or replace function revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from invitations
   where id = p_invitation_id and accepted_at is null and (is_org_owner(organization_id) or is_store_manager(store_id));
  if not found then raise exception 'invitation not found'; end if;
end;
$$;

-- Accepter : rattachement avec le rôle ET la boutique de l'invitation.
create or replace function accept_invitation(p_token_hash text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_inv invitations%rowtype;
  v_email text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select lower(email) into v_email from auth.users where id = auth.uid();

  select * into v_inv from invitations where token_hash = p_token_hash for update;
  if not found or v_inv.accepted_at is not null or v_inv.expires_at < now() then raise exception 'invalid invitation'; end if;
  if v_inv.email <> v_email then raise exception 'wrong email'; end if;
  if exists (select 1 from organization_members where user_id = auth.uid()) then raise exception 'already in organization'; end if;

  insert into organization_members (organization_id, user_id, role, store_id)
  values (v_inv.organization_id, auth.uid(), v_inv.role, v_inv.store_id);
  update invitations set accepted_at = now(), accepted_by = auth.uid() where id = v_inv.id;
  return v_inv.organization_id;
end;
$$;

-- Aperçu d'invitation : ajoute la boutique.
drop function get_invitation_preview(text);
create function get_invitation_preview(p_token_hash text)
returns table (organization_name text, email text, role text, store_name text, valid boolean)
language sql stable security definer set search_path = public as $$
  select o.name, i.email, i.role, s.name, (i.accepted_at is null and i.expires_at > now())
    from invitations i join organizations o on o.id = i.organization_id left join stores s on s.id = i.store_id
   where i.token_hash = p_token_hash;
$$;
revoke all on function get_invitation_preview(text) from public;
grant execute on function get_invitation_preview(text) to anon, authenticated;

-- Équipe visible : l'admin voit tout le monde ; le responsable voit sa boutique ; le collaborateur se voit lui-même.
drop function list_team_members();
create function list_team_members()
returns table (user_id uuid, email text, role text, store_id uuid, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  with me as (select organization_id, role, store_id from organization_members where user_id = auth.uid())
  select m.user_id, u.email::text, m.role, m.store_id, m.created_at
    from organization_members m join auth.users u on u.id = m.user_id, me
   where m.organization_id = me.organization_id
     and (me.role = 'owner' or (me.role = 'manager' and m.store_id = me.store_id) or m.user_id = auth.uid())
   order by m.created_at;
$$;
revoke all on function list_team_members() from public, anon;
grant execute on function list_team_members() to authenticated;

-- Retirer : l'admin retire n'importe qui (en gardant un admin) ; le responsable retire les collaborateurs de sa boutique.
create or replace function remove_team_member(p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_my_role text;
  v_my_store uuid;
begin
  select organization_id, role, store_id into v_org, v_my_role, v_my_store from organization_members where user_id = auth.uid();
  if v_my_role = 'manager' then
    delete from organization_members
     where organization_id = v_org and user_id = p_user_id and role = 'collaborator' and store_id = v_my_store;
  elsif v_my_role = 'owner' then
    if not exists (select 1 from organization_members where organization_id = v_org and role = 'owner' and user_id <> p_user_id) then
      raise exception 'last owner';
    end if;
    delete from organization_members where organization_id = v_org and user_id = p_user_id;
  else
    raise exception 'not owner';
  end if;
  if not found then raise exception 'member not found'; end if;
  -- Ses cartes attribuées redeviennent « sans collaborateur ».
  update cards set assigned_user_id = null where organization_id = v_org and assigned_user_id = p_user_id;
end;
$$;

-- Changer le rôle et la boutique d'un membre : admin uniquement.
create function set_member_role(p_user_id uuid, p_role text, p_store_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from organization_members where user_id = auth.uid() and role = 'owner';
  if v_org is null then raise exception 'not owner'; end if;
  if p_role not in ('owner', 'manager', 'collaborator') then raise exception 'invalid role'; end if;
  if (p_role = 'owner') <> (p_store_id is null) then raise exception 'invalid store'; end if;
  if p_store_id is not null and not exists (select 1 from stores where id = p_store_id and organization_id = v_org) then
    raise exception 'invalid store';
  end if;
  if p_role <> 'owner' and not exists (
    select 1 from organization_members where organization_id = v_org and role = 'owner' and user_id <> p_user_id
  ) then raise exception 'last owner'; end if;

  update organization_members set role = p_role, store_id = p_store_id where organization_id = v_org and user_id = p_user_id;
  if not found then raise exception 'member not found'; end if;
  -- Changement de boutique : ses cartes attribuées d'une autre boutique sont libérées.
  update cards set assigned_user_id = null
   where organization_id = v_org and assigned_user_id = p_user_id and store_id is distinct from p_store_id;
end;
$$;
revoke all on function set_member_role(uuid, text, uuid) from public, anon;
grant execute on function set_member_role(uuid, text, uuid) to authenticated;

-- Espace admin Insidy : les fonctions admin acceptent le rôle collaborateur.
create or replace function admin_add_member(p_org uuid, p_user uuid, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_role not in ('owner', 'manager', 'collaborator') then raise exception 'invalid role'; end if;
  if not exists (select 1 from organizations where id = p_org) then raise exception 'organization not found'; end if;
  if exists (select 1 from organization_members where user_id = p_user) then raise exception 'already member'; end if;

  insert into organization_members (organization_id, user_id, role) values (p_org, p_user, p_role);
  perform log_admin_action('add_member', p_org::text, jsonb_build_object('user_id', p_user, 'role', p_role));
end;
$$;

-- Admin Insidy : changer le rôle d'un membre. Passer « admin » retire la boutique (un admin voit tout).
create or replace function admin_set_member_role(p_org uuid, p_user uuid, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_role not in ('owner', 'manager', 'collaborator') then raise exception 'invalid role'; end if;
  if p_role <> 'owner' and not exists (
    select 1 from organization_members where organization_id = p_org and role = 'owner' and user_id <> p_user
  ) then raise exception 'last owner'; end if;

  update organization_members set role = p_role, store_id = case when p_role = 'owner' then null else store_id end
   where organization_id = p_org and user_id = p_user;
  if not found then raise exception 'member not found'; end if;
  perform log_admin_action('set_member_role', p_org::text, jsonb_build_object('user_id', p_user, 'role', p_role));
end;
$$;
