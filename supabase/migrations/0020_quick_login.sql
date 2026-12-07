-- Connexion rapide sur téléphone par QR code (décidé avec Idir le 07/12/2026).
-- Le commerçant, connecté sur ordinateur, clique « Me connecter sur mon téléphone » : un QR s'affiche.
-- Le lien du QR est valable 5 minutes et UNE seule fois. La base ne garde que son empreinte SHA-256.
-- Table lue et écrite uniquement côté serveur (clé secrète) : RLS activée, aucune policy.

create table quick_login_tokens (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index quick_login_tokens_user_idx on quick_login_tokens (user_id);
alter table quick_login_tokens enable row level security;
