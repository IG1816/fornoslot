import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  const tn = await getTranslations("nav");

  return (
    <main>
      <section className="relative min-h-[100svh] overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=2400&q=80"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(31,20,14,0.78) 0%, rgba(31,20,14,0.55) 48%, rgba(31,20,14,0.28) 100%)",
          }}
        />
        <SiteHeader locale={locale} />
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 md:justify-center md:px-8 md:pb-24">
          <p className="hero-motion font-display text-5xl leading-none text-[var(--paper)] md:text-7xl lg:text-8xl">
            {tn("brand")}
          </p>
          <h1 className="hero-motion-delay mt-5 max-w-xl font-display text-3xl leading-tight text-[var(--paper)] md:text-4xl">
            {t("headline")}
          </h1>
          <p className="hero-motion-delay mt-4 max-w-md text-base text-[rgba(255,249,242,0.88)] md:text-lg">
            {t("sub")}
          </p>
          <div className="hero-motion-delay mt-8 flex flex-wrap gap-3">
            <Link href="/b/demo/agendar" className="btn btn-primary">
              {t("ctaDemo")}
            </Link>
            <Link href="/entrar" className="btn btn-secondary">
              {t("ctaSignIn")}
            </Link>
          </div>
        </div>
      </section>

      <section className="section-fade mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <h2 className="font-display text-3xl text-[var(--crust)] md:text-4xl">
          {t("howTitle")}
        </h2>
        <p className="mt-3 max-w-xl text-[var(--walnut)]/80">{t("howSub")}</p>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {[
            [t("step1Title"), t("step1Body")],
            [t("step2Title"), t("step2Body")],
            [t("step3Title"), t("step3Body")],
          ].map(([title, body], i) => (
            <li key={title} className="border-t border-[var(--line)] pt-5">
              <span className="font-display text-sm text-[var(--caramel)]">
                0{i + 1}
              </span>
              <h3 className="mt-2 font-display text-2xl text-[var(--crust)]">
                {title}
              </h3>
              <p className="mt-2 text-[var(--walnut)]/80">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_70%,transparent)]">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2 md:px-8 md:py-24">
          <div>
            <h2 className="font-display text-3xl text-[var(--crust)]">
              {t("forBakeriesTitle")}
            </h2>
            <p className="mt-3 text-[var(--walnut)]/80">{t("forBakeriesBody")}</p>
          </div>
          <div>
            <h2 className="font-display text-3xl text-[var(--crust)]">
              {t("forCustomersTitle")}
            </h2>
            <p className="mt-3 text-[var(--walnut)]/80">{t("forCustomersBody")}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="relative overflow-hidden rounded-[1.5rem] bg-[var(--walnut)] px-6 py-14 text-[var(--paper)] md:px-12">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(600px 280px at 80% 20%, rgba(184,107,42,0.45), transparent 70%)",
            }}
          />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-4xl">{t("finalTitle")}</h2>
            <p className="mt-3 max-w-lg text-[rgba(255,249,242,0.82)]">
              {t("finalBody")}
            </p>
            <Link href="/entrar" className="btn btn-primary mt-8">
              {t("finalCta")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
