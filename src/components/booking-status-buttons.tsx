"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { updateBookingStatusAction } from "@/lib/actions/bakery";
import type { BookingStatus } from "@/lib/database.types";

export function BookingStatusButtons({
  bookingId,
  status,
  locale,
}: {
  bookingId: string;
  status: BookingStatus;
  locale: string;
}) {
  const t = useTranslations("panel");
  const [pending, startTransition] = useTransition();

  function update(next: BookingStatus) {
    const fd = new FormData();
    fd.set("locale", locale);
    fd.set("bookingId", bookingId);
    fd.set("status", next);
    startTransition(() => {
      void updateBookingStatusAction({}, fd);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "pending" && (
        <button
          type="button"
          className="btn btn-leaf text-sm"
          disabled={pending}
          onClick={() => update("confirmed")}
        >
          {t("confirm")}
        </button>
      )}
      {(status === "pending" || status === "confirmed") && (
        <button
          type="button"
          className="btn btn-ghost text-sm"
          disabled={pending}
          onClick={() => update("cancelled")}
        >
          {t("cancel")}
        </button>
      )}
      {status === "confirmed" && (
        <button
          type="button"
          className="btn btn-primary text-sm"
          disabled={pending}
          onClick={() => update("completed")}
        >
          {t("complete")}
        </button>
      )}
    </div>
  );
}
