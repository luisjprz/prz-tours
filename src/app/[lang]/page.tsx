/**
 * Home: hero, por qué elegirnos, destacados, testimonios, galería y CTA.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CtaBanner } from "@/components/home/CtaBanner";
import { HomeTours } from "@/components/home/HomeTours";
import { Gallery } from "@/components/home/Gallery";
import { Hero } from "@/components/home/Hero";
import { HomeGuides } from "@/components/home/HomeGuides";
import { Testimonials } from "@/components/home/Testimonials";
import { WhyUs } from "@/components/home/WhyUs";
import { JsonLd } from "@/components/seo/JsonLd";
import { GalleryVideos } from "@/components/gallery/GalleryVideos";
import { listPublishedArticles } from "@/lib/db/articles";
import {
  countPublishedGalleryImages,
  listPublishedGalleryImages,
  listPublishedTestimonials,
  listPublishedGalleryVideos,
} from "@/lib/db/content";
import { getSetting } from "@/lib/db/content";
import { listPublishedTours } from "@/lib/db/tours";
import { getDictionary, isLocale } from "@/lib/i18n";
import {
  DEFAULT_FACEBOOK_URL,
  DEFAULT_PHONE_DISPLAY,
  DEFAULT_TIKTOK_URL,
  VERIFIED_REVIEW_PROFILES,
} from "@/lib/site";
import type { Locale } from "@/types";

type Props = {
  params: Promise<{ lang: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const seoTitle =
    lang === "es"
      ? "Tours Privados y Traslados Puerto Plata | Perez Tours"
      : "Puerto Plata Private Tours & Transfers | Perez Tours";
  return {
    title: { absolute: seoTitle },
    description: dict.meta.defaultDescription,
    alternates: {
      canonical: `/${lang}`,
      languages: { es: "/es", en: "/en", "x-default": "/en" },
    },
    openGraph: {
      title: seoTitle,
      description: dict.meta.defaultDescription,
      type: "website",
      locale: lang === "es" ? "es_DO" : "en_US",
      images: [{ url: "/img/island-hero.jpg", width: 1200, height: 630 }],
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;

  const [dict, all, testimonials, gallery, phoneDisplay, galleryTotal, videos, articles] = await Promise.all([
    getDictionary(locale),
    listPublishedTours(locale),
    listPublishedTestimonials(locale, 6),
    listPublishedGalleryImages(locale, 8),
    getSetting("phone_display", DEFAULT_PHONE_DISPLAY),
    countPublishedGalleryImages(),
    listPublishedGalleryVideos(locale),
    listPublishedArticles(locale),
  ]);

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: "Perez Tours & Transfers",
    alternateName: "Perez Tours and Transfer",
    description: dict.meta.defaultDescription,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Puerto Plata",
      addressCountry: "DO",
    },
    areaServed: [
      { "@type": "Place", name: "Puerto Plata" },
      { "@type": "Place", name: "Amber Cove" },
      { "@type": "Place", name: "Taino Bay" },
      { "@type": "Place", name: "Sosúa" },
      { "@type": "Place", name: "Cabarete" },
      { "@type": "Country", name: "Dominican Republic" },
    ],
    telephone: phoneDisplay,
    email: "asistencia@perez-tours.com",
    url: "https://www.perez-tours.com",
    priceRange: "$40 - $125",
    sameAs: [
      DEFAULT_FACEBOOK_URL,
      DEFAULT_TIKTOK_URL,
      VERIFIED_REVIEW_PROFILES.viator,
      VERIFIED_REVIEW_PROFILES.tripadvisor,
    ],
  };

  return (
    <>
      <JsonLd data={orgJsonLd} />
      <Hero locale={locale} dict={dict} stats={{ tours: all.length }} />
      <HomeTours locale={locale} dict={dict} tours={all} />
      <WhyUs locale={locale} dict={dict} />
      <Testimonials locale={locale} dict={dict} testimonials={testimonials} />
      <HomeGuides locale={locale} articles={articles} />
      <Gallery dict={dict} locale={locale} images={gallery} total={galleryTotal} />
      <GalleryVideos videos={videos} locale={locale} />
      <CtaBanner locale={locale} dict={dict} />
    </>
  );
}
