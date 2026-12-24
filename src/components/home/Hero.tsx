/**
 * Hero de la home: foto de Cayo Arena, titular, CTAs y estadísticas.
 */
import Image from "next/image";
import Link from "next/link";

import { HeroCarousel } from "@/components/home/HeroCarousel";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types";

type Props = {
  locale: Locale;
  dict: Dictionary;
  stats: { tours: number };
};

export function Hero({ locale, dict, stats }: Props) {
  const base = `/${locale}`;

  const es = locale === "es";

  const heroSlides = es
    ? [
        { src: "/img/hero/hero-1.jpg", alt: "Cayo Arena, Paradise Island", caption: "Paradise Island (Cayo Arena): aguas cristalinas y arena blanca" },
        { src: "/img/hero/hero-2.jpg", alt: "Cascadas de Damajagua", caption: "Cascadas de Damajagua: aventura y naturaleza" },
        { src: "/img/hero/hero-3.jpg", alt: "Aventura en ATV", caption: "Aventura en ATV: senderos de montaña y campo" },
        { src: "/img/hero/hero-4.jpg", alt: "City Tour Puerto Plata", caption: "City Tour Puerto Plata: historia y cultura" },
        { src: "/img/hero/hero-5.jpg", alt: "Monkey Jungle", caption: "Monkey Jungle: encuentro con monos ardilla" },
      ]
    : [
        { src: "/img/hero/hero-1.jpg", alt: "Cayo Arena, Paradise Island", caption: "Paradise Island (Cayo Arena): crystal clear water and white sand" },
        { src: "/img/hero/hero-2.jpg", alt: "Damajagua Waterfalls", caption: "Damajagua Waterfalls: canyon trails and natural pools" },
        { src: "/img/hero/hero-3.jpg", alt: "ATV Adventure", caption: "ATV Adventure: mountain trails and countryside" },
        { src: "/img/hero/hero-4.jpg", alt: "Puerto Plata City Tour", caption: "Puerto Plata City Tour: history and culture" },
        { src: "/img/hero/hero-5.jpg", alt: "Monkey Jungle", caption: "Monkey Jungle: squirrel monkey sanctuary" },
      ];

  return (
    <section className="relative overflow-hidden bg-ocean-950 text-white">
      <HeroCarousel slides={heroSlides} locale={locale} intervalMs={6000} />

      <div className="container-site relative flex min-h-[440px] flex-col items-center justify-center gap-y-4 py-8 text-center sm:min-h-[520px] sm:gap-y-5 sm:py-10 lg:py-12 [@media(max-height:760px)]:min-h-0 [@media(max-height:760px)]:gap-y-3 [@media(max-height:760px)]:pt-4 [@media(max-height:760px)]:pb-32">
        <div
          className="mx-auto w-fit rounded-3xl bg-white/95 px-5 py-3 shadow-2xl backdrop-blur will-change-transform md:px-7 md:py-4"
          id="hero-logo"
        >
          <Image
            src="/img/logo.png"
            alt={dict.meta.siteName}
            width={440}
            height={480}
            className="h-20 w-auto object-contain sm:h-28 md:h-32 [@media(max-height:760px)]:h-20"
            priority
          />
        </div>
        <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] backdrop-blur">
          {dict.hero.badge}
        </p>
        <h1 className="max-w-3xl font-display text-3xl font-bold tracking-tight leading-tight sm:text-4xl lg:text-5xl [@media(max-height:760px)]:text-[1.75rem]">
          {dict.hero.title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg [@media(max-height:760px)]:text-sm">
          {dict.hero.subtitle}
        </p>

        <div className="flex flex-wrap justify-center gap-3 [@media(max-height:760px)]:mt-1">
          <Link
            href={`${base}/tours`}
            className="inline-flex h-12 items-center rounded-xl bg-coral-700 px-7 font-display text-base font-bold text-white shadow-sm transition hover:bg-coral-800"
          >
            {dict.hero.ctaPrimary}
          </Link>
          <Link
            href={`${base}/transfers`}
            className="inline-flex h-12 items-center rounded-xl border border-white/40 bg-white/10 px-7 font-display text-base font-semibold text-white backdrop-blur transition hover:bg-white/20 max-[380px]:hidden"
          >
            {dict.hero.ctaSecondary}
          </Link>
        </div>

        <dl className="grid w-full max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4 [@media(max-height:760px)]:hidden">
          {[
            { value: String(stats.tours), label: dict.hero.statTours },
            { value: "2", label: dict.hero.statYears },
            { value: "5", label: dict.hero.statGuests },
            { value: "100%", label: dict.hero.statRating },
          ].map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-2xl font-bold sm:text-3xl">{s.value}</dd>
              <dd className="mt-1 text-xs text-white/70">{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
