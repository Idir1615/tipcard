-- Destinations « site de l'entreprise » : une carte peut envoyer vers l'avis Google de sa boutique
-- (par défaut) OU vers une page du site de l'entreprise.
-- Sécurité (voir docs/decisions/destinations-sites-entreprise.md) :
--   - un domaine doit être VALIDÉ PAR UN ADMIN Insidy avant qu'une carte puisse y rediriger ;
--   - la validation est revérifiée à CHAQUE scan : un domaine révoqué coupe immédiatement les cartes concernées ;
--   - https uniquement, pas d'identifiants ni de port dans l'adresse, raccourcisseurs et redirecteurs interdits.

-- ============================================================
-- Domaines déclarés par les entreprises
-- ============================================================

create table organization_domains (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  -- Domaine en minuscules, sans « https:// » ni « www. » : ex. mbdesign.fr
  domain text not null check (domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$' and length(domain) <= 253),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  unique (organization_id, domain)
);
alter table organization_domains enable row level security;
create policy "members read their domains" on organization_domains for select using (is_org_member(organization_id));
-- Pas d'écriture directe : demande via request_domain, validation via admin_review_domain.

-- Domaines jamais acceptés : raccourcisseurs et redirecteurs (ils peuvent renvoyer n'importe où),
-- hébergements de pages libres, et nos propres domaines.
create function is_blocked_domain(p_domain text) returns boolean
language sql immutable as $$
  select p_domain ~ '(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|cutt\.ly|rebrand\.ly|shorturl\.at|linktr\.ee|lnk\.bio|google\.[a-z.]+|g\.page|vercel\.app|netlify\.app|github\.io|pages\.dev|web\.app|firebaseapp\.com|supabase\.co|ngrok\.io|ngrok-free\.app)$';
$$;

-- Le commerçant déclare un domaine (statut « en attente » jusqu'à la validation par un admin).
create function request_domain(p_domain text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_domain text := lower(trim(p_domain));
begin
  select organization_id into v_org from organization_members where user_id = auth.uid();
  if v_org is null then raise exception 'no organization'; end if;
  if is_blocked_domain(v_domain) then raise exception 'blocked domain'; end if;
  if (select count(*) from organization_domains where organization_id = v_org) >= 10 then raise exception 'too many domains'; end if;

  insert into organization_domains (organization_id, domain) values (v_org, v_domain)
  on conflict (organization_id, domain) do nothing;
end;
$$;
revoke all on function request_domain(text) from public, anon;
grant execute on function request_domain(text) to authenticated;

-- L'admin valide ou refuse un domaine (journalisé).
create function admin_review_domain(p_domain_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_domain text;
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('approved', 'rejected') then raise exception 'invalid status'; end if;

  update organization_domains set status = p_status, reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_domain_id returning domain into v_domain;
  if v_domain is null then raise exception 'domain not found'; end if;
  perform log_admin_action('review_domain', v_domain, jsonb_build_object('status', p_status));
end;
$$;
revoke all on function admin_review_domain(uuid, text) from public, anon;
grant execute on function admin_review_domain(uuid, text) to authenticated;

-- ============================================================
-- Destination de chaque carte
-- ============================================================

alter table cards add column destination_type text not null default 'google_review'
  check (destination_type in ('google_review', 'website'));
alter table cards add column destination_url text
  check (length(destination_url) <= 500 and destination_url ~ '^https://([a-z0-9-]+\.)+[a-z]{2,24}(/[^\s]*)?$');
alter table cards add constraint cards_website_destination_check
  check (destination_type = 'google_review' or destination_url is not null);

-- Hôte d'une adresse https (déjà validée par la contrainte ci-dessus), sans « www. ».
create function url_host(p_url text) returns text
language sql immutable as $$
  select regexp_replace(lower(substring(p_url from '^https://([^/?#]+)')), '^www\.', '');
$$;

-- Vrai si l'adresse appartient à un domaine VALIDÉ de l'entreprise (domaine exact ou sous-domaine).
create function is_approved_destination(p_org uuid, p_url text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from organization_domains d
     where d.organization_id = p_org and d.status = 'approved'
       and (url_host(p_url) = d.domain or url_host(p_url) like '%.' || d.domain)
  );
$$;
revoke all on function is_approved_destination(uuid, text) from public, anon, authenticated;

-- Le commerçant choisit la destination d'une de ses cartes.
create function set_card_destination(p_card_id uuid, p_type text, p_url text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from cards where id = p_card_id;
  if v_org is null or not is_org_member(v_org) then raise exception 'card not found'; end if;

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
revoke all on function set_card_destination(uuid, text, text) from public, anon;
grant execute on function set_card_destination(uuid, text, text) to authenticated;

-- ============================================================
-- Scans : on enregistre aussi le type de destination
-- ============================================================

alter table scan_events add column destination_type text check (destination_type in ('google_review', 'website'));

create or replace function record_scan(p_code text, p_source text, p_device_type text)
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
    if v_card.destination_type = 'website' then
      -- Domaine revérifié à chaque scan : un domaine révoqué coupe la redirection immédiatement.
      if is_approved_destination(v_card.organization_id, v_card.destination_url) then
        v_url := v_card.destination_url;
      end if;
    else
      select google_review_url into v_url from stores where id = v_card.store_id;
    end if;
  end if;

  insert into scan_events (card_id, organization_id, store_id, source, device_type, redirected, destination_type)
  values (v_card.id, v_card.organization_id, v_card.store_id, p_source, p_device_type, v_url is not null,
          case when v_url is not null then v_card.destination_type end);

  return v_url;
end;
$$;

-- Statistiques : ajout du type de destination (le type de retour change : la fonction est recréée).
drop function scan_stats(timestamptz);
create function scan_stats(p_since timestamptz)
returns table (day date, card_id uuid, store_id uuid, source text, device_type text, redirected boolean, destination_type text, scans bigint)
language sql stable security invoker set search_path = public as $$
  select (created_at at time zone 'Europe/Paris')::date as day,
         card_id, store_id, source, device_type, redirected,
         coalesce(destination_type, case when redirected then 'google_review' end) as destination_type,
         count(*) as scans
  from scan_events
  where created_at >= p_since
  group by 1, 2, 3, 4, 5, 6, 7;
$$;
revoke all on function scan_stats(timestamptz) from public, anon;
grant execute on function scan_stats(timestamptz) to authenticated, service_role;
