-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

-- Fix security/performance lints after audit

-- Ensure functions have stable search_path
create or replace function public.generate_listing_slug(input_title text, input_id uuid)
returns text
language sql
immutable
set search_path = public
as $$
  select lower(
    regexp_replace(
      coalesce(nullif(trim(input_title), ''), 'anuncio') || '-' || substring(input_id::text, 1, 8),
      '[^a-zA-Z0-9]+',
      '-',
      'g'
    )
  );
$$;

create or replace function public.sanitize_chat_message(raw text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  cleaned text;
begin
  cleaned := regexp_replace(raw, '(?i)[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}', '[email oculto]', 'g');
  cleaned := regexp_replace(cleaned, '(?i)(\+?55\s?)?(\(?\d{2}\)?\s?)?(9?\d{4})[-\s]?(\d{4})', '[telefone oculto]', 'g');
  cleaned := regexp_replace(cleaned, '(?i)wa\.me/\S+|t\.me/\S+|instagram\.com/\S+|facebook\.com/\S+', '[contato externo removido]', 'g');
  return trim(cleaned);
end;
$$;

-- Views should be security_invoker for safer RLS semantics
alter view public.messages set (security_invoker = true);
alter view public.vehicle_listings_public set (security_invoker = true);

-- Missing FK covering index
create index if not exists idx_conversation_reads_user_id on public.conversation_reads(user_id);

-- Replace auth.uid() calls with (select auth.uid()) for initplan optimization

-- users
DROP POLICY IF EXISTS "users can read own profile" ON public.users;
CREATE POLICY "users can read own profile" ON public.users FOR SELECT TO authenticated
USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "users can update own profile" ON public.users;
CREATE POLICY "users can update own profile" ON public.users FOR UPDATE TO authenticated
USING ((select auth.uid()) = id)
WITH CHECK ((select auth.uid()) = id);

-- vehicles
DROP POLICY IF EXISTS "owners can read own vehicles" ON public.vehicles;
CREATE POLICY "owners can read own vehicles" ON public.vehicles FOR SELECT TO authenticated
USING (owner_user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners can insert own vehicles" ON public.vehicles;
CREATE POLICY "owners can insert own vehicles" ON public.vehicles FOR INSERT TO authenticated
WITH CHECK (owner_user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners can update own vehicles" ON public.vehicles;
CREATE POLICY "owners can update own vehicles" ON public.vehicles FOR UPDATE TO authenticated
USING (owner_user_id = (select auth.uid()))
WITH CHECK (owner_user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners can delete own vehicles" ON public.vehicles;
CREATE POLICY "owners can delete own vehicles" ON public.vehicles FOR DELETE TO authenticated
USING (owner_user_id = (select auth.uid()));

-- vehicle_listings
DROP POLICY IF EXISTS "public can view active listings" ON public.vehicle_listings;
CREATE POLICY "public can view active listings" ON public.vehicle_listings FOR SELECT
USING (status = 'active' OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "authenticated users create listings" ON public.vehicle_listings;
CREATE POLICY "authenticated users create listings" ON public.vehicle_listings FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "owner can update own listings" ON public.vehicle_listings;
CREATE POLICY "owner can update own listings" ON public.vehicle_listings FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "owner can delete own listings" ON public.vehicle_listings;
CREATE POLICY "owner can delete own listings" ON public.vehicle_listings FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

-- vehicle_images
DROP POLICY IF EXISTS "owners can manage vehicle_images" ON public.vehicle_images;
CREATE POLICY "owners can manage vehicle_images" ON public.vehicle_images FOR ALL TO authenticated
USING (
  exists (select 1 from public.vehicles v where v.id = vehicle_images.vehicle_id and v.owner_user_id = (select auth.uid()))
)
WITH CHECK (
  exists (select 1 from public.vehicles v where v.id = vehicle_images.vehicle_id and v.owner_user_id = (select auth.uid()))
);

-- vehicle_listing_images
DROP POLICY IF EXISTS "public can view listing images" ON public.vehicle_listing_images;
CREATE POLICY "public can view listing images" ON public.vehicle_listing_images FOR SELECT
USING (
  exists (
    select 1 from public.vehicle_listings l
    where l.id = vehicle_listing_images.listing_id
      and (l.status = 'active' or l.user_id = (select auth.uid()))
  )
);

DROP POLICY IF EXISTS "owner inserts listing images" ON public.vehicle_listing_images;
CREATE POLICY "owner inserts listing images" ON public.vehicle_listing_images FOR INSERT TO authenticated
WITH CHECK (
  exists (
    select 1 from public.vehicle_listings l
    where l.id = vehicle_listing_images.listing_id and l.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "owner updates listing images" ON public.vehicle_listing_images;
CREATE POLICY "owner updates listing images" ON public.vehicle_listing_images FOR UPDATE TO authenticated
USING (
  exists (
    select 1 from public.vehicle_listings l
    where l.id = vehicle_listing_images.listing_id and l.user_id = (select auth.uid())
  )
)
WITH CHECK (
  exists (
    select 1 from public.vehicle_listings l
    where l.id = vehicle_listing_images.listing_id and l.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "owner deletes listing images" ON public.vehicle_listing_images;
CREATE POLICY "owner deletes listing images" ON public.vehicle_listing_images FOR DELETE TO authenticated
USING (
  exists (
    select 1 from public.vehicle_listings l
    where l.id = vehicle_listing_images.listing_id and l.user_id = (select auth.uid())
  )
);

-- conversations
DROP POLICY IF EXISTS "participants can view conversations" ON public.conversations;
CREATE POLICY "participants can view conversations" ON public.conversations FOR SELECT TO authenticated
USING ((select auth.uid()) in (seller_user_id, buyer_user_id));

DROP POLICY IF EXISTS "buyers can create conversation" ON public.conversations;
CREATE POLICY "buyers can create conversation" ON public.conversations FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = buyer_user_id
  and (select auth.uid()) <> seller_user_id
  and exists (
    select 1 from public.vehicle_listings l
    where l.id = conversations.listing_id
      and l.user_id = conversations.seller_user_id
      and l.status = 'active'
  )
);

DROP POLICY IF EXISTS "participants can update conversation" ON public.conversations;
CREATE POLICY "participants can update conversation" ON public.conversations FOR UPDATE TO authenticated
USING ((select auth.uid()) in (seller_user_id, buyer_user_id))
WITH CHECK ((select auth.uid()) in (seller_user_id, buyer_user_id));

-- conversation_messages
DROP POLICY IF EXISTS "participants can read messages" ON public.conversation_messages;
CREATE POLICY "participants can read messages" ON public.conversation_messages FOR SELECT TO authenticated
USING (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_messages.conversation_id
      and (select auth.uid()) in (c.seller_user_id, c.buyer_user_id)
  )
);

DROP POLICY IF EXISTS "participants can send messages" ON public.conversation_messages;
CREATE POLICY "participants can send messages" ON public.conversation_messages FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = sender_user_id
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_messages.conversation_id
      and (select auth.uid()) in (c.seller_user_id, c.buyer_user_id)
  )
);

-- conversation_reads
DROP POLICY IF EXISTS "participants manage read receipts" ON public.conversation_reads;
CREATE POLICY "participants manage read receipts" ON public.conversation_reads FOR ALL TO authenticated
USING (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_reads.conversation_id
      and (select auth.uid()) in (c.seller_user_id, c.buyer_user_id)
  )
)
WITH CHECK (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_reads.conversation_id
      and (select auth.uid()) in (c.seller_user_id, c.buyer_user_id)
  )
);
