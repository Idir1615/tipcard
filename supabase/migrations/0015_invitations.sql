-- Équipe : un propriétaire invite un collègue dans son entreprise, sans passer par Insidy.
-- Fonctionnement : le propriétaire crée une invitation (email + rôle) et reçoit un LIEN à transmettre
-- (aucun email envoyé : pas de limite d'envoi). Le collègue crée son compte avec CETTE adresse email,
-- ouvre le lien et rejoint l'entreprise.
-- Sécurité : le lien contient un jeton aléatoire ; la base n'en garde que l'empreinte (SHA-256).
-- Une invitation expire après 7 jours, ne sert qu'une fois, et seulement pour l'adresse email invitée.

create table invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  email text not null check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(email) <= 254),
  role text not null default 'manager' check (role in ('owner', 'manager')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null
);
create index invitations_org_idx on invitations (organization_id);
alter table invitations enable row level security;
-- Les membres voient les invitations de leur entreprise (jamais le jeton : seule son empreinte est stockée).
create policy "members read invitations" on invitations for select using (is_org_member(organization_id));
-- Pas d'écriture directe : fonctions ci-dessous.

-- Vrai si l'utilisateur connecté est PROPRIÉTAIRE de l'entreprise.
create function is_org_owner(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organization_members where organization_id = org and user_id = auth.uid() and role = 'owner');
$$;
grant execute on function is_org_owner(uuid) to authenticated;

-- Créer une invitation (propriétaire uniquement). Le jeton est généré côté serveur ; seule son empreinte arrive ici.
create function create_invitation(p_email text, p_role text, p_token_hash text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_id uuid;
  v_email text := lower(trim(p_email));
begin
  select organization_id into v_org from organization_members where user_id = auth.uid() and role = 'owner';
  if v_org is null then raise exception 'not owner'; end if;
  if p_role not in ('owner', 'manager') then raise exception 'invalid role'; end if;
  -- Limite anti-abus : 20 invitations en attente par entreprise.
  if (select count(*) from invitations where organization_id = v_org and accepted_at is null and expires_at > now()) >= 20 then
    raise exception 'too many invitations';
  end if;
  if exists (
    select 1 from organization_members m join auth.users u on u.id = m.user_id
     where m.organization_id = v_org and lower(u.email) = v_email
  ) then raise exception 'already member'; end if;

  insert into invitations (organization_id, email, role, token_hash, invited_by)
  values (v_org, v_email, p_role, p_token_hash, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function create_invitation(text, text, text) from public, anon;
grant execute on function create_invitation(text, text, text) to authenticated;

-- Annuler une invitation en attente (propriétaire uniquement).
create function revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from invitations
   where id = p_invitation_id and accepted_at is null and is_org_owner(organization_id);
  if not found then raise exception 'invitation not found'; end if;
end;
$$;
revoke all on function revoke_invitation(uuid) from public, anon;
grant execute on function revoke_invitation(uuid) to authenticated;

-- Accepter une invitation : bon jeton, non expirée, non utilisée, même adresse email que le compte connecté,
-- et le compte n'appartient encore à aucune entreprise (MVP : une seule entreprise par compte).
create function accept_invitation(p_token_hash text)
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

  insert into organization_members (organization_id, user_id, role) values (v_inv.organization_id, auth.uid(), v_inv.role);
  update invitations set accepted_at = now(), accepted_by = auth.uid() where id = v_inv.id;
  return v_inv.organization_id;
end;
$$;
revoke all on function accept_invitation(text) from public, anon;
grant execute on function accept_invitation(text) to authenticated;

-- Membres de MON entreprise, avec leur email (lisible seulement par les membres de cette entreprise).
create function list_team_members()
returns table (user_id uuid, email text, role text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, u.email::text, m.role, m.created_at
    from organization_members m
    join auth.users u on u.id = m.user_id
   where m.organization_id = (select organization_id from organization_members where user_id = auth.uid())
   order by m.created_at;
$$;
revoke all on function list_team_members() from public, anon;
grant execute on function list_team_members() to authenticated;

-- Retirer un membre de l'équipe (propriétaire uniquement ; l'entreprise garde au moins un propriétaire).
create function remove_team_member(p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from organization_members where user_id = auth.uid() and role = 'owner';
  if v_org is null then raise exception 'not owner'; end if;
  if not exists (
    select 1 from organization_members where organization_id = v_org and role = 'owner' and user_id <> p_user_id
  ) then raise exception 'last owner'; end if;

  delete from organization_members where organization_id = v_org and user_id = p_user_id;
  if not found then raise exception 'member not found'; end if;
end;
$$;
revoke all on function remove_team_member(uuid) from public, anon;
grant execute on function remove_team_member(uuid) to authenticated;

-- Aperçu d'une invitation à partir de son jeton (empreinte) : nom de l'entreprise, email invité, validité.
-- Accessible sans connexion : seul le détenteur du lien (secret) connaît le jeton.
create function get_invitation_preview(p_token_hash text)
returns table (organization_name text, email text, role text, valid boolean)
language sql stable security definer set search_path = public as $$
  select o.name, i.email, i.role, (i.accepted_at is null and i.expires_at > now())
    from invitations i join organizations o on o.id = i.organization_id
   where i.token_hash = p_token_hash;
$$;
revoke all on function get_invitation_preview(text) from public;
grant execute on function get_invitation_preview(text) to anon, authenticated;
