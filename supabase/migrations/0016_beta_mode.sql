-- Mode bêta (pilote gratuit) :
--   - bandeau « Version bêta » + bouton « Donner mon avis » dans l'espace commerçant (réglage public beta_mode) ;
--   - inscription réservée aux testeurs grâce à un code (réglage PRIVÉ signup_code) ;
--   - retours des testeurs, lus par l'admin.

-- ============================================================
-- Réglages privés (jamais lisibles depuis le navigateur)
-- ============================================================

create table private_settings (
  key text primary key check (key ~ '^[a-z_]{1,40}$'),
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table private_settings enable row level security;
-- Aucune policy : lecture uniquement côté serveur (clé secrète), écriture via admin_set_private_setting.

create function admin_set_private_setting(p_key text, p_value text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if coalesce(p_value, '') = '' then
    delete from private_settings where key = p_key;
  else
    insert into private_settings (key, value, updated_at, updated_by) values (p_key, p_value, now(), auth.uid())
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = auth.uid();
  end if;
  -- Le journal note QUE le réglage a changé, jamais sa valeur (c'est un secret).
  perform log_admin_action('set_private_setting', p_key, jsonb_build_object('set', coalesce(p_value, '') <> ''));
end;
$$;
revoke all on function admin_set_private_setting(text, text) from public, anon;
grant execute on function admin_set_private_setting(text, text) to authenticated;

-- ============================================================
-- Retours des testeurs
-- ============================================================

create table feedback (
  id bigint generated always as identity primary key,
  organization_id uuid references organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  message text not null check (length(message) between 3 and 2000),
  page text check (length(page) <= 200),
  created_at timestamptz not null default now()
);
alter table feedback enable row level security;
-- Un membre peut envoyer un retour pour SON entreprise, en son nom ; personne ne les relit depuis le navigateur
-- (l'admin les lit côté serveur).
create policy "members send feedback" on feedback for insert
  with check (user_id = auth.uid() and (organization_id is null or is_org_member(organization_id)));
