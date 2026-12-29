"use client";

import { useActionState, useState } from "react";

import { Card } from "@/components/ui/Card";
import { Field, inputStyles, describedBy } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { cn } from "@/lib/cn";
import type { EventPersonRole, EventStatus } from "@/types/database";

import { createEvent, updateEvent } from "./actions";
import { initialEventActionState } from "./state";

export type EventFormDefaults = {
  title: string;
  description: string;
  category_id: string;
  people: Record<EventPersonRole, string[]>;
  status: EventStatus;
  event_date: string;
  location_address: string;
  fidibo_url: string;
  price_in_person_toman: string;
  price_online_toman: string;
  recording_price_toman: string;
  price_in_person_usd: string;
  price_online_usd: string;
  recording_price_usd: string;
};

type Option = { id: string; label: string; meta?: string };

type PeopleField = {
  role: EventPersonRole;
  name: "speaker_ids" | "instructor_ids" | "facilitator_ids";
  label: string;
  hint: string;
};

const peopleFields: readonly PeopleField[] = [
  {
    role: "speaker",
    name: "speaker_ids",
    label: "سخنران‌ها",
    hint: "می‌توانید بیش از یک سخنران انتخاب کنید.",
  },
  {
    role: "instructor",
    name: "instructor_ids",
    label: "مدرس‌ها",
    hint: "می‌توانید بیش از یک مدرس انتخاب کنید.",
  },
  {
    role: "facilitator",
    name: "facilitator_ids",
    label: "تسهیلگرها",
    hint: "می‌توانید بیش از یک تسهیلگر انتخاب کنید.",
  },
];

/**
 * Multi-person picker backed by hidden inputs. The server action reads every
 * value with the same field name, so a role can hold any number of users.
 */
function RolePicker({
  name,
  label,
  hint,
  error,
  options,
  selected,
  onChange,
}: {
  name: PeopleField["name"];
  label: string;
  hint: string;
  error?: string;
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const inputId = `${name}_search`;
  const selectedSet = new Set(selected);
  const optionById = new Map(options.map((option) => [option.id, option]));
  const term = query.trim().toLowerCase();
  const matchesQuery = (option: Option) =>
    !term ||
    option.label.toLowerCase().includes(term) ||
    (option.meta ?? "").toLowerCase().includes(term);
  const available = options.filter(
    (option) => !selectedSet.has(option.id) && matchesQuery(option),
  );
  const onlySelectedMatches =
    available.length === 0 &&
    term.length > 0 &&
    options.some((option) => selectedSet.has(option.id) && matchesQuery(option));

  const add = (id: string) => {
    if (selectedSet.has(id)) return;
    onChange([...selected, id]);
    setQuery("");
  };

  const remove = (id: string) => {
    onChange(selected.filter((item) => item !== id));
  };

  return (
    <Field id={inputId} label={label} hint={hint} error={error}>
      {selected.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}

      <div className="rounded-xl border border-line bg-surface p-2">
        {selected.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5 pb-2">
            {selected.map((id) => {
              const option = optionById.get(id);
              const displayLabel = option?.label ?? "کاربر نامشخص";
              return (
                <li
                  key={id}
                  className="inline-flex max-w-full items-center gap-1 rounded-full bg-navy/8 py-1 ps-3 pe-1 text-xs font-medium text-navy"
                >
                  <span className="truncate">{displayLabel}</span>
                  <button
                    type="button"
                    onClick={() => remove(id)}
                    aria-label={`حذف ${displayLabel}`}
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-sm leading-none text-navy/70 transition-colors hover:bg-navy/10 hover:text-navy"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-1.5 pb-2 text-xs leading-6 text-ink-muted">
            هنوز کسی انتخاب نشده است.
          </p>
        )}

        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجو بین همه کاربران…"
          autoComplete="off"
          aria-describedby={describedBy(inputId, hint, error)}
          className={inputStyles}
        />

        <ul
          aria-label={`کاربران قابل انتخاب برای ${label}`}
          className="mt-2 max-h-40 space-y-0.5 overflow-y-auto"
        >
          {available.length > 0 ? (
            available.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => add(option.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-xs text-ink transition-colors hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-2 focus-visible:outline-navy/30"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-navy">
                      {option.label}
                    </span>
                    {option.meta ? (
                      <span className="block truncate text-[11px] text-ink-muted">
                        {option.meta}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-teal-strong">
                    افزودن
                  </span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-2.5 py-2 text-xs leading-6 text-ink-muted">
              {options.length === 0
                ? "هیچ کاربری ثبت نشده است."
                : onlySelectedMatches
                  ? "این کاربر قبلاً برای این نقش انتخاب شده است."
                  : term
                    ? "کاربری با این نام پیدا نشد."
                    : "همه کاربران برای این نقش انتخاب شده‌اند."}
            </li>
          )}
        </ul>
      </div>
    </Field>
  );
}

const tomanFields = [
  { key: "price_in_person_toman", label: "حضوری (تومان)" },
  { key: "price_online_toman", label: "آنلاین (تومان)" },
  { key: "recording_price_toman", label: "ضبط (تومان)" },
] as const;

const usdFields = [
  { key: "price_in_person_usd", label: "حضوری (دلار)" },
  { key: "price_online_usd", label: "آنلاین (دلار)" },
  { key: "recording_price_usd", label: "ضبط (دلار)" },
] as const;

export function EventForm({
  mode,
  defaults,
  categories,
  peopleOptions,
  eventId,
}: {
  mode: "create" | "edit";
  defaults: EventFormDefaults;
  categories: Option[];
  peopleOptions: Option[];
  eventId?: string;
}) {
  const action = mode === "create" ? createEvent : updateEvent;
  const [state, formAction] = useActionState(action, initialEventActionState);
  const [people, setPeople] = useState<Record<EventPersonRole, string[]>>(defaults.people);

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-bold text-navy">
        {mode === "create" ? "رویداد جدید" : "ویرایش رویداد"}
      </h2>

      <form action={formAction} className="mt-5 space-y-6">
        {mode === "edit" ? <input type="hidden" name="id" value={eventId} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="title" label="عنوان رویداد" error={state.errors?.title} className="sm:col-span-2">
            <input
              id="title"
              name="title"
              type="text"
              maxLength={160}
              defaultValue={defaults.title}
              placeholder="مثلاً آشنایی با روان‌شناسی شناختی"
              aria-invalid={state.errors?.title ? true : undefined}
              aria-describedby={describedBy("title", undefined, state.errors?.title)}
              className={inputStyles}
            />
          </Field>

          <Field id="category_id" label="دسته‌بندی" error={state.errors?.category_id}>
            <select
              id="category_id"
              name="category_id"
              defaultValue={defaults.category_id}
              className={cn(inputStyles, "appearance-none")}
            >
              <option value="">بدون دسته‌بندی</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </Field>

          <Field id="status" label="وضعیت رویداد">
            <select
              id="status"
              name="status"
              defaultValue={defaults.status}
              className={cn(inputStyles, "appearance-none")}
            >
              <option value="upcoming">آینده</option>
              <option value="live">در حال برگزاری</option>
              <option value="past">برگزارشده</option>
            </select>
          </Field>

          <Field
            id="event_date"
            label="تاریخ و ساعت"
            hint="به وقت تهران"
            error={state.errors?.event_date}
          >
            <input
              id="event_date"
              name="event_date"
              type="datetime-local"
              defaultValue={defaults.event_date}
              dir="ltr"
              aria-invalid={state.errors?.event_date ? true : undefined}
              aria-describedby={describedBy("event_date", "به وقت تهران", state.errors?.event_date)}
              className={cn(inputStyles, "text-start")}
            />
          </Field>

          <Field id="location_address" label="نشانی محل برگزاری" className="sm:col-span-2">
            <input
              id="location_address"
              name="location_address"
              type="text"
              maxLength={300}
              defaultValue={defaults.location_address}
              placeholder="برای رویداد فقط آنلاین، خالی بگذارید"
              className={inputStyles}
            />
          </Field>

          <Field
            id="fidibo_url"
            label="لینک خرید فیدیبو"
            hint="اختیاری؛ فقط https"
            error={state.errors?.fidibo_url}
            className="sm:col-span-2"
          >
            <input
              id="fidibo_url"
              name="fidibo_url"
              type="url"
              dir="ltr"
              defaultValue={defaults.fidibo_url}
              placeholder="https://fidibo.com/..."
              aria-invalid={state.errors?.fidibo_url ? true : undefined}
              aria-describedby={describedBy("fidibo_url", "اختیاری؛ فقط https", state.errors?.fidibo_url)}
              className={cn(inputStyles, "text-start")}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-bold text-navy">تیم رویداد</legend>
          <p className="mt-1 text-xs leading-6 text-ink-muted">
            هر رویداد می‌تواند چند سخنران، مدرس و تسهیلگر داشته باشد. فهرست شامل
            همه کاربران است و به نقش حساب کاربری آن‌ها محدود نمی‌شود.
          </p>

          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            {peopleFields.map((field) => (
              <RolePicker
                key={field.name}
                name={field.name}
                label={field.label}
                hint={field.hint}
                error={state.errors?.[field.name]}
                options={peopleOptions}
                selected={people[field.role]}
                onChange={(next) =>
                  setPeople((current) => ({ ...current, [field.role]: next }))
                }
              />
            ))}
          </div>
        </fieldset>

        <Field
          id="description"
          label="توضیحات رویداد"
          hint="متن ساده؛ هر خط همان‌طور که می‌نویسید نمایش داده می‌شود."
          error={state.errors?.description}
        >
          <textarea
            id="description"
            name="description"
            rows={6}
            maxLength={20000}
            defaultValue={defaults.description}
            className={cn(inputStyles, "min-h-32 resize-y leading-7")}
          />
        </Field>

        <fieldset>
          <legend className="text-sm font-bold text-navy">قیمت‌ها</legend>
          <p className="mt-1 text-xs leading-6 text-ink-muted">
            قیمت‌ها را به تومان وارد کنید (به‌صورت خودکار ذخیره می‌شود). قیمت دلاری
            اختیاری است و فقط برای کاربران خارج از ایران نمایش داده می‌شود.
          </p>

          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {tomanFields.map((field) => (
              <Field key={field.key} id={field.key} label={field.label} error={state.errors?.[field.key]}>
                <input
                  id={field.key}
                  name={field.key}
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  defaultValue={defaults[field.key]}
                  placeholder="0"
                  aria-invalid={state.errors?.[field.key] ? true : undefined}
                  aria-describedby={describedBy(field.key, undefined, state.errors?.[field.key])}
                  className={cn(inputStyles, "text-start")}
                />
              </Field>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {usdFields.map((field) => (
              <Field key={field.key} id={field.key} label={field.label} error={state.errors?.[field.key]}>
                <input
                  id={field.key}
                  name={field.key}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  defaultValue={defaults[field.key]}
                  placeholder="0.00"
                  aria-invalid={state.errors?.[field.key] ? true : undefined}
                  aria-describedby={describedBy(field.key, undefined, state.errors?.[field.key])}
                  className={cn(inputStyles, "text-start")}
                />
              </Field>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <SubmitButton pendingLabel="در حال ذخیره…">
            {mode === "create" ? "ساخت رویداد" : "ذخیره تغییرات"}
          </SubmitButton>

          <p
            role="status"
            aria-live="polite"
            className={cn(
              "text-xs leading-6",
              state.ok ? "text-verified-strong" : "text-accent-strong",
            )}
          >
            {state.message ?? ""}
          </p>
        </div>
      </form>
    </Card>
  );
}
