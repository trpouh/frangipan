-- Learning progress: one JSON document (the client's AppState) per user.
-- `version` is bumped on every write and used for optimistic concurrency, so two
-- devices can't silently overwrite each other (the client merges on conflict).

create table public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  version    integer     not null default 1,
  updated_at timestamptz not null default now(),
  constraint progress_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint progress_data_size check (pg_column_size(data) < 5 * 1024 * 1024)
);

comment on table public.progress is 'Per-user learning progress (SRS state, lessons, streak, settings) as JSON.';

alter table public.progress enable row level security;

create policy "progress: read own"
  on public.progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "progress: insert own"
  on public.progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "progress: update own"
  on public.progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "progress: delete own"
  on public.progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;

-- Save with optimistic concurrency.
--   p_base_version = version the client last saw (0 = client has never seen a row).
-- Returns the stored row. `conflict = true` means the write was rejected because the
-- server copy is newer; the returned data/version are the server's, to merge and retry.
create or replace function public.save_progress(p_data jsonb, p_base_version integer)
returns table (version integer, updated_at timestamptz, data jsonb, conflict boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  row public.progress;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_base_version = 0 then
    insert into public.progress as p (user_id, data)
    values (uid, p_data)
    on conflict (user_id) do nothing
    returning p.* into row;
  else
    update public.progress as p
       set data = p_data,
           version = p.version + 1,
           updated_at = now()
     where p.user_id = uid
       and p.version = p_base_version
    returning p.* into row;
  end if;

  if row.user_id is not null then
    return query select row.version, row.updated_at, null::jsonb, false;
    return;
  end if;

  -- Rejected: hand back the current server copy.
  return query
    select p.version, p.updated_at, p.data, true
      from public.progress p
     where p.user_id = uid;
end;
$$;

revoke all on function public.save_progress(jsonb, integer) from public, anon;
grant execute on function public.save_progress(jsonb, integer) to authenticated;
