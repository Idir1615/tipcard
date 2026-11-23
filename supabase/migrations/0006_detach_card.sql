-- Retirer une carte : elle redevient « pending », sans entreprise, sans boutique, sans nom.
-- Cas d'usage : carte activée par erreur, sur la mauvaise boutique, ou rendue à Insidy.
-- La carte physique n'est jamais supprimée : elle peut être réactivée avec son code.
-- Les scans passés restent comptés dans les statistiques de l'entreprise (organization_id conservé dans scan_events).

create function detach_card(p_card_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from cards where id = p_card_id;
  if v_org is null or not is_org_member(v_org) then
    raise exception 'card not found';
  end if;

  update cards
     set status = 'pending', organization_id = null, store_id = null, name = null, activated_at = null
   where id = p_card_id;
end;
$$;

revoke all on function detach_card(uuid) from public, anon;
grant execute on function detach_card(uuid) to authenticated;
