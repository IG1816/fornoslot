"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { deleteAvailabilityAction } from "@/lib/actions/bakery";

export function DeleteRuleButton({
  ruleId,
  locale,
}: {
  ruleId: string;
  locale: string;
}) {
  const t = useTranslations("panel");
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="text-sm font-semibold text-[var(--ember)] underline-offset-2 hover:underline"
      disabled={pending}
      onClick={() => {
        startTransition(() => {
          void deleteAvailabilityAction(ruleId, locale);
        });
      }}
    >
      {t("delete")}
    </button>
  );
}
