"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { locales } from "@/lib/i18n/config";
import type { Locale } from "@/types";

export function DesktopLangSwitch({
  locale,
  ariaLabel,
}: {
  locale: Locale;
  ariaLabel: string;
}) {
  const pathname = usePathname();
  const langTarget = (target: Locale) => {
    const segments = pathname.split("/");
    if (locales.includes(segments[1] as Locale)) {
      segments[1] = target;
      return segments.join("/") || "/";
    }
    return `/${target}`;
  };

  return (
    <div
      className="hidden h-10 items-center overflow-hidden rounded-xl border border-sand-200 bg-white text-xs font-semibold lg:inline-flex"
      role="group"
      aria-label={ariaLabel}
    >
      <Link
        href={langTarget("en")}
        aria-current={locale === "en" ? "page" : undefined}
        className={`flex h-full items-center px-2.5 transition ${
          locale === "en" ? "bg-ocean-700 text-white" : "text-ink-700 hover:text-ocean-700"
        }`}
      >
        EN
      </Link>
      <Link
        href={langTarget("es")}
        aria-current={locale === "es" ? "page" : undefined}
        className={`flex h-full items-center px-2.5 transition ${
          locale === "es" ? "bg-ocean-700 text-white" : "text-ink-700 hover:text-ocean-700"
        }`}
      >
        ES
      </Link>
    </div>
  );
}
