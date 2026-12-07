-- Relier une carte plus simplement (décidé avec Idir le 07/12/2026).
-- 1) Code court lisible (6 caractères, majuscules, sans 0/O ni 1/I), imprimé sur la carte : « K7M-4PX ».
--    Le code long (10 caractères) reste dans la puce et le QR : rien ne change pour les scans.
-- 2) Lot « pour un client » : les cartes sont créées déjà rattachées à une entreprise (statut pending).
--    Le commerçant les voit dans « Cartes à installer » et les relie sans taper de code.
-- 3) Limite d'essais : 10 tentatives ratées par heure et par compte (on ne devine pas les codes courts).

-- ============================================================
-- Code court
-- ============================================================

-- Tirage cryptographique (octets d'un UUID aléatoire), alphabet de 32 caractères sans ambiguïté.
create function generate_short_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
begin
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from cards where short_code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke all on function generate_short_code() from public, anon, authenticated;

alter table cards add column short_code text unique check (short_code ~ '^[A-HJ-NP-Z2-9]{6}$');
update cards set short_code = generate_short_code() where short_code is null;

-- Chaque nouvelle carte reçoit son code court automatiquement.
create function set_card_short_code() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.short_code is null then new.short_code := generate_short_code(); end if;
  return new;
end;
$$;
create trigger cards_short_code before insert on cards for each row execute function set_card_short_code();
alter table cards alter column short_code set not null;

-- ============================================================
-- Lots pour un client (cartes pré-attribuées à une entreprise)
-- ============================================================

drop function admin_create_cards(text[], text);
create function admin_create_cards(p_codes text[], p_batch_label text, p_organization_id uuid default null)
returns setof cards
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if coalesce(array_length(p_codes, 1), 0) not between 1 and 500 then raise exception 'invalid count'; end if;
  if p_organization_id is not null and not exists (select 1 from organizations where id = p_organization_id) then
    raise exception 'organization not found';
  end if;

  perform log_admin_action('create_cards', p_batch_label,
    jsonb_build_object('count', array_length(p_codes, 1), 'organization_id', p_organization_id));

  return query
    insert into cards (code, batch_label, organization_id)
    select unnest(p_codes), nullif(trim(p_batch_label), ''), p_organization_id
    returning *;
end;
$$;
revoke all on function admin_create_cards(text[], text, uuid) from public, anon;
grant execute on function admin_create_cards(text[], text, uuid) to authenticated;

-- ============================================================
-- Relier une carte : code long, code court, ou carte pré-attribuée
-- ============================================================

create table card_link_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index card_link_attempts_idx on card_link_attempts (user_id, created_at);
alter table card_link_attempts enable row level security; -- aucune policy : lu et écrit seulement par activate_card

-- Renvoie l'id de la carte reliée, ou NULL si le code est inconnu / déjà utilisé (l'essai raté est compté :
-- pas d'exception ici, sinon l'enregistrement de l'essai serait annulé avec elle).
create or replace function activate_card(p_code text, p_store_id uuid, p_name text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_card_id uuid;
  v_code text := trim(p_code);
  v_short text := upper(replace(replace(trim(p_code), '-', ''), ' ', ''));
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select organization_id into v_org from stores where id = p_store_id;
  if v_org is null or not (is_org_owner(v_org) or is_store_manager(p_store_id)) then
    raise exception 'store not found';
  end if;
  if (select count(*) from card_link_attempts where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many attempts';
  end if;

  -- Carte en attente : vierge (sans entreprise) ou pré-attribuée à CETTE entreprise.
  update cards
     set organization_id = v_org, store_id = p_store_id, name = p_name, status = 'active', activated_at = now()
   where (code = v_code or short_code = v_short)
     and status = 'pending'
     and (organization_id is null or organization_id = v_org)
  returning id into v_card_id;

  if v_card_id is null then
    insert into card_link_attempts (user_id) values (auth.uid());
  end if;
  return v_card_id;
end;
$$;

-- Ménage : on ne garde pas les essais plus d'un jour.
create or replace function purge_card_link_attempts() returns void
language sql security definer set search_path = public as $$
  delete from card_link_attempts where created_at < now() - interval '1 day';
$$;
revoke all on function purge_card_link_attempts() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purge-card-link-attempts', '15 3 * * *', 'select purge_card_link_attempts()');
  end if;
end $$;
