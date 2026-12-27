-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-avatars',
  'profile-avatars',
  true,
  5242880,
  array['image/png','image/jpeg','image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "public read profile avatars"
on storage.objects
for select
to public
using (bucket_id = 'profile-avatars');

create policy "authenticated upload own profile avatar"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'profile-avatars'
  and owner = (select auth.uid())
);

create policy "authenticated update own profile avatar"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'profile-avatars'
  and owner = (select auth.uid())
)
with check (
  bucket_id = 'profile-avatars'
  and owner = (select auth.uid())
);

create policy "authenticated delete own profile avatar"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'profile-avatars'
  and owner = (select auth.uid())
);
