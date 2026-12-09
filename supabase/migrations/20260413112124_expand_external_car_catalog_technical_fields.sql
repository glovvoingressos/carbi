-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

alter table public.external_car_catalog
  add column if not exists body_type text,
  add column if not exists category text,
  add column if not exists engine text,
  add column if not exists cylinder_count integer,
  add column if not exists turbo boolean,
  add column if not exists horsepower integer,
  add column if not exists torque integer,
  add column if not exists transmission text,
  add column if not exists drive text,
  add column if not exists length_mm integer,
  add column if not exists width_mm integer,
  add column if not exists height_mm integer,
  add column if not exists wheelbase_mm integer,
  add column if not exists weight_kg integer,
  add column if not exists trunk_capacity integer,
  add column if not exists seats integer,
  add column if not exists fuel_economy_city numeric,
  add column if not exists fuel_economy_road numeric,
  add column if not exists top_speed integer,
  add column if not exists acceleration_0100 numeric,
  add column if not exists airbags_count integer,
  add column if not exists abs_brakes boolean,
  add column if not exists esc boolean,
  add column if not exists has_carplay boolean,
  add column if not exists has_android_auto boolean,
  add column if not exists has_ac boolean,
  add column if not exists has_rear_camera boolean,
  add column if not exists has_multimedia boolean,
  add column if not exists has_cruise_ctrl boolean,
  add column if not exists latin_ncap integer,
  add column if not exists isofix boolean,
  add column if not exists image_url text,
  add column if not exists is_popular boolean default false,
  add column if not exists updated_at timestamptz default now();

create index if not exists external_car_catalog_brand_model_year_idx
  on public.external_car_catalog (brand_name, model_name, year_model);

create index if not exists external_car_catalog_updated_at_idx
  on public.external_car_catalog (updated_at desc);
