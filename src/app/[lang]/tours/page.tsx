/**
 * Catálogo de tours con filtros por categoría (vía searchParams, sin JS).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TourCard, CategoryGlyph, categoryLabel } from "@/components/tours/TourCard";
import { listActiveCategories, listPublishedTours } from "@/lib/db/tours";
import { getDictionary, isLocale } from "@/lib/i18n";
import type { Locale } from "@/types";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ categoria?: string; destacados?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const es = lang === "es";
  return {
    title: es ? "Tours Privados en Puerto Plata" : "Puerto Plata Private Tours & Excursions",
    description: es
      ? "Reserva excursiones privadas en Puerto Plata desde Amber Cove, Taino Bay o tu hotel: Damajagua, City Tour, Cayo Arena, ATV y Monkey Jungle."
      : "Book private Puerto Plata tours from Amber Cove, Taino Bay, or your resort: Damajagua Waterfalls, City Tour, Cayo Arena, ATV, and Monkey Jungle.",
    alternates: {
      canonical: `/${lang}/tours`,
      languages: { es: "/es/tours", en: "/en/tours", "x-default": "/en/tours" },
    },
  };
}

export default async function ToursPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const { categoria, destacados } = await searchParams;

  const [dict, all, categories] = await Promise.all([
    getDictionary(locale),
    listPublishedTours(locale),
    listActiveCategories(locale),
  ]);

  // Las que tienen al menos un tour publicado se muestran como filtro.
  const used = new Set(all.map((t) => t.category));
  const filterCategories = categories.filter((c) => used.has(c.slug));

  let tours = all;
  if (destacados === "1") tours = tours.filter((t) => t.is_featured === 1);
  if (categoria && used.has(categoria)) {
    tours = tours.filter((t) => t.category === categoria);
  }

  const catMeta = new Map(categories.map((c) => [c.slug, c]));
  const base = `/${locale}/tours`;
  const filterLink = (cat?: string) =>
    cat ? `${base}?categoria=${cat}` : base;

  const es = locale === "es";
  const faqs = es
    ? [
        {
          q: "¿Recogen directamente en Amber Cove y Taino Bay?",
          a: "Sí. Coordinamos la recogida justo fuera de las terminales de cruceros Amber Cove y Taino Bay según la hora de atraque de tu barco.",
        },
        {
          q: "¿Cómo aseguran el regreso a tiempo al crucero?",
          a: "Cada excursión es privada para tu grupo y planificamos el itinerario con margen amplio antes de la hora límite de embarque.",
        },
        {
          q: "¿Cómo se reservan y pagan los tours?",
          a: "Puedes reservar en línea pagando con PayPal o tarjeta, o elegir pago en efectivo el día del tour y confirmar por WhatsApp al +1 (809) 481-2250.",
        },
      ]
    : [
        {
          q: "Do you pick up directly at Amber Cove and Taino Bay?",
          a: "Yes. We coordinate direct pickups outside both Amber Cove and Taino Bay cruise terminals timed to your ship docking schedule.",
        },
        {
          q: "How do you guarantee on time return to the ship?",
          a: "Every excursion is private for your group and scheduled around your all aboard time with comfortable return margin.",
        },
        {
          q: "How can we book and pay for a private tour?",
          a: "You can book online with PayPal or card, or choose cash on tour day and coordinate directly on WhatsApp at +1 (809) 481-2250.",
        },
      ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <div className="bg-sand-50/50 py-12 sm:py-16">
      <JsonLd data={faqJsonLd} />
      <div className="container-site">
        <SectionHeading as="h1" title={dict.tours.title} subtitle={dict.tours.subtitle} />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <Link
            href={base}
            aria-current={!categoria && destacados !== "1" ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              !categoria && destacados !== "1"
                ? "bg-ocean-700 text-white"
                : "bg-white text-ink-700 ring-1 ring-sand-200 hover:ring-ocean-300"
            }`}
          >
            {dict.tours.filterAll}
          </Link>
          {filterCategories.map((cat) => {
            const active = categoria === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={filterLink(cat.slug)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-ocean-700 text-white"
                    : "bg-white text-ink-700 ring-1 ring-sand-200 hover:ring-ocean-300"
                }`}
              >
                <CategoryGlyph category={cat.slug} size={16} />
                {cat.label || categoryLabel(cat.slug, dict.tours)}
              </Link>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-ink-500" role="status">
          {dict.tours.resultsCount(tours.length)}
        </p>

        {tours.length === 0 ? (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-sand-200 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-ink-900">{dict.tours.emptyState}</p>
            <p className="mt-2 text-sm text-ink-500">{dict.tours.emptyStateHint}</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour, i) => (
              <TourCard key={tour.id} tour={tour} locale={locale} dict={dict} categories={catMeta} priority={i === 0} />
            ))}
          </div>
        )}

        <section className="mx-auto mt-12 max-w-5xl rounded-2xl border border-sand-200 bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-ink-900">
            {es ? "Preguntas frecuentes sobre excursiones" : "Puerto Plata private tours quick answers"}
          </h2>
          <dl className="mt-5 grid gap-5 md:grid-cols-3">
            {faqs.map((item) => (
              <div key={item.q}>
                <dt className="font-display text-sm font-bold text-ink-900">{item.q}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 border-t border-sand-100 pt-4 text-sm text-ink-600">
            {es ? "¿Llegas por avión o quieres planear tu día en tierra? " : "Arriving by air or planning your day in Puerto Plata? "}
            <Link href={`/${locale}/transfers`} className="font-semibold text-ocean-700 underline">
              {es ? "Ver traslados privados de aeropuerto" : "See private airport transfers"}
            </Link>
            {" · "}
            <Link href={`/${locale}/blog`} className="font-semibold text-ocean-700 underline">
              {es ? "Leer guías de viaje" : "Read our travel guides"}
            </Link>
          </p>
        </section>

        <div className="mx-auto mt-12 max-w-3xl rounded-xl border border-dashed border-ocean-300 bg-ocean-50 p-8 text-center">
          <h2 className="font-display text-xl font-bold text-ink-900">
            {dict.booking.customCtaTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-600">
            {dict.booking.customCtaBody}
          </p>
          <Link
            href={`/${locale}/book?type=custom`}
            className="mt-5 inline-flex h-11 items-center rounded-xl bg-ocean-700 px-6 text-sm font-semibold text-white transition hover:bg-ocean-800"
          >
            {dict.booking.customCtaButton}
          </Link>
        </div>
      </div>
    </div>
  );
}
