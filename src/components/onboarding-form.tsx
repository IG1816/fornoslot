"use client";

import { useActionState, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { createBakeryAction } from "@/lib/actions/bakery";
import type { ActionResult } from "@/lib/actions/auth";
import { slugify } from "@/lib/sanitize";

const initial: ActionResult = {};

export function OnboardingForm({ locale }: { locale: string }) {
  const t = useTranslations("onboarding");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [state, formAction, pending] = useActionState(
    createBakeryAction,
    initial,
  );

  const suggested = useMemo(() => slugify(name), [name]);

  return (
    <div className="surface mx-auto w-full max-w-lg p-6 md:p-8">
      <h1 className="font-display text-3xl text-[var(--crust)]">{t("title")}</h1>
      <p className="mt-2 text-[var(--walnut)]/75">{t("subtitle")}</p>

      <form action={formAction} className="mt-8 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="timezone" value="America/Sao_Paulo" />
        <input type="hidden" name="locale_default" value={locale === "en" ? "en" : "pt"} />

        <div className="field">
          <label htmlFor="name">{t("name")}</label>
          <input
            id="name"
            name="name"
            required
            minLength={2}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="slug">{t("slug")}</label>
          <input
            id="slug"
            name="slug"
            required
            pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
            value={slug || suggested}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
          <span className="text-xs text-[var(--walnut)]/65">{t("slugHint")}</span>
        </div>

        <div className="field">
          <label htmlFor="timezone">{t("timezone")}</label>
          <input
            id="timezone"
            value="America/Sao_Paulo"
            disabled
            className="opacity-80"
          />
        </div>

        {state.error && (
          <p className="text-sm text-[var(--ember)]" role="alert">
            {state.error === "slug_taken"
              ? t("errorSlug")
              : state.error === "invalid_bakery"
                ? t("errorInvalid")
                : t("errorGeneric")}
          </p>
        )}

        <button type="submit" className="btn btn-leaf w-full" disabled={pending}>
          {pending ? "…" : t("submit")}
        </button>
      </form>
    </div>
  );
}
