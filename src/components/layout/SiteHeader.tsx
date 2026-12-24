/**
 * Cabecera del sitio (Server Component).
 *
 * Fija arriba, en una sola fila y en tres zonas:
 * - Escritorio (lg+): a la izquierda el burger (menú con el cambio de idioma)
 *   + navegación (Inicio, Galería, Nosotros, Contacto); al centro el logo con
 *   los botones Tours | Traslados pegados a él; a la derecha la campana,
 *   Reservar y Cuenta.
 * - Móvil (<lg): la misma fila única — el logo queda junto al burger y los
 *   botones Tours | Traslados se reparten el ancho disponible de la fila.
 *
 * El cambio de idioma vive SOLO en el menú desplegable (no en la barra), así
 * que el burger está visible en todas las medidas.
 *
 * El botón de WhatsApp del header se retiró: el botón flotante
 * (`ConditionalFloat`) ya cubre esa acción en todas las páginas.
 */
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/dal";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types";
import { DesktopLangSwitch } from "./DesktopLangSwitch";
import { HeaderMiniLogo } from "./HeaderMiniLogo";
import { MobileMenu } from "./MobileMenu";
import { NotificationsBell } from "./NotificationsBell";

type Props = {
  locale: Locale;
  dict: Dictionary;
};

export function SiteHeader({ locale, dict }: Props) {
  return <SiteHeaderInner locale={locale} dict={dict} />;
}

const CompassIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="m15.5 8.5-2.2 5-5 2.2 2.2-5 5-2.2z" />
  </svg>
);

const TransferIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 3l4 4-4 4M14 7h7M7 21l-4-4 4-4M10 17H3" />
  </svg>
);

const UserIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <circle cx="12" cy="8" r="3.5" />
    <path strokeLinecap="round" d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
  </svg>
);

async function SiteHeaderInner({ locale, dict }: Props) {
  const session = await getCurrentUser().catch(() => null);
  const base = `/${locale}`;
  const navLinks = [
    { href: `${base}/gallery`, label: dict.nav.gallery },
    { href: `${base}/blog`, label: dict.nav.guides },
    { href: `${base}/about`, label: dict.nav.about },
    { href: `${base}/contact`, label: dict.nav.contact },
  ];
  const accountLink = session
    ? { href: `${base}/account`, label: dict.nav.myAccount }
    : { href: `${base}/login`, label: dict.nav.signIn };
  const menuLinks = [
    { href: base, label: dict.nav.home },
    { href: `${base}/tours`, label: dict.nav.tours },
    { href: `${base}/transfers`, label: dict.nav.transfers },
    ...navLinks,
    accountLink,
  ];

  const toursButtonClass =
    "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-ocean-200 bg-ocean-50 px-2.5 text-sm font-semibold text-ocean-800 transition hover:border-ocean-400 hover:bg-ocean-100";
  const transfersButtonClass =
    "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-sand-200 bg-white px-2.5 text-sm font-semibold text-ink-700 transition hover:border-ocean-300 hover:text-ocean-700";

  return (
    <header className="sticky top-0 z-40 border-b border-sand-200/70 bg-white/95 backdrop-blur">
      <div className="container-site grid grid-cols-[auto_1fr_auto] items-center gap-2 py-2 lg:grid-cols-[1fr_auto_1fr] lg:h-20 lg:gap-x-10 lg:py-0">
        {/* Izquierda: burger solo en móvil (<lg) + navegación en escritorio */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="lg:hidden">
            <MobileMenu
              locale={locale}
              dict={dict.nav}
              links={menuLinks}
              bookHref={`${base}/book`}
            />
          </div>
          <nav className="hidden items-center gap-1 lg:flex" aria-label={dict.nav.menu}>
            <Link
              href={base}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-700 transition hover:bg-sand-100 hover:text-ocean-700"
            >
              {dict.nav.home}
            </Link>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-700 transition hover:bg-sand-100 hover:text-ocean-700"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Centro: logo + Tours | Traslados */}
        <div className="flex min-w-0 items-center justify-between gap-1 lg:justify-center lg:gap-3">
          <HeaderMiniLogo href={base} siteName={dict.meta.siteName} />
          <Link
            href={`${base}/tours`}
            aria-label={dict.nav.tours}
            className={toursButtonClass}
          >
            <span className="hidden sm:block">{CompassIcon}</span>
            {dict.nav.tours}
          </Link>
          <Link
            href={`${base}/transfers`}
            aria-label={dict.nav.transfers}
            className={transfersButtonClass}
          >
            <span className="hidden sm:block">{TransferIcon}</span>
            {dict.nav.transfers}
          </Link>
        </div>

        {/* Derecha: idioma (lg+) · campana · Reservar · Cuenta */}
        <div className="flex items-center justify-end gap-1.5">
          <DesktopLangSwitch locale={locale} ariaLabel={dict.nav.switchLanguage} />
          <NotificationsBell labels={dict.notify} accountHref={`${base}/account`} />
          <Link
            href={`${base}/book`}
            className="hidden h-10 items-center rounded-xl bg-coral-700 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-coral-800 lg:inline-flex"
          >
            {dict.nav.bookNow}
          </Link>
          <Link
            href={accountLink.href}
            aria-label={accountLink.label}
            className="hidden h-10 items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 text-sm font-semibold text-ink-700 transition hover:border-ocean-300 hover:text-ocean-700 sm:inline-flex"
          >
            {UserIcon}
            <span className="hidden xl:inline">
              {session ? session.user.name.split(" ")[0] : accountLink.label}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}