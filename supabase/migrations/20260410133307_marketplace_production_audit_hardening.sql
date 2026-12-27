-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

-- Production hardening and marketplace schema
create extension if not exists pgcrypto;

-- Secure updated_at trigger function (advisor: mutable search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Users profile table linked to auth.users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_email on public.users(email);

create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
after insert on auth.users
for each row execute function public.handle_auth_user_created();

insert into public.users (id, email)
select u.id, u.email
from auth.users u
on conflict (id) do update
  set email = excluded.email,
      updated_at = now();

-- Marketplace vehicle base
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  brand text not null,
  model text not null,
  version text,
  year smallint not null check (year between 1950 and 2100),
  year_model smallint not null check (year_model between 1950 and 2100),
  transmission text,
  fuel text,
  color text,
  body_type text,
  engine text,
  horsepower smallint,
  doors smallint,
  mileage integer check (mileage >= 0),
  fipe_brand_code text,
  fipe_model_code text,
  fipe_year_code text,
  fipe_reference_month text,
  fipe_price numeric(12,2),
  technical_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicles_owner on public.vehicles(owner_user_id);
create index if not exists idx_vehicles_brand_model on public.vehicles(brand, model);
create index if not exists idx_vehicles_year_model on public.vehicles(year_model);

create table if not exists public.vehicle_images (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  sort_order smallint not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_images_vehicle_sort on public.vehicle_images(vehicle_id, sort_order);

-- Marketplace listings
create table if not exists public.vehicle_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  title text not null,
  description text not null,
  brand text not null,
  model text not null,
  version text,
  year smallint not null check (year between 1950 and 2100),
  year_model smallint not null check (year_model between 1950 and 2100),
  mileage integer not null check (mileage >= 0),
  price numeric(12,2) not null check (price > 0),
  transmission text not null,
  fuel text not null,
  color text not null,
  body_type text not null,
  city text not null,
  state char(2) not null,
  optional_items text[] not null default '{}',
  engine text,
  horsepower smallint,
  plate_final char(1),
  doors smallint,
  fipe_brand_code text,
  fipe_model_code text,
  fipe_year_code text,
  fipe_reference_month text,
  fipe_price numeric(12,2),
  fipe_difference_value numeric(12,2),
  fipe_difference_percent numeric(8,3),
  structured_data jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('draft','active','sold','archived','paused')),
  slug text unique,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicle_listings_vehicle_id on public.vehicle_listings(vehicle_id);
create index if not exists idx_vehicle_listings_brand_model_year on public.vehicle_listings(brand, model, year_model);
create index if not exists idx_vehicle_listings_status_published on public.vehicle_listings(status, published_at desc);
create index if not exists idx_vehicle_listings_city_state on public.vehicle_listings(city, state);
create index if not exists idx_vehicle_listings_user on public.vehicle_listings(user_id);
create index if not exists idx_vehicle_listings_price on public.vehicle_listings(price);
create index if not exists idx_vehicle_listings_created_at on public.vehicle_listings(created_at desc);

create table if not exists public.vehicle_listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.vehicle_listings(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  sort_order smallint not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_listing_images_listing_sort on public.vehicle_listing_images(listing_id, sort_order);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.vehicle_listings(id) on delete cascade,
  seller_user_id uuid not null references auth.users(id) on delete cascade,
  buyer_user_id uuid not null references auth.users(id) on delete cascade,
  last_message_at timestamptz,
  last_message_preview text,
  created_at timestamptz not null default now(),
  unique (listing_id, seller_user_id, buyer_user_id),
  check (seller_user_id <> buyer_user_id)
);

create index if not exists idx_conversations_seller_last_message on public.conversations(seller_user_id, last_message_at desc nulls last);
create index if not exists idx_conversations_buyer_last_message on public.conversations(buyer_user_id, last_message_at desc nulls last);
create index if not exists idx_conversations_listing on public.conversations(listing_id);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_conversation_messages_conversation_created on public.conversation_messages(conversation_id, created_at asc);
create index if not exists idx_conversation_messages_sender on public.conversation_messages(sender_user_id);

create table if not exists public.conversation_reads (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

-- Utility + business functions
create or replace function public.generate_listing_slug(input_title text, input_id uuid)
returns text
language sql
immutable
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

create or replace function public.set_listing_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.slug is null then
    new.slug := public.generate_listing_slug(new.title, new.id);
  end if;

  if new.status = 'active' and new.published_at is null then
    new.published_at := now();
  end if;

  if new.fipe_price is not null then
    new.fipe_difference_value := round((new.price - new.fipe_price)::numeric, 2);
    if new.fipe_price > 0 then
      new.fipe_difference_percent := round((((new.price - new.fipe_price) / new.fipe_price) * 100)::numeric, 3);
    else
      new.fipe_difference_percent := null;
    end if;
  else
    new.fipe_difference_value := null;
    new.fipe_difference_percent := null;
  end if;

  return new;
end;
$$;

create or replace function public.ensure_single_primary_image()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_primary then
    update public.vehicle_listing_images
      set is_primary = false
      where listing_id = new.listing_id
        and id <> new.id
        and is_primary = true;
  end if;
  return new;
end;
$$;

create or replace function public.touch_conversation_after_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sanitized text;
begin
  sanitized := regexp_replace(new.message, '\\s+', ' ', 'g');

  update public.conversations
    set last_message_at = new.created_at,
        last_message_preview = left(sanitized, 140)
  where id = new.conversation_id;

  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  values (new.conversation_id, new.sender_user_id, new.created_at)
  on conflict (conversation_id, user_id)
  do update set last_read_at = excluded.last_read_at;

  return new;
end;
$$;

create or replace function public.sanitize_chat_message(raw text)
returns text
language plpgsql
immutable
as $$
declare
  cleaned text;
begin
  cleaned := regexp_replace(raw, '(?i)[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}', '[email oculto]', 'g');
  cleaned := regexp_replace(cleaned, '(?i)(\\+?55\\s?)?(\\(?\\d{2}\\)?\\s?)?(9?\\d{4})[-\\s]?(\\d{4})', '[telefone oculto]', 'g');
  cleaned := regexp_replace(cleaned, '(?i)wa\\.me/\\S+|t\\.me/\\S+|instagram\\.com/\\S+|facebook\\.com/\\S+', '[contato externo removido]', 'g');
  return trim(cleaned);
end;
$$;

-- Triggers
create or replace trigger trg_users_updated_at
before update on public.users
for each row execute function public.set_updated_at();

create or replace trigger trg_vehicles_updated_at
before update on public.vehicles
for each row execute function public.set_updated_at();

create or replace trigger trg_vehicle_listings_updated_at
before update on public.vehicle_listings
for each row execute function public.set_updated_at();

create or replace trigger trg_vehicle_listings_defaults
before insert or update on public.vehicle_listings
for each row execute function public.set_listing_defaults();

create or replace trigger trg_listing_single_primary
before insert or update on public.vehicle_listing_images
for each row execute function public.ensure_single_primary_image();

create or replace trigger trg_touch_conversation_after_message
after insert on public.conversation_messages
for each row execute function public.touch_conversation_after_message();

-- Views
create or replace view public.messages as
select
  id,
  conversation_id,
  sender_user_id as user_id,
  message,
  created_at
from public.conversation_messages;

create or replace view public.vehicle_listings_public as
select
  l.id,
  l.user_id,
  l.vehicle_id,
  l.title,
  l.description,
  l.brand,
  l.model,
  l.version,
  l.year,
  l.year_model,
  l.mileage,
  l.price,
  l.transmission,
  l.fuel,
  l.color,
  l.body_type,
  l.city,
  l.state,
  l.optional_items,
  l.engine,
  l.horsepower,
  l.plate_final,
  l.doors,
  l.fipe_price,
  l.fipe_difference_value,
  l.fipe_difference_percent,
  l.fipe_reference_month,
  l.status,
  l.slug,
  l.published_at,
  l.created_at,
  l.updated_at,
  (
    select jsonb_agg(
      jsonb_build_object(
        'id', img.id,
        'url', img.public_url,
        'sort_order', img.sort_order,
        'is_primary', img.is_primary
      ) order by img.sort_order asc
    )
    from public.vehicle_listing_images img
    where img.listing_id = l.id
  ) as images
from public.vehicle_listings l
where l.status = 'active';

-- RLS enablement
alter table public.users enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_images enable row level security;
alter table public.vehicle_listings enable row level security;
alter table public.vehicle_listing_images enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.conversation_reads enable row level security;

alter table public.car_brands enable row level security;
alter table public.car_price_history enable row level security;
alter table public.car_owner_reviews enable row level security;
alter table public.car_brand_aliases enable row level security;
alter table public.external_car_catalog enable row level security;
alter table public.car_images enable row level security;
alter table public.external_import_runs enable row level security;

-- Policies helper blocks
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='users' AND policyname='users can read own profile') THEN
    CREATE POLICY "users can read own profile" ON public.users FOR SELECT TO authenticated USING (auth.uid() = id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='users' AND policyname='users can update own profile') THEN
    CREATE POLICY "users can update own profile" ON public.users FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listings' AND policyname='public can view active listings') THEN
    CREATE POLICY "public can view active listings" ON public.vehicle_listings FOR SELECT USING (status = 'active' OR auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listings' AND policyname='authenticated users create listings') THEN
    CREATE POLICY "authenticated users create listings" ON public.vehicle_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listings' AND policyname='owner can update own listings') THEN
    CREATE POLICY "owner can update own listings" ON public.vehicle_listings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listings' AND policyname='owner can delete own listings') THEN
    CREATE POLICY "owner can delete own listings" ON public.vehicle_listings FOR DELETE TO authenticated USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicles' AND policyname='owners can read own vehicles') THEN
    CREATE POLICY "owners can read own vehicles" ON public.vehicles FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicles' AND policyname='owners can insert own vehicles') THEN
    CREATE POLICY "owners can insert own vehicles" ON public.vehicles FOR INSERT TO authenticated WITH CHECK (owner_user_id = auth.uid());
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicles' AND policyname='owners can update own vehicles') THEN
    CREATE POLICY "owners can update own vehicles" ON public.vehicles FOR UPDATE TO authenticated USING (owner_user_id = auth.uid()) WITH CHECK (owner_user_id = auth.uid());
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicles' AND policyname='owners can delete own vehicles') THEN
    CREATE POLICY "owners can delete own vehicles" ON public.vehicles FOR DELETE TO authenticated USING (owner_user_id = auth.uid());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listing_images' AND policyname='public can view listing images') THEN
    CREATE POLICY "public can view listing images" ON public.vehicle_listing_images FOR SELECT USING (
      exists (
        select 1 from public.vehicle_listings l
        where l.id = vehicle_listing_images.listing_id
          and (l.status = 'active' or l.user_id = auth.uid())
      )
    );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listing_images' AND policyname='owner inserts listing images') THEN
    CREATE POLICY "owner inserts listing images" ON public.vehicle_listing_images FOR INSERT TO authenticated WITH CHECK (
      exists (
        select 1 from public.vehicle_listings l
        where l.id = vehicle_listing_images.listing_id and l.user_id = auth.uid()
      )
    );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listing_images' AND policyname='owner updates listing images') THEN
    CREATE POLICY "owner updates listing images" ON public.vehicle_listing_images FOR UPDATE TO authenticated USING (
      exists (
        select 1 from public.vehicle_listings l
        where l.id = vehicle_listing_images.listing_id and l.user_id = auth.uid()
      )
    ) WITH CHECK (
      exists (
        select 1 from public.vehicle_listings l
        where l.id = vehicle_listing_images.listing_id and l.user_id = auth.uid()
      )
    );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_listing_images' AND policyname='owner deletes listing images') THEN
    CREATE POLICY "owner deletes listing images" ON public.vehicle_listing_images FOR DELETE TO authenticated USING (
      exists (
        select 1 from public.vehicle_listings l
        where l.id = vehicle_listing_images.listing_id and l.user_id = auth.uid()
      )
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vehicle_images' AND policyname='owners can manage vehicle_images') THEN
    CREATE POLICY "owners can manage vehicle_images" ON public.vehicle_images FOR ALL TO authenticated USING (
      exists (select 1 from public.vehicles v where v.id = vehicle_images.vehicle_id and v.owner_user_id = auth.uid())
    ) WITH CHECK (
      exists (select 1 from public.vehicles v where v.id = vehicle_images.vehicle_id and v.owner_user_id = auth.uid())
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversations' AND policyname='participants can view conversations') THEN
    CREATE POLICY "participants can view conversations" ON public.conversations FOR SELECT TO authenticated USING (auth.uid() in (seller_user_id, buyer_user_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversations' AND policyname='buyers can create conversation') THEN
    CREATE POLICY "buyers can create conversation" ON public.conversations FOR INSERT TO authenticated WITH CHECK (
      auth.uid() = buyer_user_id and auth.uid() <> seller_user_id and exists (
        select 1 from public.vehicle_listings l
        where l.id = conversations.listing_id and l.user_id = conversations.seller_user_id and l.status = 'active'
      )
    );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversations' AND policyname='participants can update conversation') THEN
    CREATE POLICY "participants can update conversation" ON public.conversations FOR UPDATE TO authenticated USING (auth.uid() in (seller_user_id, buyer_user_id)) WITH CHECK (auth.uid() in (seller_user_id, buyer_user_id));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversation_messages' AND policyname='participants can read messages') THEN
    CREATE POLICY "participants can read messages" ON public.conversation_messages FOR SELECT TO authenticated USING (
      exists (
        select 1 from public.conversations c
        where c.id = conversation_messages.conversation_id and auth.uid() in (c.seller_user_id, c.buyer_user_id)
      )
    );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversation_messages' AND policyname='participants can send messages') THEN
    CREATE POLICY "participants can send messages" ON public.conversation_messages FOR INSERT TO authenticated WITH CHECK (
      auth.uid() = sender_user_id and exists (
        select 1 from public.conversations c
        where c.id = conversation_messages.conversation_id and auth.uid() in (c.seller_user_id, c.buyer_user_id)
      )
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversation_reads' AND policyname='participants manage read receipts') THEN
    CREATE POLICY "participants manage read receipts" ON public.conversation_reads FOR ALL TO authenticated USING (
      auth.uid() = user_id and exists (
        select 1 from public.conversations c
        where c.id = conversation_reads.conversation_id and auth.uid() in (c.seller_user_id, c.buyer_user_id)
      )
    ) WITH CHECK (
      auth.uid() = user_id and exists (
        select 1 from public.conversations c
        where c.id = conversation_reads.conversation_id and auth.uid() in (c.seller_user_id, c.buyer_user_id)
      )
    );
  END IF;
END $$;

-- Read-only policies for existing public catalog tables (to remove RLS security errors)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_brands' AND policyname='public read car_brands') THEN
    CREATE POLICY "public read car_brands" ON public.car_brands FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_price_history' AND policyname='public read car_price_history') THEN
    CREATE POLICY "public read car_price_history" ON public.car_price_history FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_owner_reviews' AND policyname='public read car_owner_reviews') THEN
    CREATE POLICY "public read car_owner_reviews" ON public.car_owner_reviews FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_brand_aliases' AND policyname='public read car_brand_aliases') THEN
    CREATE POLICY "public read car_brand_aliases" ON public.car_brand_aliases FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='external_car_catalog' AND policyname='public read external_car_catalog') THEN
    CREATE POLICY "public read external_car_catalog" ON public.external_car_catalog FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_images' AND policyname='public read car_images') THEN
    CREATE POLICY "public read car_images" ON public.car_images FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='external_import_runs' AND policyname='authenticated read external_import_runs') THEN
    CREATE POLICY "authenticated read external_import_runs" ON public.external_import_runs FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

-- Performance fix from advisor: unindexed FK
create index if not exists idx_car_brand_aliases_brand_id on public.car_brand_aliases(brand_id);

-- Storage bucket + policies for listings images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-listings','vehicle-listings', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='public read listing images bucket') THEN
    CREATE POLICY "public read listing images bucket"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'vehicle-listings');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='authenticated upload listing images bucket') THEN
    CREATE POLICY "authenticated upload listing images bucket"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'vehicle-listings' and auth.uid()::text = split_part(name, '/', 1));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='owners update listing images bucket') THEN
    CREATE POLICY "owners update listing images bucket"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'vehicle-listings' and auth.uid()::text = split_part(name, '/', 1))
    WITH CHECK (bucket_id = 'vehicle-listings' and auth.uid()::text = split_part(name, '/', 1));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='owners delete listing images bucket') THEN
    CREATE POLICY "owners delete listing images bucket"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'vehicle-listings' and auth.uid()::text = split_part(name, '/', 1));
  END IF;
END $$;

-- Realtime publication for chat
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_messages;
  END IF;
END $$;
