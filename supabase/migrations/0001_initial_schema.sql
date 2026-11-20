-- Schéma initial du MVP : organisations, membres, boutiques, cartes, scans.
-- Validé par Idir et exécuté dans Supabase (projet insidy-nfc) le 20/11/2026.

-- ============================================================
-- Tables
-- ============================================================

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  created_at timestamptz not null default now()
);

-- Lien utilisateur (Supabase Auth) ↔ organisation. Rôles étendus plus tard (multi-boutique).
create table organization_members (
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table stores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  -- Page « Donner un avis » de Google. Uniquement https://, vers un domaine Google.
  google_review_url text check (google_review_url ~ '^https://(search\.google\.com|g\.page|www\.google\.[a-z.]+|maps\.app\.goo\.gl)/'),
  created_at timestamptz not null default now()
);

-- Une carte est préparée d'avance (pending, sans organisation), puis activée par un commerçant.
create table cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-zA-Z0-9]{10}$'), -- code public aléatoire, imprévisible
  organization_id uuid references organizations(id) on delete set null,
  store_id uuid references stores(id) on delete set null,
  name text check (length(name) between 1 and 60),          -- « Comptoir », « Terrasse »…
  status text not null default 'pending' check (status in ('pending', 'active', 'disabled')),
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  -- Une carte active appartient forcément à une organisation et une boutique.
  check (status = 'pending' or (organization_id is not null and store_id is not null))
);

-- Un scan = une ouverture du lien. JAMAIS un avis.
create table scan_events (
  id bigint generated always as identity primary key,
  card_id uuid not null references cards(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade, -- dénormalisé : RLS et stats rapides
  store_id uuid references stores(id) on delete set null,
  source text not null check (source in ('nfc', 'qr')),
  device_type text check (device_type in ('ios', 'android', 'desktop', 'other')),
  redirected boolean not null,  -- false si la carte était désactivée ou sans adresse Google
  created_at timestamptz not null default now()
);
-- Pas d'adresse IP ni d'identifiant de personne (RGPD). Conservation prévue : 13 mois (purge à ajouter).

create index scan_events_org_date_idx on scan_events (organization_id, created_at);
create index scan_events_card_date_idx on scan_events (card_id, created_at);
create index cards_store_idx on cards (store_id);

-- ============================================================
-- Isolation entre organisations (RLS)
-- ============================================================

-- Vrai si l'utilisateur connecté est membre de l'organisation.
create function is_org_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from organization_members
    where organization_id = org and user_id = auth.uid()
  );
$$;

alter table organizations        enable row level security;
alter table organization_members enable row level security;
alter table stores               enable row level security;
alter table cards                enable row level security;
alter table scan_events          enable row level security;

create policy "members read their organization" on organizations
  for select using (is_org_member(id));
create policy "members update their organization" on organizations
  for update using (is_org_member(id));

create policy "members read memberships" on organization_members
  for select using (is_org_member(organization_id));

create policy "members manage stores" on stores
  for all using (is_org_member(organization_id)) with check (is_org_member(organization_id));

-- Les cartes en attente (sans organisation) ne sont visibles par personne : activation via activate_card.
create policy "members read cards" on cards
  for select using (is_org_member(organization_id));
create policy "members update cards" on cards
  for update using (is_org_member(organization_id)) with check (is_org_member(organization_id));

create policy "members read scans" on scan_events
  for select using (is_org_member(organization_id));
-- Aucune policy d'insertion : les scans passent uniquement par record_scan.

-- ============================================================
-- Fonctions appelées par l'application
-- ============================================================

-- Redirection : UN seul appel à la base (rapide). Appelable sans connexion (rôle anon).
-- Enregistre le scan si la carte existe et renvoie l'adresse Google, ou null.
create function record_scan(p_code text, p_source text, p_device_type text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_card cards%rowtype;
  v_url text;
begin
  if p_source not in ('nfc', 'qr') then return null; end if;
  if p_device_type not in ('ios', 'android', 'desktop', 'other') then p_device_type := 'other'; end if;

  select * into v_card from cards where code = p_code;
  if not found or v_card.organization_id is null then return null; end if; -- inconnue ou en attente

  if v_card.status = 'active' then
    select google_review_url into v_url from stores where id = v_card.store_id;
  end if;

  insert into scan_events (card_id, organization_id, store_id, source, device_type, redirected)
  values (v_card.id, v_card.organization_id, v_card.store_id, p_source, p_device_type, v_url is not null);

  return v_url;
end;
$$;

revoke all on function record_scan(text, text, text) from public;
grant execute on function record_scan(text, text, text) to anon, authenticated;

-- Activation : le commerçant saisit le code de la carte et choisit une de ses boutiques.
create function activate_card(p_code text, p_store_id uuid, p_name text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_card_id uuid;
begin
  select organization_id into v_org from stores where id = p_store_id;
  if v_org is null or not is_org_member(v_org) then
    raise exception 'store not found';
  end if;

  update cards
     set organization_id = v_org, store_id = p_store_id, name = p_name,
         status = 'active', activated_at = now()
   where code = p_code and status = 'pending'
  returning id into v_card_id;

  if v_card_id is null then raise exception 'card not available'; end if;
  return v_card_id;
end;
$$;

revoke all on function activate_card(text, uuid, text) from public;
grant execute on function activate_card(text, uuid, text) to authenticated;
