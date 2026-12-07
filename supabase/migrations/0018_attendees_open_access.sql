-- 0018 — Attendee directory follows the open-access switch.
--
-- While `app_settings.open_event_access` is on, every public member attends
-- every event, so the directory must list all public profiles instead of only
-- verified ticket holders. With the switch off the original ticket rule is back.
--
-- Access is still gated by has_event_access() at the top of the function, and
-- blocked users stay hidden. Safe to re-run.

create or replace function public.get_event_attendees(
  p_event_id uuid,
  p_interest text default null,
  p_common boolean default false
)
returns table (
  id uuid,
  full_name text,
  avatar_url text,
  profession text,
  bio text,
  interests text[],
  social_links jsonb,
  matched_interests text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_my_interests text[];
  v_open boolean := public.open_event_access();
begin
  if not public.has_event_access(p_event_id) then
    return;
  end if;

  select coalesce(p.interests, '{}'::text[]) into v_my_interests
  from public.profiles p
  where p.id = v_uid;

  return query
  select
    p.id,
    p.full_name,
    p.avatar_url,
    p.profession,
    p.bio,
    p.interests,
    p.social_links,
    array(
      select x
      from unnest(p.interests) as x
      where x = any(v_my_interests)
    ) as matched_interests
  from public.profiles p
  where p.is_public
    and p.id <> v_uid
    and (
      v_open
      or exists (
        select 1
        from public.tickets t
        where t.event_id = p_event_id
          and t.user_id = p.id
          and t.status = 'verified'
      )
    )
    and not exists (
      select 1
      from public.user_blocks b
      where b.blocker_id = v_uid and b.blocked_id = p.id
    )
    and (p_interest is null or p_interest = any(p.interests))
    and (
      not p_common
      or exists (select 1 from unnest(p.interests) x where x = any(v_my_interests))
    )
  order by
    (case when p_common then cardinality(array(
      select x from unnest(p.interests) x where x = any(v_my_interests)
    )) else 0 end) desc,
    p.full_name asc nulls last
  limit 200;
end;
$$;

revoke all on function public.get_event_attendees(uuid, text, boolean) from public;
grant execute on function public.get_event_attendees(uuid, text, boolean) to authenticated;
