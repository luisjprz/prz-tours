/**
 * Testimonios de clientes verificados con barra editorial de respaldo y tarjetas refinadas.
 */
import { ArrowUpRight, BadgeCheck, Star } from "lucide-react";

import { SectionHeading } from "@/components/ui/SectionHeading";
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

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/[\s_.-]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "PT";
}

function AmberStars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1.75}
          className={i <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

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
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title={dict.home.testimonialsTitle}
          subtitle={dict.home.testimonialsSubtitle}
        />

        {/* Full-width Editorial Proof Header aligned flush with the 3 cards */}
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-stone-200/80 bg-white px-6 py-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                5.0
              </span>
              <AmberStars rating={5} size={18} />
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold text-slate-900">
                {es
                  ? "106 reseñas verificadas · Sello de Excelencia Viator"
                  : "106 verified reviews · Viator Badge of Excellence"}
              </p>
              <span className="inline-flex w-fit items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70">
                {es
                  ? "Ahorra $5 por persona reservando directo"
                  : "Save $5 per person booking direct"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 sm:flex-nowrap">
            {profiles.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-stone-200 bg-sand-50/70 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600/40 hover:bg-teal-50/60 hover:text-teal-800"
              >
                <span>{p.name}</span>
                <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* 3-Column Refined Review Cards */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {displayTestimonials.map((t) => {
            const rawOrigin =
              locale === "en" && t.author_origin
                ? (ORIGIN_EN[t.author_origin] ?? t.author_origin)
                : t.author_origin;
            const origin =
              rawOrigin && rawOrigin.toLowerCase().includes("viator") && t.visited_date
                ? null
                : rawOrigin;
            const metaLine = [origin, t.visited_date].filter(Boolean).join(" · ");
            const initials = getInitials(t.author_name);
            const verifyUrl = t.external_url || VERIFIED_REVIEW_PROFILES.viator;

            return (
              <figure
                key={t.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-7 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <AmberStars rating={t.rating} size={16} />
                    <span
                      aria-hidden="true"
                      className="select-none font-serif text-5xl leading-none text-stone-200 -mt-2"
                    >
                      “
                    </span>
                  </div>
                  <blockquote className="mt-2 text-[15.5px] leading-relaxed text-slate-700">
                    {locale === "es" ? t.text_es : t.text_en}
                  </blockquote>
                </div>

                <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/60"
                    >
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-slate-900">
                        {t.author_name}
                      </p>
                      {metaLine && (
                        <p className="truncate text-xs text-slate-500">{metaLine}</p>
                      )}
                    </div>
                  </div>
                  <a
                    href={verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-600 transition hover:text-teal-700"
                  >
                    <BadgeCheck size={14} strokeWidth={2} className="text-emerald-600" aria-hidden="true" />
                    <span>{es ? "Verificado en Viator" : "Verified on Viator"}</span>
                    <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
