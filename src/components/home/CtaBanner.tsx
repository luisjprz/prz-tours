/**
 * Banner final de llamada a la acción (fondo océano + botón coral).
 */
import Link from "next/link";

import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types";

type Props = {
  locale: Locale;
  dict: Dictionary;
};

export function CtaBanner({ locale, dict }: Props) {
  return (
    <section className="bg-ocean-950 py-16 text-white sm:py-20">
      <div className="container-site mx-auto max-w-3xl text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {dict.home.ctaTitle}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base text-white/80">
          {dict.home.ctaSubtitle}
        </p>
        <Link
          href={`/${locale}/book`}
          className="mt-8 inline-flex h-12 items-center rounded-xl bg-coral-700 px-8 font-display text-base font-bold text-white shadow-xs transition hover:bg-coral-800"
        >
          {dict.home.ctaButton}
        </Link>
      </div>
    </section>
  );
}
