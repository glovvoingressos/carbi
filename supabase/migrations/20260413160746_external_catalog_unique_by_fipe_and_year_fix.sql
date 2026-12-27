-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

alter table public.external_car_catalog
  drop constraint if exists external_car_catalog_source_vehicle_type_fipe_code_version__key;

alter table public.external_car_catalog
  add constraint external_car_catalog_source_vehicle_type_fipe_code_year_version__key
  unique (source, vehicle_type, fipe_code, year_model, version_name);
