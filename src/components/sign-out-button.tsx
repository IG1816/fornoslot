"use client";

import { useTranslations } from "next-intl";
import { signOutAction } from "@/lib/actions/auth";

export function SignOutButton({ locale }: { locale: string }) {
  const t = useTranslations("nav");
  return (
    <button
      type="button"
      className="btn btn-ghost text-sm"
      onClick={() => void signOutAction(locale)}
    >
      {t("signOut")}
    </button>
  );
}
