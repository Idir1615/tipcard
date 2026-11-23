-- Intégration Google Places API (New) — voir docs/decisions/integration-google-places.md
-- Objectif : rester GRATUIT. Un compteur dans la base arrête les appels AVANT les seuils gratuits de Google
-- (1 000 fiches « Place Details Enterprise + Atmosphere » par mois ; Autocomplete gratuit dans une session
-- terminée par une fiche). Les plafonds Google Cloud (quotas par jour) servent de 2e filet.
-- Règles Google : seul le Place ID est stocké (autorisé sans limite) ; aucune copie de l'adresse, de la note,
-- des avis, des horaires ; pas de latitude / longitude.

-- ============================================================
-- Boutique reliée à un établissement Google
-- ============================================================

alter table stores add column google_place_id text check (google_place_id ~ '^[A-Za-z0-9_-]{10,300}$');
-- Une entreprise ne relie pas deux fois le même établissement.
create unique index stores_org_place_unique on stores (organization_id, google_place_id) where google_place_id is not null;

-- ============================================================
-- Compteur d'appels Google (protection de la gratuité)
-- ============================================================

-- Total de la plateforme, par mois.
create table google_api_usage_monthly (
  month date not null,              -- 1er jour du mois
  kind text not null check (kind in ('autocomplete', 'details')),
  calls int not null default 0,
  primary key (month, kind)
);
-- Par entreprise, par jour (évite qu'une seule entreprise consomme tout le quota gratuit).
create table google_api_usage_daily (
  organization_id uuid not null references organizations(id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('autocomplete', 'details')),
  calls int not null default 0,
  primary key (organization_id, day, kind)
);
alter table google_api_usage_monthly enable row level security;
alter table google_api_usage_daily enable row level security;
-- Aucune policy : lecture et écriture uniquement via les fonctions ci-dessous (et l'admin, côté serveur).

-- Réserve un appel Google pour l'entreprise de l'utilisateur. Renvoie false si un plafond est atteint
-- (l'appel n'est alors PAS fait). Les plafonds sont volontairement sous les seuils gratuits de Google.
create function consume_google_quota(p_kind text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_month date := date_trunc('month', now() at time zone 'Europe/Paris')::date;
  v_day date := (now() at time zone 'Europe/Paris')::date;
  v_monthly_limit int;
  v_daily_limit int;
  v_monthly int;
  v_daily int;
begin
  if p_kind = 'details' then
    v_monthly_limit := 900;    -- seuil gratuit Google : 1 000 / mois
    v_daily_limit := 30;
  elsif p_kind = 'autocomplete' then
    v_monthly_limit := 8000;   -- gratuit dans une session terminée par une fiche ; marge pour les recherches abandonnées
    v_daily_limit := 300;
  else
    raise exception 'invalid kind';
  end if;

  select organization_id into v_org from organization_members where user_id = auth.uid();
  if v_org is null then return false; end if;

  -- Verrou sur la ligne du mois : deux appels simultanés ne peuvent pas dépasser le plafond.
  insert into google_api_usage_monthly (month, kind) values (v_month, p_kind) on conflict do nothing;
  select calls into v_monthly from google_api_usage_monthly where month = v_month and kind = p_kind for update;
  insert into google_api_usage_daily (organization_id, day, kind) values (v_org, v_day, p_kind) on conflict do nothing;
  select calls into v_daily from google_api_usage_daily where organization_id = v_org and day = v_day and kind = p_kind for update;

  if v_monthly >= v_monthly_limit or v_daily >= v_daily_limit then
    return false;
  end if;

  update google_api_usage_monthly set calls = calls + 1 where month = v_month and kind = p_kind;
  update google_api_usage_daily set calls = calls + 1 where organization_id = v_org and day = v_day and kind = p_kind;
  return true;
end;
$$;
revoke all on function consume_google_quota(text) from public, anon;
grant execute on function consume_google_quota(text) to authenticated;
