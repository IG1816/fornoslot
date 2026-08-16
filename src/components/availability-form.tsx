"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { saveAvailabilityAction } from "@/lib/actions/bakery";
import type { ActionResult } from "@/lib/actions/auth";

const initial: ActionResult = {};

export function AvailabilityForm({
  bakeryId,
  locale,
}: {
  bakeryId: string;
  locale: string;
}) {
  const t = useTranslations("panel");
  const [state, formAction, pending] = useActionState(
    saveAvailabilityAction,
    initial,
  );

  return (
    <form action={formAction} className="surface mt-6 grid gap-4 p-5 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="bakeryId" value={bakeryId} />

      <div className="field">
        <label htmlFor="weekday">{t("weekday")}</label>
        <select id="weekday" name="weekday" defaultValue="1" required>
          {Array.from({ length: 7 }, (_, i) => (
            <option key={i} value={i}>
              {t(`weekdays.${i}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="slot_minutes">{t("slotMinutes")}</label>
        <select id="slot_minutes" name="slot_minutes" defaultValue="30" required>
          {[15, 30, 45, 60].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="start_time">{t("start")}</label>
        <input
          id="start_time"
          name="start_time"
          type="time"
          defaultValue="08:00"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="end_time">{t("end")}</label>
        <input
          id="end_time"
          name="end_time"
          type="time"
          defaultValue="12:00"
          required
        />
      </div>

      <div className="field md:col-span-2">
        <label htmlFor="capacity">{t("capacity")}</label>
        <input
          id="capacity"
          name="capacity"
          type="number"
          min={1}
          max={50}
          defaultValue={3}
          required
        />
      </div>

      {state.error && (
        <p className="text-sm text-[var(--ember)] md:col-span-2" role="alert">
          {t("errorSave")}
        </p>
      )}
      {state.success && (
        <p className="text-sm text-[var(--leaf)] md:col-span-2" role="status">
          {t("saved")}
        </p>
      )}

      <button
        type="submit"
        className="btn btn-leaf md:col-span-2"
        disabled={pending}
      >
        {pending ? "…" : t("addRule")}
      </button>
    </form>
  );
}
