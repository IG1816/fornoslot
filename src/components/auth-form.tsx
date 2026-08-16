"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { signInAction, signUpAction, type ActionResult } from "@/lib/actions/auth";

const initial: ActionResult = {};

export function AuthForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const action = mode === "signin" ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <div className="surface mx-auto w-full max-w-md p-6 md:p-8">
      <h1 className="font-display text-3xl text-[var(--crust)]">{t("title")}</h1>
      <p className="mt-2 text-[var(--walnut)]/75">{t("subtitle")}</p>

      <form action={formAction} className="mt-8 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <div className="field">
          <label htmlFor="email">{t("email")}</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">{t("password")}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            minLength={8}
            required
          />
        </div>

        {state.error && (
          <p className="text-sm text-[var(--ember)]" role="alert">
            {state.error === "invalid_credentials"
              ? t("errorInvalid")
              : state.error === "signin_failed"
                ? t("errorSignIn")
                : t("errorSignUp")}
          </p>
        )}
        {state.success && mode === "signup" && (
          <p className="text-sm text-[var(--leaf)]" role="status">
            {t("successSignUp")}
          </p>
        )}

        <button type="submit" className="btn btn-leaf w-full" disabled={pending}>
          {pending
            ? "…"
            : mode === "signin"
              ? t("signIn")
              : t("signUp")}
        </button>
      </form>

      <button
        type="button"
        className="mt-5 text-sm font-semibold text-[var(--caramel-deep)] underline-offset-2 hover:underline"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
      >
        {mode === "signin" ? t("switchToSignUp") : t("switchToSignIn")}
      </button>
    </div>
  );
}
