/**
 * Testimonios de clientes verificados con plataforma y enlace externo.
 */
import { ExternalLink, ShieldCheck } from "lucide-react";

import { SectionHeading } from "@/components/ui/SectionHeading";
import { Stars } from "@/components/ui/Stars";
import type { Dictionary } from "@/lib/i18n";
import { VERIFIED_REVIEW_PROFILES } from "@/lib/site";
import type { Locale, Testimonial } from "@/types";

type Props = {
  locale: Locale;
  dict: Dictionary;
  testimonials: Testimonial[];
};

const ORIGIN_EN: Record<string, string> = {
  "Estados Unidos": "United States",
  "España": "Spain",
  "Reino Unido": "United Kingdom",
  "Canadá": "Canada",
  "Alemania": "Germany",
  "Francia": "France",
  "República Dominicana": "Dominican Republic",
};

const PLATFORM_STYLES: Record<string, { labelEn: string; labelEs: string; cls: string }> = {
  viator: {
    labelEn: "Viator Verified",
    labelEs: "Verificado en Viator",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  tripadvisor: {
    labelEn: "TripAdvisor Verified",
    labelEs: "Verificado en TripAdvisor",
    cls: "border-teal-200 bg-teal-50 text-teal-800",
  },
  google: {
    labelEn: "Google Verified",
    labelEs: "Verificado en Google",
    cls: "border-sky-200 bg-sky-50 text-sky-800",
  },
  direct: {
    labelEn: "Verified Guest",
    labelEs: "Cliente verificado",
    cls: "border-sand-200 bg-sand-100 text-ink-700",
  },
};

export function Testimonials({ locale, dict, testimonials }: Props) {
  if (testimonials.length === 0) return null;
  const es = locale === "es";
  const displayTestimonials = testimonials.slice(0, 3);

  const profiles = [
    { name: "Viator", href: VERIFIED_REVIEW_PROFILES.viator },
    { name: "TripAdvisor", href: VERIFIED_REVIEW_PROFILES.tripadvisor },
    { name: "Google", href: VERIFIED_REVIEW_PROFILES.google },
  ];

  return (
    <section className="bg-sand-50 py-16 sm:py-20">
      <div className="container-site">
        <SectionHeading title={dict.home.testimonialsTitle} subtitle={dict.home.testimonialsSubtitle} />

        <div className="mx-auto mt-6 flex max-w-4xl flex-col items-center justify-between gap-4 rounded-xl border border-sand-200 bg-white px-5 py-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink-900">
            <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0 text-emerald-700" aria-hidden="true" />
            <span>
              {es
                ? "5.0 en Viator (106 reseñas verificadas) · Sello de Excelencia · Ahorra $5 por persona reservando directo"
                : "5.0 on Viator (106 verified reviews) · Badge of Excellence · Save $5 per person booking direct"}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {profiles.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-sand-200 bg-sand-50 px-3 py-1 text-xs font-semibold text-ink-800 transition hover:border-ocean-500 hover:text-ocean-700"
              >
                <span>{p.name}</span>
                <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {displayTestimonials.map((t) => {
            const origin =
              locale === "en" && t.author_origin
                ? (ORIGIN_EN[t.author_origin] ?? t.author_origin)
                : t.author_origin;
            const platformKey = (t.source_platform ?? "direct").toLowerCase();
            const badge = PLATFORM_STYLES[platformKey] ?? PLATFORM_STYLES.direct;
            const badgeLabel = es ? badge.labelEs : badge.labelEn;

            return (
              <figure key={t.id} className="flex flex-col rounded-2xl border border-sand-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <Stars rating={t.rating} />
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                    {badgeLabel}
                  </span>
                </div>
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink-700">
                  “{locale === "es" ? t.text_es : t.text_en}”
                </blockquote>
                <figcaption className="mt-4 flex items-end justify-between gap-2 border-t border-sand-100 pt-3">
                  <div>
                    <p className="font-display text-sm font-bold text-ink-900">{t.author_name}</p>
                    <p className="text-xs text-ink-500">
                      {[origin, t.visited_date].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {t.external_url && (
                    <a
                      href={t.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-700 hover:underline"
                    >
                      <span>{es ? "Verificar" : "Verify"}</span>
                      <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
