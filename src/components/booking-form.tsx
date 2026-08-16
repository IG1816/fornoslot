"use client";

import { useActionState, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { format, parseISO } from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import {
  createBookingAction,
  type BookingActionResult,
} from "@/lib/actions/booking";
import type { OpenSlot } from "@/lib/slots";

const initial: BookingActionResult = {};

export function BookingForm({
  locale,
  bakerySlug,
  bakeryName,
  grouped,
}: {
  locale: string;
  bakerySlug: string;
  bakeryName: string;
  grouped: { date: string; slots: OpenSlot[] }[];
}) {
  const t = useTranslations("booking");
  const [date, setDate] = useState(grouped[0]?.date ?? "");
  const daySlots = useMemo(
    () => grouped.find((g) => g.date === date)?.slots ?? [],
    [grouped, date],
  );
  const [slotStart, setSlotStart] = useState(daySlots[0]?.startIso ?? "");
  const selected = daySlots.find((s) => s.startIso === slotStart) ?? daySlots[0];
  const [state, formAction, pending] = useActionState(
    createBookingAction,
    initial,
  );
  const dfLocale = locale === "en" ? enUS : ptBR;

  if (grouped.length === 0) {
    return (
      <p className="surface p-6 text-[var(--walnut)]/80">{t("noSlots")}</p>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="bakerySlug" value={bakerySlug} />
      <input type="hidden" name="slotStart" value={selected?.startIso ?? ""} />
      <input type="hidden" name="slotEnd" value={selected?.endIso ?? ""} />
      {/* honeypot */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
        aria-hidden="true"
      />

      <div className="surface p-5 md:p-6">
        <p className="font-display text-xl text-[var(--crust)]">{bakeryName}</p>
        <p className="mt-1 text-sm text-[var(--walnut)]/70">{t("subtitle")}</p>

        <div className="mt-6 field">
          <label htmlFor="day">{t("pickDay")}</label>
          <select
            id="day"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              const next = grouped.find((g) => g.date === e.target.value);
              setSlotStart(next?.slots[0]?.startIso ?? "");
            }}
          >
            {grouped.map((g) => (
              <option key={g.date} value={g.date}>
                {format(parseISO(g.date), "EEEE, d MMM", { locale: dfLocale })}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold text-[var(--walnut)]">
            {t("pickSlot")}
          </legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {daySlots.map((slot) => {
              const active = selected?.startIso === slot.startIso;
              return (
                <button
                  key={slot.startIso}
                  type="button"
                  onClick={() => setSlotStart(slot.startIso)}
                  className={`min-h-12 rounded-xl border px-2 py-2 text-sm font-semibold transition ${
                    active
                      ? "border-[var(--leaf)] bg-[var(--leaf)] text-[var(--paper)]"
                      : "border-[var(--line)] bg-[var(--paper)] text-[var(--crust)]"
                  }`}
                  aria-pressed={active}
                >
                  {slot.label}
                  <span className="mt-0.5 block text-[0.65rem] font-medium opacity-80">
                    {t("remaining", { count: slot.remaining })}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="surface space-y-4 p-5 md:p-6">
        <div className="field">
          <label htmlFor="customerName">{t("name")}</label>
          <input id="customerName" name="customerName" required minLength={2} />
        </div>
        <div className="field">
          <label htmlFor="customerPhone">{t("phone")}</label>
          <input
            id="customerPhone"
            name="customerPhone"
            type="tel"
            required
            minLength={8}
            inputMode="tel"
          />
        </div>
        <div className="field">
          <label htmlFor="customerEmail">{t("email")}</label>
          <input id="customerEmail" name="customerEmail" type="email" />
        </div>
        <div className="field">
          <label htmlFor="notes">{t("notes")}</label>
          <textarea
            id="notes"
            name="notes"
            maxLength={1000}
            placeholder={t("notesPlaceholder")}
            required
          />
        </div>

        {state.error && (
          <p className="text-sm text-[var(--ember)]" role="alert">
            {state.error === "slot_full"
              ? t("errorFull")
              : state.error === "slot_unavailable"
                ? t("errorUnavailable")
                : state.error === "slot_past"
                  ? t("errorPast")
                  : state.error === "rate_limited"
                    ? t("errorRate")
                    : state.error === "invalid_form"
                      ? t("errorInvalid")
                      : t("errorGeneric")}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={pending || !selected}
        >
          {pending ? "…" : t("submit")}
        </button>
      </div>
    </form>
  );
}
