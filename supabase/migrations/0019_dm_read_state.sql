-- 0019 — Unread private messages.
--
-- Adds a per-side "last read" timestamp to each connection plus two helpers:
--   get_dm_unread_counts()  one row per conversation with unread messages
--   mark_connection_read()  stamps the caller's side as read
--
-- Read state lives on the connection row, so no extra table or cleanup job is
-- needed and direct_messages stays append-only. Safe to re-run.

alter table public.connections
  add column if not exists requester_last_read_at timestamptz,
  add column if not exists receiver_last_read_at timestamptz;

-- ---------------------------------------------------------------------------
-- Mark a conversation as read for the caller. Only the two participants can
-- touch the row, and each one only updates their own side.
-- ---------------------------------------------------------------------------
create or replace function public.mark_connection_read(p_connection_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return;
  end if;

  update public.connections c
     set requester_last_read_at =
           case when c.requester_id = v_uid then now() else c.requester_last_read_at end,
         receiver_last_read_at =
           case when c.receiver_id = v_uid then now() else c.receiver_last_read_at end
   where c.id = p_connection_id
     and (c.requester_id = v_uid or c.receiver_id = v_uid);
end;
$$;

revoke all on function public.mark_connection_read(uuid) from public;
grant execute on function public.mark_connection_read(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Unread message count per conversation: messages from the other side that are
-- newer than my last read stamp. Blocked pairs are ignored.
-- SECURITY DEFINER so both sides' messages can be counted without a table-wide
-- SELECT policy; the result is still scoped to auth.uid().
-- ---------------------------------------------------------------------------
create or replace function public.get_dm_unread_counts()
returns table (connection_id uuid, unread_count int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, count(m.id)::int
  from public.connections c
  join public.direct_messages m
    on m.connection_id = c.id
   and m.sender_id <> (select auth.uid())
   and m.created_at > coalesce(
         case
           when c.requester_id = (select auth.uid()) then c.requester_last_read_at
           else c.receiver_last_read_at
         end,
         '-infinity'::timestamptz
       )
  where c.status = 'accepted'
    and (c.requester_id = (select auth.uid()) or c.receiver_id = (select auth.uid()))
    and not exists (
      select 1
      from public.user_blocks b
      where (b.blocker_id = c.requester_id and b.blocked_id = c.receiver_id)
         or (b.blocker_id = c.receiver_id and b.blocked_id = c.requester_id)
    )
  group by c.id;
$$;

revoke all on function public.get_dm_unread_counts() from public;
grant execute on function public.get_dm_unread_counts() to authenticated;
