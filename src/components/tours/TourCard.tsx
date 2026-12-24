/**
 * Tarjeta de tour para catálogos y destacados.
 *
 * Foto, categoría, título, resumen, duración, precio y CTA.
 * Toda la navegación usa el prefijo de idioma.
 */
import Link from "next/link";
import { Compass, Droplets, Landmark, Mountain, Sparkles, Trees, Umbrella } from "lucide-react";

import { SafeImage } from "@/components/SafeImage";
import { formatPrice, priceUnitLabel } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";
import type { Locale, TourWithContent } from "@/types";

export function CategoryGlyph({ category, size = 16 }: { category: string; size?: number }) {
  const props = { size, strokeWidth: 1.75, "aria-hidden": true as const, className: "shrink-0" };
  switch (category) {
    case "water":
      return <Droplets {...props} />;
    case "adventure":
      return <Mountain {...props} />;
    case "culture":
      return <Landmark {...props} />;
    case "wildlife":
      return <Trees {...props} />;
    case "beach":
      return <Umbrella {...props} />;
    case "other":
      return <Sparkles {...props} />;
    default:
      return <Compass {...props} />;
  }
}

/**
 * Etiqueta legible de una categoría.
 * Las 6 históricas vienen del diccionario (traducidas); las creadas desde el
 * panel usan el `label` de `tour_categories`, que se pasa como `custom`.
 */
export function categoryLabel(
  category: string,
  dict: Dictionary["tours"],
  custom?: string,
): string {
  switch (category) {
    case "water":
      return dict.categoryWater;
    case "adventure":
      return dict.categoryAdventure;
    case "culture":
      return dict.categoryCulture;
    case "wildlife":
      return dict.categoryWildlife;
    case "beach":
      return dict.categoryBeach;
    default:
      return custom?.trim() || dict.categoryOther;
  }
}

/** "8 h" / "4 h 30 min" a partir de minutos. */
export function formatDuration(minutes: number, dict: Dictionary["common"]): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} ${dict.minutes}`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} ${dict.minutes}`;
}

type Props = {
  tour: TourWithContent;
  locale: Locale;
  dict: Dictionary;
  /** Categorías dinámicas (`tour_categories`) para etiqueta e icono propios. */
  categories?: Map<string, { label: string; icon: string }>;
  priority?: boolean;
};

export function TourCard({ tour, locale, dict, categories, priority = false }: Props) {
  const cover = tour.images[0];
  const href = `/${locale}/tours/${tour.slug}`;
  const meta = categories?.get(tour.category);
  const label = categoryLabel(tour.category, dict.tours, meta?.label);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-sand-200 bg-white shadow-xs transition-colors hover:border-ocean-300">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-sand-100">
        {cover ? (
          <SafeImage
            src={cover.url}
            alt={cover.alt || tour.translation.title}
            fill
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            sizes="(min-width: 1024px) 384px, (min-width: 640px) 46vw, 92vw"
            className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ocean-700" aria-hidden="true">
            <CategoryGlyph category={tour.category} size={32} />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-lg bg-ocean-950/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
          {label}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold leading-snug text-ink-900">
          <Link href={href} className="transition group-hover:text-ocean-700">
            {tour.translation.title}
          </Link>
        </h3>
        <p className="clamp-2 mt-2 text-sm leading-relaxed text-ink-500">
          {tour.translation.summary}
        </p>

        <div className="mb-4 mt-3 flex items-center gap-4 text-xs font-semibold text-ink-500">
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-ocean-600" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" d="M12 7v5l3 2" />
            </svg>
            {formatDuration(tour.duration_minutes, dict.common)}
          </span>
          {tour.age_min != null && tour.age_min > 0 && (
            <span className="inline-flex items-center gap-1">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-ocean-600" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path strokeLinecap="round" d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
              </svg>
              {dict.tours.ageMin(tour.age_min)}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-sand-100 pt-4">
          <p className="text-sm text-ink-500">
            {dict.common.from}
            <span className="block font-display text-2xl font-bold text-ink-900">
              {formatPrice(tour.price)}
              <span className="ml-1 align-middle font-sans text-xs font-medium text-ink-500">
                {priceUnitLabel(tour.price_unit, locale)}
              </span>
            </span>
          </p>
          <Link
            href={href}
            className="inline-flex h-10 items-center rounded-xl bg-ocean-600 px-5 text-sm font-semibold text-white transition hover:bg-ocean-700"
          >
            {dict.common.viewTour}
          </Link>
        </div>
      </div>
    </article>
  );
}
