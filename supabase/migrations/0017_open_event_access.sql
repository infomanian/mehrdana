-- 0017 — Global "open event access" switch (temporary promo mode).
--
-- While the switch is on, every signed-in member gets access to every event:
-- chat room, live (Skyroom) link, recording and attendee directory. No ticket
-- rows are created, so sales figures, the ticket list and the real access links
-- stay untouched and the mode can be switched off with a single click.
--
-- Only an admin can flip the switch. Signed-out visitors never receive access.
--
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- Singleton settings row.
-- ---------------------------------------------------------------------------
create table if not exists public.app_settings (
  -- One row only: the primary key is a constant `true`.
  id boolean primary key default true check (id),
  open_event_access boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

comment on table public.app_settings is
  'Singleton app-wide switches. Readable by everyone, writable by admins only.';

insert into public.app_settings (id) values (true) on conflict (id) do nothing;

drop trigger if exists set_updated_at on public.app_settings;
create trigger set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

alter table public.app_settings enable row level security;

-- The value is not a secret: the UI shows a banner while the promo is running.
drop policy if exists "app_settings_select_all" on public.app_settings;
create policy "app_settings_select_all"
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "app_settings_admin_update" on public.app_settings;
create policy "app_settings_admin_update"
  on public.app_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Explicit grants (0015 also sets default privileges for new tables).
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;

-- ---------------------------------------------------------------------------
-- Is the promo mode on? Callable from the app and from has_event_access().
-- ---------------------------------------------------------------------------
create or replace function public.open_event_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.open_event_access from public.app_settings s where s.id),
    false
  );
$$;

revoke all on function public.open_event_access() from public;
grant execute on function public.open_event_access() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Access rule, now aware of the switch.
--
-- Everything else is unchanged: admins, the event speaker and verified ticket
-- holders keep access; the switch simply opens the same gate to every
-- signed-in member. `auth.uid()` is checked first so a signed-out visitor can
-- never inherit the open mode.
-- ---------------------------------------------------------------------------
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
