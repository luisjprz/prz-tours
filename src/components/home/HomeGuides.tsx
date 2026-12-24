import { ArrowRight, Clock } from "lucide-react";
import Link from "next/link";

import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ArticleWithContent, Locale } from "@/types";

function stripSummaryPrefix(raw: string): string {
  return raw.replace(/^(?:TL;?DR|Resumen rápido)\s*:\s*/i, "").trim();
}

export function HomeGuides({
  locale,
  articles,
}: {
  locale: Locale;
  articles: ArticleWithContent[];
}) {
  if (articles.length === 0) return null;
  const es = locale === "es";
  const top = articles.slice(0, 3);

  return (
    <section className="py-14 sm:py-16">
      <div className="container-site">
        <SectionHeading
          title={es ? "Guías prácticas de Puerto Plata" : "Puerto Plata travel guides"}
          subtitle={
            es
              ? "Horarios reales de puerto, tarifas transparentes y consejos locales antes de tu viaje."
              : "Real port timing, transparent rates, and local planning tips before your trip."
          }
        />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {top.map((a) => {
            const excerpt = stripSummaryPrefix(
              a.translation.tldr?.trim() || a.translation.excerpt,
            );
            return (
              <Link
                key={a.id}
                href={`/${locale}/blog/${a.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-6 shadow-xs transition-colors hover:border-ocean-300"
              >
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-700">
                    <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {a.reading_minutes ?? 5} {es ? "min de lectura" : "min read"}
                    </span>
                  </p>
                  <h3 className="mt-2.5 font-display text-lg font-bold leading-snug text-ink-900 group-hover:text-ocean-700">
                    {a.translation.title}
                  </h3>
                  <p className="clamp-2 mt-2 text-sm leading-relaxed text-ink-600">
                    {excerpt}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-ocean-700">
                  <span>{es ? "Leer guía" : "Read guide"}</span>
                  <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
        <div className="mt-8 text-center">
          <Link
            href={`/${locale}/blog`}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-sand-300 bg-white px-6 font-display text-sm font-semibold text-ink-800 transition hover:border-ocean-400 hover:text-ocean-700"
          >
            <span>{es ? "Ver todas las guías" : "View all travel guides"}</span>
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
