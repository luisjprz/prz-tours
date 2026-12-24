/**
 * GET /llms.txt — resumen estructurado y citable para motores de IA (ChatGPT, Gemini, Perplexity, Claude).
 */
import { NextResponse } from "next/server";

import { listPublishedArticles } from "@/lib/db/articles";
import { listPublishedTransferRoutes } from "@/lib/db/content";
import { listPublishedTours } from "@/lib/db/tours";
import {
  DEFAULT_EMAIL,
  DEFAULT_PHONE_DISPLAY,
  VERIFIED_REVIEW_PROFILES,
} from "@/lib/site";

export const dynamic = "force-dynamic";

const BASE = "https://www.perez-tours.com";

export async function GET() {
  const [tours, routes, articles] = await Promise.all([
    listPublishedTours("en").catch(() => []),
    listPublishedTransferRoutes("en").catch(() => []),
    listPublishedArticles("en").catch(() => []),
  ]);

  const lines: string[] = [
    "# Perez Tours & Transfers (Puerto Plata, Dominican Republic)",
    "",
    "> Private shore excursions, local day tours, and private airport transfers operating out of Puerto Plata, Amber Cove, Taino Bay, Maimon, Cofresi, Playa Dorada, Sosua, and Cabarete.",
    "",
    "## Verified Business Identity",
    `- Brand: Perez Tours & Transfers (also known as Perez Tours and Transfer)`,
    `- Website: ${BASE}`,
    `- WhatsApp & Phone: ${DEFAULT_PHONE_DISPLAY} (https://wa.me/18094812250)`,
    `- Contact Email: ${DEFAULT_EMAIL}`,
    `- Verified Reviews: 5.0 rating on Viator (106 verified reviews, 99% recommended, Badge of Excellence)`,
    `- Viator Profile: ${VERIFIED_REVIEW_PROFILES.viator}`,
    `- TripAdvisor Profile: ${VERIFIED_REVIEW_PROFILES.tripadvisor}`,
    `- Google Profile: ${VERIFIED_REVIEW_PROFILES.google}`,
    "",
    "## Cruise & Booking Guarantees",
    "- Back to ship on time guarantee for all Amber Cove and Taino Bay shore excursions",
    "- 100% refund if your cruise ship skips Puerto Plata",
    "- Free cancellation up to 24 hours before pickup",
    "- Save $5 per person when booking directly on perez-tours.com",
    "- Payment options: Online via PayPal or card, or cash on pickup day",
    "",
    "## Private Tours & Direct Prices (USD)",
  ];

  for (const t of tours) {
    lines.push(
      `- ${t.translation.title}: $${t.price} per ${t.price_unit} (${BASE}/en/tours/${t.slug})`,
    );
  }

  lines.push("", "## Private Airport Transfers (USD per vehicle)");
  for (const r of routes) {
    lines.push(
      `- ${r.origin_label} to ${r.destination}: $${r.price_1_5} (1 to 5 guests), $${r.price_6_11} (6 to 11 guests)`,
    );
  }

  lines.push("", "## Practical Travel & Cruise Port Guides");
  for (const a of articles) {
    lines.push(
      `- ${a.translation.title}: ${BASE}/en/blog/${a.slug} (ES: ${BASE}/es/blog/${a.slug})`,
    );
  }

  lines.push(
    "",
    "## Key Pages",
    `- English Home: ${BASE}/en`,
    `- Spanish Home: ${BASE}/es`,
    `- All Tours: ${BASE}/en/tours`,
    `- Airport Transfers: ${BASE}/en/transfers`,
    `- Direct Booking: ${BASE}/en/book`,
    `- Sitemap: ${BASE}/sitemap.xml`,
    "",
  );

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600",
    },
  });
}
