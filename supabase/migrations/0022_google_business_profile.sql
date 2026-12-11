-- Avis Google complets via l'API Google Business Profile (décidé avec Idir le 11/12/2026).
-- L'admin de l'entreprise connecte SON compte Google (OAuth) : Insidy peut alors lire les avis de ses fiches
-- et y répondre. Voir docs/decisions/google-business-profile.md.
--
-- Sécurité :
-- - Le jeton Google (refresh token) est CHIFFRÉ par le serveur (AES-256-GCM, clé GOOGLE_TOKEN_KEY hors de la base)
--   avant d'être enregistré. La table n'a AUCUNE policy : elle n'est jamais lisible depuis le navigateur,
--   seulement par le serveur (clé secrète), après vérification du rôle.
-- - Les avis ne sont jamais stockés : lus en direct chez Google à chaque affichage.

create table google_connections (
  organization_id uuid primary key references organizations(id) on delete cascade,
  google_email text,
  refresh_token_enc text not null,          -- iv.tag.données, en base64url ; illisible sans GOOGLE_TOKEN_KEY
  connected_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table google_connections enable row level security;

-- Fiche Business Profile reliée à la boutique (ex. « accounts/123/locations/456 »). Identifiant, pas un contenu Google.
alter table stores add column google_location_name text
  check (google_location_name ~ '^accounts/[0-9]+/locations/[0-9]+$');

-- Savoir si l'entreprise est connectée, sans jamais exposer le jeton (pour l'affichage).
create function google_connection_status()
returns table (connected boolean, google_email text)
language sql stable security definer set search_path = public as $$
  select true, g.google_email
    from google_connections g
    join organization_members m on m.organization_id = g.organization_id and m.user_id = auth.uid();
$$;
revoke all on function google_connection_status() from public, anon;
grant execute on function google_connection_status() to authenticated;
