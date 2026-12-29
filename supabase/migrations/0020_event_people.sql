-- 0020 — Event team roles (speaker, instructor, facilitator).
--
-- An event can have several people in each role, and the admin can pick any
-- user for any role (not only profiles with the global `speaker` role). The
-- existing single `events.speaker_id` column is kept for backwards
-- compatibility, but the app reads and writes `event_people` from now on.
--
-- Safe to re-run.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'event_person_role'
  ) then
    create type public.event_person_role as enum ('speaker', 'instructor', 'facilitator');
  end if;
end
$$;

create table if not exists public.event_people (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.event_person_role not null,
  created_at timestamptz not null default now(),
  constraint event_people_unique unique (event_id, profile_id, role)
);

comment on table public.event_people is
  'Event team members (speakers, instructors, facilitators). Public read, admin write.';

create index if not exists event_people_event_role_idx
  on public.event_people (event_id, role);

create index if not exists event_people_profile_idx
  on public.event_people (profile_id);

alter table public.event_people enable row level security;

drop policy if exists "event_people_select_all" on public.event_people;
create policy "event_people_select_all"
  on public.event_people for select
  to anon, authenticated
  using (true);

drop policy if exists "event_people_admin_write" on public.event_people;
create policy "event_people_admin_write"
  on public.event_people for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.event_people to anon, authenticated;
grant insert, update, delete on public.event_people to authenticated;
grant all privileges on public.event_people to service_role;

-- Copy the legacy single speaker of every event into the new table.
insert into public.event_people (event_id, profile_id, role)
select e.id, e.speaker_id, 'speaker'::public.event_person_role
from public.events e
where e.speaker_id is not null
on conflict (event_id, profile_id, role) do nothing;

-- Event team members are public on the event page even if they hid their
-- profile from attendee lists (same idea as the global `speaker` role).
drop policy if exists "profiles_select_visible" on public.profiles;
create policy "profiles_select_visible"
  on public.profiles for select
  to anon, authenticated
  using (
    is_public
    or role = 'speaker'
    or id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1
      from public.event_people ep
      where ep.profile_id = profiles.id
    )
  );

-- Event staff (any role: speaker, instructor, facilitator) gets the same
-- access as a speaker: chat room, live link and recording.
create or replace function public.has_event_access(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (
      public.open_event_access()
      or public.is_admin()
      or exists (
        select 1
        from public.event_people ep
        where ep.event_id = p_event_id
          and ep.profile_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.events e
        where e.id = p_event_id
          and e.speaker_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.tickets t
        where t.event_id = p_event_id
          and t.user_id = (select auth.uid())
          and t.status = 'verified'
      )
    );
$$;

revoke all on function public.has_event_access(uuid) from public;
grant execute on function public.has_event_access(uuid) to anon, authenticated;
