import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BookingForm } from "@/components/booking-form";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { createClient } from "@/lib/supabase/server";
import { buildOpenSlots, groupSlotsByDate } from "@/lib/slots";

export default async function PublicBookingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const tn = await getTranslations("nav");

  const supabase = await createClient();
  const { data: bakery } = await supabase
    .from("bakeries")
    .select("id, name, slug, timezone")
    .eq("slug", slug)
    .maybeSingle();

  if (!bakery) {
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col px-5 py-8">
        <Link href="/" className="font-display text-2xl text-[var(--crust)]">
          {tn("brand")}
        </Link>
        <p className="mt-16 text-[var(--walnut)]">{t("notFound")}</p>
      </main>
    );
  }

  const { data: rules } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("bakery_id", bakery.id);

  const from = new Date();
  const to = new Date(from.getTime() + 14 * 24 * 3600_000);

  const { data: occupancyRows } = await supabase.rpc("get_slot_occupancy", {
    p_bakery_slug: bakery.slug,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });

  const occupancy = new Map<string, number>();
  for (const row of occupancyRows ?? []) {
    occupancy.set(new Date(row.slot_start).toISOString(), row.booked);
  }

  const slots = buildOpenSlots({
    rules: rules ?? [],
    occupancy,
    timeZone: bakery.timezone,
    daysAhead: 14,
  });
  const grouped = groupSlotsByDate(slots, bakery.timezone);

  return (
    <main className="mx-auto min-h-[100svh] max-w-xl px-5 py-8 md:py-10">
      <header className="mb-8 flex items-center justify-between gap-3">
        <Link href="/" className="font-display text-2xl text-[var(--crust)]">
          {tn("brand")}
        </Link>
        <LocaleSwitcher locale={locale} />
      </header>

      <h1 className="font-display text-3xl text-[var(--crust)] md:text-4xl">
        {t("title")}
      </h1>

      <div className="mt-8">
        <BookingForm
          locale={locale}
          bakerySlug={bakery.slug}
          bakeryName={bakery.name}
          grouped={grouped}
        />
      </div>
    </main>
  );
}
