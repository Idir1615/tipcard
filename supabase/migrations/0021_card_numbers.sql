-- Numéro de carte modifiable (demandé par Idir le 07/12/2026).
-- Chaque carte d'une entreprise a un numéro (1, 2, 3…), affiché dans l'admin et chez le commerçant.
-- - Rempli automatiquement : à la création d'un lot pour un client, ou quand une carte du stock est reliée
--   à une entreprise (numéro suivant). Remis à vide quand la carte retourne en stock.
-- - Modifiable par l'admin Insidy (admin_set_card_number, écrit dans le journal).

alter table cards add column number integer check (number between 1 and 9999);

-- Numéros des cartes existantes : ordre de création dans chaque entreprise.
update cards c set number = n.rn
  from (select id, row_number() over (partition by organization_id order by created_at, id) as rn
          from cards where organization_id is not null) n
 where c.id = n.id;

create function set_card_number() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.organization_id is null then
    new.number := null;
  elsif new.number is null or (tg_op = 'UPDATE' and old.organization_id is distinct from new.organization_id) then
    select coalesce(max(number), 0) + 1 into new.number from cards where organization_id = new.organization_id and id <> new.id;
  end if;
  return new;
end;
$$;
create trigger cards_number before insert or update of organization_id on cards for each row execute function set_card_number();

create function admin_set_card_number(p_card_id uuid, p_number integer)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'forbidden'; end if;
  if p_number is null or p_number not between 1 and 9999 then raise exception 'invalid number'; end if;
  update cards set number = p_number where id = p_card_id and organization_id is not null;
  if not found then raise exception 'card not found'; end if;
  perform log_admin_action('set_card_number', p_card_id::text, jsonb_build_object('number', p_number));
end;
$$;
revoke all on function admin_set_card_number(uuid, integer) from public, anon;
grant execute on function admin_set_card_number(uuid, integer) to authenticated;
