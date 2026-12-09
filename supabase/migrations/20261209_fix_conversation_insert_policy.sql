-- Corrige o INSERT em conversations depois do hardening de placas.
--
-- A policy original validava o anúncio com um EXISTS direto em
-- public.vehicle_listings. A migration 20261023150000 removeu a leitura pública
-- dessa tabela (policy "owners can view own listings"), então o EXISTS passou a
-- enxergar zero linhas para o comprador e todo INSERT falhava com:
--   new row violates row-level security policy for table "conversations"
--
-- A validação passa a rodar numa função SECURITY DEFINER, que enxerga a tabela
-- base sem depender da RLS do comprador.

create or replace function public.can_start_conversation(p_listing_id uuid, p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.vehicle_listings l
    where l.id = p_listing_id
      and l.user_id = p_seller_id
      and l.status = 'active'
  );
$$;

revoke all on function public.can_start_conversation(uuid, uuid) from public, anon;
grant execute on function public.can_start_conversation(uuid, uuid) to authenticated;

drop policy if exists "buyers can create conversation" on public.conversations;

create policy "buyers can create conversation"
on public.conversations
for insert
to authenticated
with check (
  auth.uid() = buyer_user_id
  and auth.uid() <> seller_user_id
  and public.can_start_conversation(listing_id, seller_user_id)
);
