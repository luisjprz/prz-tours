"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

const ACTIVE_CLASS =
  "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-ocean-200 bg-ocean-50 px-2.5 text-sm font-semibold text-ocean-800 transition hover:border-ocean-400 hover:bg-ocean-100";

const INACTIVE_CLASS =
  "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-sand-200 bg-white px-2.5 text-sm font-semibold text-ink-700 transition hover:border-ocean-300 hover:text-ocean-700";

type Props = {
  base: string;
  toursLabel: string;
  transfersLabel: string;
};

export function HeaderServicePills({ base, toursLabel, transfersLabel }: Props) {
  const pathname = usePathname() ?? "";
  const isToursActive = pathname === `${base}/tours` || pathname.startsWith(`${base}/tours/`);
  const isTransfersActive =
    pathname === `${base}/transfers` || pathname.startsWith(`${base}/transfers/`);

  return (
    <>
      <Link
        href={`${base}/tours`}
        aria-label={toursLabel}
        aria-current={isToursActive ? "page" : undefined}
        className={isToursActive ? ACTIVE_CLASS : INACTIVE_CLASS}
      >
        <span className="hidden sm:block">{CompassIcon}</span>
        {toursLabel}
      </Link>
      <Link
        href={`${base}/transfers`}
        aria-label={transfersLabel}
        aria-current={isTransfersActive ? "page" : undefined}
        className={isTransfersActive ? ACTIVE_CLASS : INACTIVE_CLASS}
      >
        <span className="hidden sm:block">{TransferIcon}</span>
        {transfersLabel}
      </Link>
    </>
  );
}
