/**
 * "Por qué reservar directo con nosotros": banda editorial oscura de alto contraste.
 */
import { ArrowRight, CarFront, MessageCircle, ShieldCheck } from "lucide-react";

import type { Dictionary } from "@/lib/i18n";
import { DEFAULT_WHATSAPP } from "@/lib/site";
import type { Locale } from "@/types";

type Props = {
  locale: Locale;
  dict: Dictionary;
};

export function WhyUs({ locale, dict }: Props) {
  const es = locale === "es";
  const whatsappHref = `https://wa.me/${DEFAULT_WHATSAPP}`;

  const items = [
    {
      title: dict.home.whyTrustworthy,
      text: dict.home.whyTrustworthyText,
      Icon: ShieldCheck,
    },
    {
      title: dict.home.whyFun,
      text: dict.home.whyFunText,
      Icon: CarFront,
    },
    {
      title: dict.home.whySafe,
      text: dict.home.whySafeText,
      Icon: MessageCircle,
      action: {
        label: es ? "Escríbenos por WhatsApp" : "Message us on WhatsApp",
        href: whatsappHref,
      },
    },
  ];

  return (
    <section
      className="relative overflow-hidden bg-[#0B2538] text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 55% at 20% 0%, rgba(15, 118, 110, 0.14) 0%, transparent 65%), radial-gradient(ellipse 65% 55% at 85% 100%, rgba(15, 118, 110, 0.14) 0%, transparent 65%)",
      }}
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <header className="max-w-2xl text-left">
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {dict.home.whyUsTitle}
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-teal-200/85 sm:text-lg">
            {dict.home.whyUsSubtitle}
          </p>
        </header>

        <div className="mt-12 grid grid-cols-1 divide-y divide-white/15 md:grid-cols-3 md:divide-x md:divide-y-0">
          {items.map(({ title, text, Icon, action }) => (
            <div
              key={title}
              className="py-6 first:pt-0 last:pb-0 md:px-8 md:py-0 first:md:pl-0 last:md:pr-0"
            >
              <Icon
                className="h-6 w-6 text-teal-400"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {text}
              </p>
              {action && (
                <a
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-300 transition hover:text-teal-200"
                >
                  <span>{action.label}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
