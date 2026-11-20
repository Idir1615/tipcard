-- Sécurité : un commerçant ne peut modifier que le NOM et le STATUT (active / disabled) de ses cartes.
-- Sans ça, la policy d'update laissait changer store_id (vers la boutique d'une autre entreprise)
-- ou remettre une carte en « pending ».

revoke update on cards from authenticated, anon;
grant update (name, status) on cards to authenticated;

drop policy "members update cards" on cards;
create policy "members update cards" on cards
  for update using (is_org_member(organization_id))
  with check (is_org_member(organization_id) and status in ('active', 'disabled'));
