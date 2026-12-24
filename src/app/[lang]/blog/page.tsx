/**
 * Blog público: hub editorial con filtros por categoría, tiempo de lectura y vista previa TL;DR.
 */
import { Clock, Compass } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SectionHeading } from "@/components/ui/SectionHeading";
import { listPublishedArticles } from "@/lib/db/articles";
import { isLocale } from "@/lib/i18n";
import type { Locale } from "@/types";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ cat?: string }>;
};

const CATEGORIES: Record<string, { en: string; es: string }> = {
  all: { en: "All guides", es: "Todas las guías" },
  "cruise-ports": { en: "Cruise ports", es: "Puertos de cruceros" },
  attractions: { en: "Attractions", es: "Atracciones" },
  planning: { en: "Planning", es: "Planificación" },
  transfers: { en: "Transfers", es: "Traslados" },
  guides: { en: "Local guides", es: "Guías locales" },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const es = lang === "es";
  const title = es ? "Guías de viaje en Puerto Plata" : "Puerto Plata Travel Guides & Tips";
  const description = es
    ? "Guías prácticas para visitar Puerto Plata, Amber Cove, Taino Bay y las Cascadas de Damajagua con consejos locales de horario, ropa y traslados."
    : "Practical local guides for Puerto Plata, Amber Cove, Taino Bay, and the Damajagua Waterfalls with timing, packing, and private tour tips.";
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/blog`,
      languages: { es: "/es/blog", en: "/en/blog", "x-default": "/en/blog" },
    },
  };
}

export default async function BlogPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const es = locale === "es";
  const { cat } = await searchParams;

  const articles = await listPublishedArticles(locale);
  const activeCat = cat && cat in CATEGORIES ? cat : "all";
  const visible =
    activeCat === "all"
      ? articles
      : articles.filter((a) => (a.category || "guides") === activeCat);

  const presentCats = new Set(articles.map((a) => a.category || "guides"));
  const filterKeys = Object.keys(CATEGORIES).filter(
    (k) => k === "all" || presentCats.has(k),
  );

  return (
    <div className="bg-sand-50/50 py-12 sm:py-16">
      <div className="container-site">
        <SectionHeading
          as="h1"
          title={es ? "Guías locales de Puerto Plata" : "Puerto Plata travel guides"}
          subtitle={
            es
              ? "Horarios reales de puerto, tarifas transparentes y consejos prácticos para cruceristas y viajeros."
              : "Real port timing, transparent rates, and practical planning guides for cruise and resort guests."
          }
        />

        {filterKeys.length > 2 && (
          <nav
            aria-label={es ? "Categorías del blog" : "Blog categories"}
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
          >
            {filterKeys.map((key) => {
              const selected = key === activeCat;
              const href = key === "all" ? `/${locale}/blog` : `/${locale}/blog?cat=${key}`;
              return (
                <Link
                  key={key}
                  href={href}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-ocean-700 bg-ocean-700 text-white"
                      : "border-sand-200 bg-white text-ink-700 hover:border-ocean-300 hover:text-ocean-700"
                  }`}
                >
                  {es ? CATEGORIES[key].es : CATEGORIES[key].en}
                </Link>
              );
            })}
          </nav>
        )}

        {visible.length === 0 ? (
          <p className="mx-auto mt-10 max-w-md rounded-xl border border-sand-200 bg-white p-10 text-center text-sm text-ink-500">
            {es ? "Pronto publicaremos guías." : "Guides coming soon."}
          </p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((a, idx) => {
              const catKey = a.category && a.category in CATEGORIES ? a.category : "guides";
              const catLabel = es ? CATEGORIES[catKey].es : CATEGORIES[catKey].en;
              const minutes = a.reading_minutes ?? 5;
              const summary = (a.translation.tldr?.trim() || a.translation.excerpt)
                .replace(/^(?:TL;?DR|Resumen rápido)\s*:\s*/i, "")
                .trim();
              const featured = activeCat === "all" && idx === 0 && visible.length >= 4;
              return (
                <Link
                  key={a.id}
                  href={`/${locale}/blog/${a.slug}`}
                  className={`group overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-xs transition-colors hover:border-ocean-300 ${
                    featured ? "sm:col-span-2 lg:col-span-3 md:grid md:grid-cols-[1.25fr_1fr]" : "flex flex-col"
                  }`}
                >
                  {a.cover_url ? (
                    <span className={`relative block overflow-hidden bg-sand-100 ${featured ? "aspect-[16/9] md:aspect-auto md:min-h-[260px]" : "aspect-[16/10]"}`}>
                      <Image
                        src={a.cover_url}
                        alt={a.translation.title}
                        fill
                        priority={idx < 4}
                        sizes={featured ? "(min-width: 1024px) 55vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
                        className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                        loading="eager"
                        decoding="sync"
                      />
                    </span>
                  ) : (
                    <span className={`flex items-center justify-center bg-ocean-50 text-ocean-700 ${featured ? "aspect-[16/9] md:aspect-auto md:min-h-[260px]" : "aspect-[16/9]"}`} aria-hidden="true">
                      <Compass size={32} strokeWidth={1.5} />
                    </span>
                  )}
                  <span className={`flex flex-1 flex-col justify-center ${featured ? "p-6 sm:p-8" : "p-5"}`}>
                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-ocean-700">
                      <span className="rounded-md bg-ocean-50 px-2 py-0.5">{catLabel}</span>
                      <span className="inline-flex items-center gap-1 text-ink-500">
                        <Clock size={12} strokeWidth={1.75} aria-hidden="true" />
                        {minutes} {es ? "min" : "min read"}
                      </span>
                    </span>
                    <span className={`mt-3 font-display font-bold leading-snug text-ink-900 group-hover:text-ocean-700 ${featured ? "text-xl sm:text-2xl" : "text-lg"}`}>
                      {a.translation.title}
                    </span>
                    <span className={`${featured ? "mt-3 line-clamp-3" : "clamp-2 mt-2"} text-sm leading-relaxed text-ink-600`}>
                      {summary}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
