-- Espace d'administration de la plateforme (/admin), réservé aux administrateurs Insidy.
-- Principe : un admin LIT tout côté serveur (après vérification de son rôle) et AGIT uniquement
-- via des fonctions qui vérifient son rôle et écrivent dans le journal des actions.
-- L'admin ne voit jamais les mots de passe et ne peut pas se connecter à la place d'un commerçant.

-- ============================================================
-- Administrateurs
-- ============================================================

create table platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table platform_admins enable row level security;
-- Aucune policy : la liste n'est lisible qu'à travers is_platform_admin().

create function is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where user_id = auth.uid());
$$;
grant execute on function is_platform_admin() to authenticated;

-- ============================================================
-- Journal des actions admin (qui a fait quoi, quand)
-- ============================================================

create table admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid not null references auth.users(id),
  action text not null,
  target text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table admin_audit_log enable row level security;
create policy "admins read audit log" on admin_audit_log for select using (is_platform_admin());
-- Aucune policy d'écriture : seules les fonctions admin ci-dessous écrivent dans le journal.

create function log_admin_action(p_action text, p_target text, p_details jsonb)
returns void
language sql security definer set search_path = public as $$
  insert into admin_audit_log (admin_id, action, target, details) values (auth.uid(), p_action, p_target, coalesce(p_details, '{}'));
$$;
revoke all on function log_admin_action(text, text, jsonb) from public, anon, authenticated;

-- ============================================================
-- Lecture de toute la plateforme : PAS de policy RLS admin.
-- Sinon un admin qui est aussi commerçant verrait les données de toutes les entreprises dans
-- son espace commerçant. Les pages /admin lisent côté serveur avec la clé secrète, APRÈS avoir
-- vérifié is_platform_admin() avec la session de l'utilisateur (lib/admin.ts).
-- ============================================================

-- Statistiques globales pour l'admin (lecture avec la clé secrète).
grant execute on function scan_stats(timestamptz) to service_role;

-- ============================================================
-- Lots de cartes
-- ============================================================

alter table cards add column batch_label text check (length(batch_label) between 1 and 60);
create index cards_batch_idx on cards (batch_label);

-- Crée des cartes vierges. Les codes sont générés côté serveur (crypto Node) et vérifiés ici.
create function admin_create_cards(p_codes text[], p_batch_label text)
returns setof cards
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if coalesce(array_length(p_codes, 1), 0) not between 1 and 500 then raise exception 'invalid count'; end if;

  perform log_admin_action('create_cards', p_batch_label, jsonb_build_object('count', array_length(p_codes, 1)));

  return query
    insert into cards (code, batch_label)
    select unnest(p_codes), nullif(trim(p_batch_label), '')
    returning *;
end;
$$;
revoke all on function admin_create_cards(text[], text) from public, anon;
grant execute on function admin_create_cards(text[], text) to authenticated;

-- Désactive / réactive n'importe quelle carte activée (ex. : carte signalée).
create function admin_set_card_status(p_card_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('active', 'disabled') then raise exception 'invalid status'; end if;

  update cards set status = p_status where id = p_card_id and organization_id is not null;
  if not found then raise exception 'card not found'; end if;
  perform log_admin_action('set_card_status', p_card_id::text, jsonb_build_object('status', p_status));
end;
$$;
revoke all on function admin_set_card_status(uuid, text) from public, anon;
grant execute on function admin_set_card_status(uuid, text) to authenticated;

-- Retire une carte de son entreprise (retour « pending »).
create function admin_detach_card(p_card_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;

  update cards set status = 'pending', organization_id = null, store_id = null, name = null, activated_at = null
   where id = p_card_id and organization_id is not null;
  if not found then raise exception 'card not found'; end if;
  perform log_admin_action('detach_card', p_card_id::text, '{}');
end;
$$;
revoke all on function admin_detach_card(uuid) from public, anon;
grant execute on function admin_detach_card(uuid) to authenticated;

-- ============================================================
-- Paramètres du site (modifiables sans toucher au code)
-- ============================================================

create table site_settings (
  key text primary key check (key ~ '^[a-z_]{1,40}$'),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table site_settings enable row level security;
-- Lisibles par tous : ce sont des réglages affichés sur le site public (email de contact…).
create policy "anyone reads site settings" on site_settings for select using (true);

create function admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;

  insert into site_settings (key, value, updated_at, updated_by) values (p_key, p_value, now(), auth.uid())
  on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
  perform log_admin_action('set_setting', p_key, jsonb_build_object('value', p_value));
end;
$$;
revoke all on function admin_set_setting(text, jsonb) from public, anon;
grant execute on function admin_set_setting(text, jsonb) to authenticated;

-- ============================================================
-- Ajouter un administrateur (à exécuter À LA MAIN dans le SQL Editor, jamais depuis le site) :
--   insert into platform_admins (user_id) select id from auth.users where email = '<email>';
-- ============================================================
