"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

export function LocaleSwitcher({
  locale,
  light = false,
}: {
  locale: string;
  light?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Language">
      {routing.locales.map((loc) => {
        const active = loc === locale;
        return (
          <button
            key={loc}
            type="button"
            onClick={() => router.replace(pathname, { locale: loc as Locale })}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide transition ${
              active
                ? light
                  ? "bg-[var(--paper)] text-[var(--crust)]"
                  : "bg-[var(--crust)] text-[var(--paper)]"
                : light
                  ? "text-[rgba(255,249,242,0.75)] hover:text-[var(--paper)]"
                  : "text-[var(--walnut)]/70 hover:text-[var(--crust)]"
            }`}
            aria-pressed={active}
          >
            {loc}
          </button>
        );
      })}
    </div>
  );
}
