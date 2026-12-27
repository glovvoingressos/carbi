-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

create table if not exists public.car_assets (
  id uuid primary key default gen_random_uuid(),
  car_id text not null unique,
  image_url text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_car_assets_car_id on public.car_assets(car_id);

alter table public.car_assets enable row level security;

create or replace trigger trg_car_assets_updated_at
before update on public.car_assets
for each row execute function public.set_updated_at();

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_assets' AND policyname='public read car_assets') THEN
    CREATE POLICY "public read car_assets" ON public.car_assets FOR SELECT USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_assets' AND policyname='authenticated insert car_assets') THEN
    CREATE POLICY "authenticated insert car_assets" ON public.car_assets FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_assets' AND policyname='owner update car_assets') THEN
    CREATE POLICY "owner update car_assets" ON public.car_assets FOR UPDATE TO authenticated USING (created_by = (select auth.uid())) WITH CHECK (created_by = (select auth.uid()));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='car_assets' AND policyname='owner delete car_assets') THEN
    CREATE POLICY "owner delete car_assets" ON public.car_assets FOR DELETE TO authenticated USING (created_by = (select auth.uid()));
  END IF;
END $$;
