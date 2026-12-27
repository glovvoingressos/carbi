-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

create policy "users can insert own profile"
on public.users
for insert
to authenticated
with check (id = (select auth.uid()));
