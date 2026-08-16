import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader({ locale }: { locale: string }) {
  const t = await getTranslations("nav");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <Link
          href="/"
          className="font-display text-2xl tracking-tight text-[var(--paper)] md:text-[1.75rem]"
        >
          {t("brand")}
        </Link>
        <div className="flex items-center gap-2 md:gap-3">
          <LocaleSwitcher locale={locale} light />
          {user ? (
            <Link href="/painel" className="btn btn-secondary text-sm">
              {t("panel")}
            </Link>
          ) : (
            <Link href="/entrar" className="btn btn-secondary text-sm">
              {t("signIn")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
