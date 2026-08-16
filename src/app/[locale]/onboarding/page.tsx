import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { OnboardingForm } from "@/components/onboarding-form";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { createClient } from "@/lib/supabase/server";

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/entrar`);

  const { data: membership } = await supabase
    .from("bakery_members")
    .select("bakery_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membership) redirect(`/${locale}/painel`);

  return (
    <main className="mx-auto flex min-h-[100svh] max-w-6xl flex-col px-5 py-8 md:px-8">
      <div className="mb-10 flex items-center justify-between">
        <Link href="/" className="font-display text-2xl text-[var(--crust)]">
          FornoSlot
        </Link>
        <LocaleSwitcher locale={locale} />
      </div>
      <div className="flex flex-1 items-center justify-center pb-16">
        <OnboardingForm locale={locale} />
      </div>
    </main>
  );
}
