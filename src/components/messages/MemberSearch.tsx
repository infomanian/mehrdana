"use client";

import { useEffect, useState } from "react";

import { searchMembers, type MemberSearchItem } from "@/app/messages/actions";
import { ConnectButton } from "@/components/events/ConnectButton";
import { Avatar } from "@/components/ui/Avatar";
import { inputStyles } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Messengers start with a name search: find a member, send a friend request and
 * the private chat opens once they accept.
 */
export function MemberSearch() {
  const [term, setTerm] = useState("");
  const [members, setMembers] = useState<MemberSearchItem[]>([]);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setBusy(true);
      const result = await searchMembers(term);
      if (cancelled) return;
      setBusy(false);
      setFailed(Boolean(result.error));
      setMembers(result.members);
    }, term ? SEARCH_DEBOUNCE_MS : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  return (
    <div>
      <label htmlFor="member-search" className="sr-only">
        جست‌وجوی کاربران
      </label>
      <input
        id="member-search"
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="جست‌وجوی نام کاربر…"
        className={cn(inputStyles, "text-sm")}
      />

      <p className="mt-2 text-[11px] leading-5 text-ink-muted">
        {term ? "نتایج جست‌وجو" : "اعضای تازه‌وارد"}
      </p>

      {failed ? (
        <p className="mt-2 rounded-xl bg-canvas px-3 py-2 text-xs leading-6 text-ink-muted">
          جست‌وجو انجام نشد. دوباره تلاش کنید.
        </p>
      ) : busy && members.length === 0 ? (
        <p className="mt-2 px-1 text-xs text-ink-muted">در حال جست‌وجو…</p>
      ) : members.length === 0 ? (
        <p className="mt-2 rounded-xl bg-canvas px-3 py-2 text-xs leading-6 text-ink-muted">
          کاربری با این نام پیدا نشد.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-2.5 py-2.5">
              <Avatar
                src={member.avatar_url}
                name={member.full_name}
                className="size-9 shrink-0 text-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-navy">
                  {member.full_name ?? "عضو مهر دانا"}
                </p>
                {member.profession ? (
                  <p className="truncate text-[11px] text-ink-muted">{member.profession}</p>
                ) : null}
              </div>
              <div className="shrink-0">
                <ConnectButton attendeeId={member.id} state={member.state} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
