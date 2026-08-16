import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { AuthForm } from "@/components/auth-form";
import { LocaleSwitcher } from "@/components/locale-switcher";

export default async function SignInPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto flex min-h-[100svh] max-w-6xl flex-col px-5 py-8 md:px-8">
      <div className="mb-10 flex items-center justify-between">
        <Link href="/" className="font-display text-2xl text-[var(--crust)]">
          FornoSlot
        </Link>
        <LocaleSwitcher locale={locale} />
      </div>
      <div className="flex flex-1 items-center justify-center pb-16">
        <AuthForm locale={locale} />
      </div>
    </main>
  );
}
