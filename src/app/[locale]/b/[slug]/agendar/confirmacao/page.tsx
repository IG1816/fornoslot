import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatInTimeZone } from "date-fns-tz";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { createClient } from "@/lib/supabase/server";
import type { BookingStatus } from "@/lib/database.types";

function statusLabel(
  status: string,
  labels: Record<BookingStatus, string>,
) {
  return labels[(status as BookingStatus) in labels ? (status as BookingStatus) : "pending"];
}

export default async function BookingConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const { locale, slug } = await params;
  const { id } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const tp = await getTranslations("panel");
  const tn = await getTranslations("nav");

  const supabase = await createClient();
  let summary: {
    bakery_name: string;
    customer_name: string;
    slot_start: string;
    slot_end: string;
    status: string;
    notes: string;
    timezone: string;
  } | null = null;

  if (id) {
    const { data } = await supabase.rpc("get_booking_summary", {
      p_booking_id: id,
    });
    summary = data?.[0] ?? null;
  }

  return (
    <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col px-5 py-8 md:py-10">
      <header className="mb-8 flex items-center justify-between gap-3">
        <Link href="/" className="font-display text-2xl text-[var(--crust)]">
          {tn("brand")}
        </Link>
        <LocaleSwitcher locale={locale} />
      </header>

      <div className="surface p-6 md:p-8">
        <h1 className="font-display text-3xl text-[var(--crust)]">
          {t("confirmTitle")}
        </h1>
        <p className="mt-3 text-[var(--walnut)]/80">{t("confirmSub")}</p>

        <dl className="mt-8 space-y-4 text-sm">
          <div>
            <dt className="font-semibold text-[var(--walnut)]">
              {t("confirmBakery")}
            </dt>
            <dd className="mt-1 text-[var(--crust)]">
              {summary?.bakery_name ?? slug}
            </dd>
          </div>
          {summary ? (
            <>
              <div>
                <dt className="font-semibold text-[var(--walnut)]">
                  {t("name")}
                </dt>
                <dd className="mt-1 text-[var(--crust)]">
                  {summary.customer_name}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--walnut)]">
                  {t("confirmWhen")}
                </dt>
                <dd className="mt-1 text-[var(--crust)]">
                  {formatInTimeZone(
                    summary.slot_start,
                    summary.timezone,
                    "dd/MM/yyyy HH:mm",
                  )}{" "}
                  –{" "}
                  {formatInTimeZone(
                    summary.slot_end,
                    summary.timezone,
                    "HH:mm",
                  )}
                </dd>
              </div>
              {summary.notes ? (
                <div>
                  <dt className="font-semibold text-[var(--walnut)]">
                    {t("notes")}
                  </dt>
                  <dd className="mt-1 text-[var(--crust)]">{summary.notes}</dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold text-[var(--walnut)]">
                  {t("confirmStatus")}
                </dt>
                <dd className="mt-1 text-[var(--leaf)]">
                  {statusLabel(summary.status, {
                    pending: tp("statusPending"),
                    confirmed: tp("statusConfirmed"),
                    cancelled: tp("statusCancelled"),
                    completed: tp("statusCompleted"),
                  })}
                </dd>
              </div>
            </>
          ) : (
            <div>
              <dt className="font-semibold text-[var(--walnut)]">
                {t("confirmStatus")}
              </dt>
              <dd className="mt-1 text-[var(--leaf)]">{tp("statusPending")}</dd>
            </div>
          )}
        </dl>

        <Link href="/" className="btn btn-leaf mt-8">
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}
