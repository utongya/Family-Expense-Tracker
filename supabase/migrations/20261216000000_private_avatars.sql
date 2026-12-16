alter table public.users
  add column if not exists avatar_path text;

revoke update on public.users from public, anon, authenticated;
grant update (role) on public.users to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-avatars', 'private-avatars', false, 2097152,
  array['image/jpeg', 'image/png', 'image/webp']
);

create policy "Active users can read their own avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'private-avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and exists (
      select 1 from public.users
      where id = (select auth.uid()) and removed_at is null
    )
  );

create policy "Active users can upload their own avatars"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'private-avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and exists (
      select 1 from public.users
      where id = (select auth.uid()) and removed_at is null
    )
  );

create policy "Active users can delete unreferenced avatars"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'private-avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and exists (
      select 1 from public.users
      where id = (select auth.uid())
        and removed_at is null
        and avatar_path is distinct from storage.objects.name
    )
  );

create function public.set_my_avatar(expected_path text, new_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new_path is not null and (
    (storage.foldername(new_path))[1] is distinct from (select auth.uid()::text)
    or not exists (
      select 1 from storage.objects
      where bucket_id = 'private-avatars' and name = new_path
    )
  ) then
    raise exception 'Invalid avatar path';
  end if;

  update public.users
  set avatar_path = new_path
  where id = (select auth.uid())
    and removed_at is null
    and avatar_path is not distinct from expected_path;

  if not found then
    raise exception 'Avatar was changed or the account is inactive';
  end if;
end;
$$;

revoke all on function public.set_my_avatar(text, text) from public;
grant execute on function public.set_my_avatar(text, text) to authenticated;
