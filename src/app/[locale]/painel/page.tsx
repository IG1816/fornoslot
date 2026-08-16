import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatInTimeZone } from "date-fns-tz";
import { Link } from "@/i18n/navigation";
import { AvailabilityForm } from "@/components/availability-form";
import { BookingStatusButtons } from "@/components/booking-status-buttons";
import { DeleteRuleButton } from "@/components/delete-rule-button";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SignOutButton } from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/server";
import type { BookingStatus } from "@/lib/database.types";

function statusLabel(
  t: Awaited<ReturnType<typeof getTranslations>>,
  status: BookingStatus,
) {
  switch (status) {
    case "pending":
      return t("statusPending");
    case "confirmed":
      return t("statusConfirmed");
    case "cancelled":
      return t("statusCancelled");
    case "completed":
      return t("statusCompleted");
  }
}

export default async function PanelPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("panel");
  const tn = await getTranslations("nav");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/entrar`);

  const { data: membership } = await supabase
    .from("bakery_members")
    .select("bakery_id, role")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership) redirect(`/${locale}/onboarding`);

  const { data: bakery } = await supabase
    .from("bakeries")
    .select("*")
    .eq("id", membership.bakery_id)
    .single();

  if (!bakery) redirect(`/${locale}/onboarding`);

  const { data: rules } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("bakery_id", bakery.id)
    .order("weekday")
    .order("start_time");

  const now = new Date();
  const dayStart = formatInTimeZone(now, bakery.timezone, "yyyy-MM-dd");
  const fromMs = now.getTime() - 12 * 3600_000;
  const toMs = now.getTime() + 14 * 24 * 3600_000;
  const fromIso = new Date(fromMs).toISOString();
  const toIso = new Date(toMs).toISOString();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .eq("bakery_id", bakery.id)
    .gte("slot_start", fromIso)
    .lt("slot_start", toIso)
    .order("slot_start", { ascending: true });

  const todayBookings =
    bookings?.filter(
      (b) =>
        formatInTimeZone(b.slot_start, bakery.timezone, "yyyy-MM-dd") ===
        dayStart,
    ) ?? [];
  const upcomingBookings =
    bookings?.filter(
      (b) =>
        formatInTimeZone(b.slot_start, bakery.timezone, "yyyy-MM-dd") >
        dayStart,
    ) ?? [];

  const publicPath = `/${locale}/b/${bakery.slug}/agendar`;

  return (
    <main className="mx-auto min-h-[100svh] max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/" className="font-display text-2xl text-[var(--crust)]">
            {tn("brand")}
          </Link>
          <p className="mt-1 text-sm text-[var(--walnut)]/70">
            {t("welcome", { name: bakery.name })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} />
          <SignOutButton locale={locale} />
        </div>
      </header>

      <section className="surface mt-8 p-5 md:p-6">
        <h1 className="font-display text-3xl text-[var(--crust)]">{t("title")}</h1>
        <p className="mt-4 text-sm font-semibold text-[var(--walnut)]">
          {t("publicLink")}
        </p>
        <Link
          href={`/b/${bakery.slug}/agendar`}
          className="mt-1 inline-block break-all text-[var(--caramel-deep)] underline-offset-2 hover:underline"
        >
          {publicPath}
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl text-[var(--crust)] md:text-3xl">
          {t("availabilityTitle")}
        </h2>
        <p className="mt-2 text-[var(--walnut)]/75">{t("availabilitySub")}</p>

        {rules && rules.length > 0 ? (
          <ul className="mt-6 space-y-3">
            {rules.map((rule) => (
              <li
                key={rule.id}
                className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="text-sm text-[var(--walnut)]">
                  <span className="font-semibold text-[var(--crust)]">
                    {t(`weekdays.${rule.weekday}`)}
                  </span>
                  {" · "}
                  {rule.start_time.slice(0, 5)}–{rule.end_time.slice(0, 5)}
                  {" · "}
                  {rule.slot_minutes}min
                  {" · "}
                  cap {rule.capacity}
                </div>
                <DeleteRuleButton ruleId={rule.id} locale={locale} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-[var(--walnut)]/70">{t("noRules")}</p>
        )}

        <AvailabilityForm bakeryId={bakery.id} locale={locale} />
      </section>

      <section className="mt-14 pb-16">
        <h2 className="font-display text-2xl text-[var(--crust)] md:text-3xl">
          {t("bookingsTitle")}
        </h2>
        <p className="mt-2 text-[var(--walnut)]/75">{t("bookingsSub")}</p>

        <BookingList
          title={t("today")}
          empty={t("emptyBookings")}
          bookings={todayBookings}
          timezone={bakery.timezone}
          locale={locale}
          t={t}
        />
        <BookingList
          title={t("upcoming")}
          empty={t("emptyBookings")}
          bookings={upcomingBookings}
          timezone={bakery.timezone}
          locale={locale}
          t={t}
        />
      </section>
    </main>
  );
}

function BookingList({
  title,
  empty,
  bookings,
  timezone,
  locale,
  t,
}: {
  title: string;
  empty: string;
  bookings: {
    id: string;
    customer_name: string;
    customer_phone: string;
    notes: string;
    status: BookingStatus;
    slot_start: string;
    slot_end: string;
  }[];
  timezone: string;
  locale: string;
  t: Awaited<ReturnType<typeof getTranslations>>;
}) {
  return (
    <div className="mt-8">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--caramel-deep)]">
        {title}
      </h3>
      {bookings.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--walnut)]/65">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {bookings.map((b) => (
            <li key={b.id} className="surface p-4 md:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[var(--crust)]">
                    {b.customer_name}
                  </p>
                  <p className="text-sm text-[var(--walnut)]/80">
                    {b.customer_phone}
                  </p>
                  <p className="mt-2 text-sm text-[var(--walnut)]">
                    {formatInTimeZone(
                      b.slot_start,
                      timezone,
                      "dd/MM/yyyy HH:mm",
                    )}{" "}
                    – {formatInTimeZone(b.slot_end, timezone, "HH:mm")}
                  </p>
                  {b.notes ? (
                    <p className="mt-2 text-sm text-[var(--walnut)]/85">
                      {b.notes}
                    </p>
                  ) : null}
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--leaf)]">
                    {statusLabel(t, b.status)}
                  </p>
                </div>
                <BookingStatusButtons
                  bookingId={b.id}
                  status={b.status}
                  locale={locale}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
