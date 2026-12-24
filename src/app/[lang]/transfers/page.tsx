/**
 * Traslados: tabla de rutas y CTA.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TransferTable } from "@/components/transfers/TransferTable";
import { listPublishedTransferRoutes } from "@/lib/db/content";
import { getDictionary, isLocale } from "@/lib/i18n";
import type { Locale } from "@/types";

type Props = {
  params: Promise<{ lang: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const es = lang === "es";
  return {
    title: es ? "Traslados Privados Puerto Plata (POP, STI)" : "Puerto Plata Airport Transfers (POP, STI, PUJ)",
    description: es
      ? "Traslados privados desde los aeropuertos POP, STI, SDQ, PUJ y AZS hacia hoteles de Puerto Plata, Amber Cove y Taino Bay con tarifas fijas."
      : "Private airport transfers from POP, STI, SDQ, PUJ, and AZS to Puerto Plata resorts, Amber Cove, and Taino Bay with fixed vehicle rates.",
    alternates: {
      canonical: `/${lang}/transfers`,
      languages: { es: "/es/transfers", en: "/en/transfers", "x-default": "/en/transfers" },
    },
  };
}

export default async function TransfersPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const es = locale === "es";

  const [dict, routes] = await Promise.all([
    getDictionary(locale),
    listPublishedTransferRoutes(locale),
  ]);

  const faqs = es
    ? [
        {
          q: "¿Qué aeropuertos cubren hacia Puerto Plata?",
          a: "Operamos traslados privados desde Gregorio Luperón (POP), Cibao en Santiago (STI), Las Américas en Santo Domingo (SDQ), Punta Cana (PUJ) y El Catey en Samaná (AZS).",
        },
        {
          q: "¿El vehículo es privado o compartido?",
          a: "Todos los traslados son 100% privados en vans con aire acondicionado, con tarifas fijas por grupo de 1 a 5 personas o de 6 a 11 personas.",
        },
        {
          q: "¿Qué pasa si mi vuelo se retrasa?",
          a: "Monitoreamos tu número de vuelo y coordinamos la recogida por WhatsApp al +1 (809) 481-2250 sin cargos extra por retrasos de aerolínea.",
        },
      ]
    : [
        {
          q: "Which airports do you serve for Puerto Plata transfers?",
          a: "We run private transfers from Gregorio Luperón (POP), Cibao in Santiago (STI), Las Américas in Santo Domingo (SDQ), Punta Cana (PUJ), and El Catey in Samaná (AZS).",
        },
        {
          q: "Are airport transfers private or shared?",
          a: "Every transfer is 100% private in an air conditioned van with fixed vehicle rates for 1 to 5 guests or 6 to 11 guests.",
        },
        {
          q: "What happens if my flight is delayed?",
          a: "We track your flight arrival and coordinate pickup updates directly on WhatsApp at +1 (809) 481-2250.",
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
        <SectionHeading as="h1" title={dict.transfers.title} subtitle={dict.transfers.subtitle} />

        <div className="mx-auto mt-10 max-w-5xl">
          <TransferTable locale={locale} dict={dict} routes={routes} />
          <p className="mt-4 text-center text-xs text-ink-500">{dict.transfers.footnote}</p>
        </div>

        <section className="mx-auto mt-12 max-w-5xl rounded-2xl border border-sand-200 bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-ink-900">
            {es ? "Preguntas frecuentes sobre traslados" : "Airport transfer quick answers"}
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
            {es ? "¿Buscas excursiones privadas desde tu hotel o crucero? " : "Looking for private excursions from your resort or cruise port? "}
            <Link href={`/${locale}/tours`} className="font-semibold text-ocean-700 underline">
              {es ? "Ver tours privados en Puerto Plata" : "Explore Puerto Plata private tours"}
            </Link>
            {" · "}
            <Link href={`/${locale}/blog`} className="font-semibold text-ocean-700 underline">
              {es ? "Leer guías de viaje" : "Read local travel guides"}
            </Link>
          </p>
        </section>

        <div className="mx-auto mt-12 max-w-3xl rounded-2xl bg-ocean-950 p-8 text-center text-white sm:p-10">
          <h2 className="font-display text-2xl font-extrabold">{dict.transfers.ctaTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/80">{dict.transfers.ctaBody}</p>
          <Link
            href={`/${locale}/book?type=transfer`}
            className="mt-6 inline-flex h-12 items-center rounded-full bg-coral-700 px-8 font-display text-base font-bold text-white shadow-xl shadow-coral-500/30 transition hover:bg-coral-800"
          >
            {dict.transfers.ctaButton}
          </Link>
        </div>
      </div>
    </div>
  );
}
