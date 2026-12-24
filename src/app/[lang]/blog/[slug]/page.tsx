/**
 * Artículo del blog con TL;DR GEO, tabla de contenidos, tablas limpias, FAQPage + Article + BreadcrumbList JSON-LD y tours relacionados.
 */
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { listPublishedArticles, getArticleBySlug } from "@/lib/db/articles";
import { listPublishedTours } from "@/lib/db/tours";
import { formatPrice, isLocale, priceUnitLabel } from "@/lib/i18n/config";
import type { ArticleFaq, Locale } from "@/types";

type Props = {
  params: Promise<{ lang: string; slug: string }>;
};

const BASE = "https://www.perez-tours.com";

type ContentBlock =
  | { type: "heading"; id: string; text: string }
  | { type: "subheading"; id: string; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "-") || "section";
}

function parseBodyBlocks(body: string): ContentBlock[] {
  const chunks = body.split("\n\n").map((c) => c.trim()).filter(Boolean);
  const blocks: ContentBlock[] = [];

  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && lines[0].startsWith("## ")) {
      const text = lines[0].slice(3).trim();
      blocks.push({ type: "heading", id: slugifyHeading(text), text });
      continue;
    }
    if (lines.length === 1 && lines[0].startsWith("### ")) {
      const text = lines[0].slice(4).trim();
      blocks.push({ type: "subheading", id: slugifyHeading(text), text });
      continue;
    }

    if (lines.length >= 2 && lines[0].startsWith("|") && lines[1].includes("---")) {
      const parseRow = (line: string) =>
        line
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim());
      const headers = parseRow(lines[0]);
      const rows = lines.slice(2).map(parseRow);
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (lines.every((l) => l.startsWith("* ") || l.startsWith("• "))) {
      blocks.push({
        type: "list",
        items: lines.map((l) => l.slice(2).trim()),
      });
      continue;
    }

    blocks.push({ type: "paragraph", text: lines.join(" ") });
  }

  return blocks;
}

function renderInlineLinks(text: string): React.ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!m) return part;
    const [, label, rawHref] = m;
    const href = rawHref.startsWith(BASE) ? rawHref.slice(BASE.length) || "/" : rawHref;
    if (href.startsWith("/")) {
      return (
        <Link key={idx} href={href} className="font-semibold text-ocean-700 underline hover:text-ocean-800">
          {label}
        </Link>
      );
    }
    return (
      <a
        key={idx}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-ocean-700 underline hover:text-ocean-800"
      >
        {label}
      </a>
    );
  });
}

function parseFaqs(raw: string | null | undefined): ArticleFaq[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ArticleFaq =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as ArticleFaq).q === "string" &&
        typeof (item as ArticleFaq).a === "string",
    );
  } catch {
    return [];
  }
}

function parseRelatedSlugs(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const article = await getArticleBySlug(slug, lang);
  if (!article) return {};
  return {
    title: article.translation.seo_title || article.translation.title,
    description: article.translation.seo_description || article.translation.excerpt,
    alternates: {
      canonical: `/${lang}/blog/${slug}`,
      languages: { es: `/es/blog/${slug}`, en: `/en/blog/${slug}`, "x-default": `/en/blog/${slug}` },
    },
    openGraph: {
      title: article.translation.title,
      description: article.translation.excerpt,
      type: "article",
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const es = locale === "es";

  const [article, allTours, allArticles] = await Promise.all([
    getArticleBySlug(slug, locale),
    listPublishedTours(locale),
    listPublishedArticles(locale),
  ]);
  if (!article) notFound();

  const blocks = parseBodyBlocks(article.translation.body);
  const headings = blocks.filter((b): b is Extract<ContentBlock, { type: "heading" }> => b.type === "heading");
  const faqs = parseFaqs(article.translation.faq_json);
  const relatedSlugs = parseRelatedSlugs(article.related_tour_slugs);
  const relatedTours = relatedSlugs.length
    ? allTours.filter((t) => relatedSlugs.includes(t.slug)).slice(0, 3)
    : allTours.slice(0, 2);
  const moreArticles = allArticles.filter((a) => a.slug !== slug).slice(0, 2);

  const canonicalUrl = `${BASE}/${locale}/blog/${slug}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.translation.title,
    description: article.translation.seo_description || article.translation.excerpt,
    mainEntityOfPage: canonicalUrl,
    ...(article.cover_url ? { image: article.cover_url.startsWith("http") ? article.cover_url : `${BASE}${article.cover_url}` } : {}),
    author: { "@type": "Organization", name: article.author_name || "Perez Tours & Transfers" },
    publisher: { "@type": "Organization", name: "Perez Tours & Transfers", url: BASE },
    datePublished: article.created_at,
    dateModified: article.updated_at || article.created_at,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: es ? "Inicio" : "Home", item: `${BASE}/${locale}` },
      { "@type": "ListItem", position: 2, name: es ? "Guías" : "Guides", item: `${BASE}/${locale}/blog` },
      { "@type": "ListItem", position: 3, name: article.translation.title, item: canonicalUrl },
    ],
  };

  const faqJsonLd =
    faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }
      : null;

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}

      <article className="bg-sand-50/50 py-8 sm:py-12">
        <div className="container-site max-w-3xl">
          <nav aria-label="breadcrumb" className="mb-5 text-sm text-ink-500">
            <Link href={`/${locale}`} className="hover:text-ocean-700 hover:underline">
              {es ? "Inicio" : "Home"}
            </Link>
            <span aria-hidden="true"> · </span>
            <Link href={`/${locale}/blog`} className="hover:text-ocean-700 hover:underline">
              {es ? "Guías" : "Guides"}
            </Link>
            <span aria-hidden="true"> · </span>
            <span aria-current="page" className="font-semibold text-ink-900">
              {article.translation.title}
            </span>
          </nav>

          <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            {article.translation.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-ink-500">
            <span>{article.author_name || "Perez Tours Team"}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
              {article.reading_minutes ?? 5} {es ? "min de lectura" : "min read"}
            </span>
          </div>

          <p className="mt-4 text-base leading-relaxed text-ink-600">
            {article.translation.excerpt}
          </p>

          {article.translation.tldr?.trim() && (
            <aside className="mt-6 rounded-xl border border-ocean-200 bg-ocean-50/70 p-5">
              <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-ocean-800">
                <BookOpen size={14} strokeWidth={1.75} aria-hidden="true" />
                {es ? "Resumen rápido" : "Quick Summary"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-800">
                {article.translation.tldr}
              </p>
            </aside>
          )}

          {article.cover_url && (
            <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl bg-sand-100">
              <Image
                src={article.cover_url}
                alt={article.translation.title}
                fill
                priority
                sizes="(min-width: 768px) 66vw, 100vw"
                className="object-cover"
              />
            </div>
          )}

          {headings.length >= 2 && (
            <nav
              aria-label={es ? "Contenido de la guía" : "Table of contents"}
              className="mt-6 rounded-xl border border-sand-200 bg-white p-5"
            >
              <p className="font-display text-xs font-bold uppercase tracking-wider text-ink-500">
                {es ? "En esta guía" : "In this guide"}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="font-medium text-ocean-700 hover:underline">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="mt-8 space-y-5">
            {blocks.map((block, i) => {
              if (block.type === "heading") {
                return (
                  <h2
                    key={i}
                    id={block.id}
                    className="scroll-mt-24 pt-3 font-display text-2xl font-bold tracking-tight text-ink-900"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "subheading") {
                return (
                  <h3
                    key={i}
                    id={block.id}
                    className="scroll-mt-24 pt-2 font-display text-xl font-bold tracking-tight text-ink-900"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "table") {
                return (
                  <div key={i} className="overflow-x-auto rounded-xl border border-sand-200 bg-white">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="bg-sand-50 text-xs font-semibold uppercase tracking-wide text-ink-600">
                        <tr>
                          {block.headers.map((h, hi) => (
                            <th key={hi} className="border-b border-sand-200 px-4 py-3">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand-100 text-ink-700">
                        {block.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-4 py-3 align-top">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (block.type === "list") {
                return (
                  <ul key={i} className="list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-700">
                    {block.items.map((item, li) => (
                      <li key={li}>{renderInlineLinks(item)}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={i} className="text-base leading-relaxed text-ink-700">
                  {renderInlineLinks(block.text)}
                </p>
              );
            })}
          </div>

          {faqs.length > 0 && (
            <section className="mt-10 rounded-xl border border-sand-200 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-ink-900">
                {es ? "Preguntas frecuentes" : "Frequently asked questions"}
              </h2>
              <dl className="mt-4 divide-y divide-sand-100">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <dt className="font-display text-base font-semibold text-ink-900">{faq.q}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-ink-600">{faq.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {relatedTours.length > 0 && (
            <section className="mt-10 rounded-xl border border-sand-200 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-ink-900">
                {es ? "Tours y traslados relacionados" : "Related tours and transfers"}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {relatedTours.map((tour) => (
                  <Link
                    key={tour.id}
                    href={`/${locale}/tours/${tour.slug}`}
                    className="flex flex-col justify-between rounded-xl border border-sand-200 bg-sand-50/60 p-4 transition hover:border-ocean-300"
                  >
                    <div>
                      <p className="font-display text-base font-bold text-ink-900">
                        {tour.translation.title}
                      </p>
                      <p className="mt-1 text-xs text-ink-600">{tour.translation.summary}</p>
                    </div>
                    <p className="mt-3 flex items-center justify-between text-xs font-bold text-ocean-700">
                      <span>
                        {es ? "Desde" : "From"} {formatPrice(tour.price)} {priceUnitLabel(tour.price_unit, locale)}
                      </span>
                      <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                    </p>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/${locale}/transfers`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-4 text-sm font-semibold text-ink-800 transition hover:border-ocean-300 hover:text-ocean-700"
                >
                  <span>{es ? "Ver traslados de aeropuerto" : "View airport transfers"}</span>
                  <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link
                  href={`/${locale}/book`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-coral-700 px-5 text-sm font-bold text-white transition hover:bg-coral-700/90"
                >
                  <span>{es ? "Reservar ahora" : "Book now"}</span>
                  <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {moreArticles.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-lg font-bold text-ink-900">
                {es ? "Más guías de Puerto Plata" : "More Puerto Plata guides"}
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {moreArticles.map((m) => (
                  <Link
                    key={m.id}
                    href={`/${locale}/blog/${m.slug}`}
                    className="rounded-xl border border-sand-200 bg-white p-4 text-sm font-semibold text-ink-800 transition hover:border-ocean-300 hover:text-ocean-700"
                  >
                    {m.translation.title}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </>
  );
}
