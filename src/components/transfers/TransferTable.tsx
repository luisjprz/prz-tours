"use client";

/**
 * Tabla y tarjetas de rutas de traslado con filtro rápido por aeropuerto.
 *
 * - En móvil (<md): tarjetas individuales separadas con badge IATA, bloque de
 *   destinos, precios en 2 columnas y CTA de ancho completo.
 * - En escritorio (md+): tabla estructurada con las mismas rutas filtradas.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CarFront, MapPin } from "lucide-react";

import { formatPrice } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";
import type { Locale, TransferRoute } from "@/types";

type Props = {
  locale: Locale;
  labels: Dictionary["transfers"];
  routes: TransferRoute[];
};

const KNOWN_AIRPORTS = ["POP", "STI", "SDQ", "PUJ", "AZS"] as const;
type FilterKey = "ALL" | (typeof KNOWN_AIRPORTS)[number] | "OTHER";

function getRouteMeta(route: TransferRoute) {
  const key = route.origin_key.trim().toUpperCase();
  const isKnownAirport = (KNOWN_AIRPORTS as readonly string[]).includes(key);
  const cityTitle = isKnownAirport
    ? route.origin_label.replace(/\s*\([A-Z]{3}\)\s*$/, "").trim()
    : route.origin_label;
  const zoneBadge =
    key === "POP"
      ? route.destination.split(",")[0]?.trim() || null
      : null;

  return {
    iataCode: isKnownAirport ? key : null,
    cityTitle,
    zoneBadge,
  };
}

export function TransferTable({ locale, labels: t, routes }: Props) {
  const es = locale === "es";
  const [activeFilter, setActiveFilter] = useState<FilterKey>("ALL");

  const filterOptions: { key: FilterKey; label: string }[] = [
    { key: "ALL", label: es ? "Todos" : "All" },
    { key: "POP", label: "POP" },
    { key: "STI", label: "STI" },
    { key: "SDQ", label: "SDQ" },
    { key: "PUJ", label: "PUJ" },
    { key: "AZS", label: "AZS" },
    { key: "OTHER", label: es ? "Otros" : "Other" },
  ];

  const filteredRoutes = useMemo(() => {
    if (activeFilter === "ALL") return routes;
    if (activeFilter === "OTHER") {
      return routes.filter(
        (r) => !(KNOWN_AIRPORTS as readonly string[]).includes(r.origin_key.trim().toUpperCase()),
      );
    }
    return routes.filter((r) => r.origin_key.trim().toUpperCase() === activeFilter);
  }, [routes, activeFilter]);

  const perVehicleLabel = es ? "por vehículo" : "per vehicle";

  if (routes.length === 0) {
    return (
      <p className="rounded-2xl border border-sand-200 bg-sand-50 p-8 text-center text-sm text-ink-500">
        {t.emptyState}
      </p>
    );
  }

  return (
    <div>
      {/* Filtro rápido por aeropuerto */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label={es ? "Filtrar traslados por aeropuerto" : "Filter transfers by airport"}
      >
        {filterOptions.map((opt) => {
          const active = activeFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setActiveFilter(opt.key)}
              aria-pressed={active}
              className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-[#0B2538] bg-[#0B2538] text-white shadow-xs"
                  : "border-stone-200 bg-white text-slate-700 hover:border-teal-600"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {filteredRoutes.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-slate-500">
          {t.emptyState}
        </p>
      ) : (
        <>
          {/* Vista móvil (<md): tarjetas individuales separadas */}
          <ul className="mt-4 space-y-4 md:hidden">
            {filteredRoutes.map((route) => {
              const { iataCode, cityTitle, zoneBadge } = getRouteMeta(route);
              return (
                <li
                  key={route.id}
                  className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm"
                >
                  {/* Encabezado con badge IATA + ciudad + zona */}
                  <div className="flex items-start gap-3">
                    {iataCode ? (
                      <span className="shrink-0 rounded-md bg-[#0B2538] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-white">
                        {iataCode}
                      </span>
                    ) : (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B2538] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-white"
                        aria-label="RD"
                      >
                        <CarFront className="h-3.5 w-3.5" aria-hidden="true" />
                        RD
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold leading-snug text-slate-900">
                          {cityTitle}
                        </h2>
                        {zoneBadge && (
                          <span className="rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                            {zoneBadge}
                          </span>
                        )}
                      </div>
                      {route.origin_airport && (
                        <p className="mt-0.5 text-xs text-slate-500">{route.origin_airport}</p>
                      )}
                    </div>
                  </div>

                  {/* Bloque de destinos */}
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-stone-200/60 bg-stone-50 px-3.5 py-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                    <p className="text-sm leading-snug text-slate-700">{route.destination}</p>
                  </div>

                  {/* Precios en cuadrícula 2 columnas */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/90 p-3">
                      <p className="text-xs font-medium text-slate-500">{t.tableHeaders.small}</p>
                      <p className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                        {formatPrice(route.price_1_5)}
                      </p>
                      <p className="text-[11px] text-slate-500">{perVehicleLabel}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/90 p-3">
                      <p className="text-xs font-medium text-slate-500">{t.tableHeaders.large}</p>
                      <p className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                        {formatPrice(route.price_6_11)}
                      </p>
                      <p className="text-[11px] text-slate-500">{perVehicleLabel}</p>
                    </div>
                  </div>

                  {route.price_note && (
                    <p className="mt-2.5 text-center text-xs text-slate-500">{route.price_note}</p>
                  )}

                  {/* Botón CTA ancho completo */}
                  <Link
                    href={`/${locale}/book?type=transfer&route=${route.id}`}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
                  >
                    {t.ctaButton}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Vista escritorio (md+): tabla estructurada */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm md:block">
            <div className="grid grid-cols-[1.4fr_2fr_1fr_1fr_1fr] gap-4 bg-ocean-950 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-white">
              <span>{t.tableHeaders.airport}</span>
              <span>{t.tableHeaders.destination}</span>
              <span className="text-right">{t.tableHeaders.small}</span>
              <span className="text-right">{t.tableHeaders.large}</span>
              <span />
            </div>

            <ul className="divide-y divide-sand-100">
              {filteredRoutes.map((route) => {
                const { iataCode, cityTitle, zoneBadge } = getRouteMeta(route);
                return (
                  <li
                    key={route.id}
                    className="grid grid-cols-[1.4fr_2fr_1fr_1fr_1fr] items-center gap-4 px-6 py-5 transition hover:bg-sand-50"
                  >
                    <div className="flex items-start gap-2.5">
                      {iataCode ? (
                        <span className="mt-0.5 shrink-0 rounded-md bg-[#0B2538] px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white">
                          {iataCode}
                        </span>
                      ) : (
                        <span
                          className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B2538] px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white"
                          aria-label="RD"
                        >
                          <CarFront className="h-3 w-3" aria-hidden="true" />
                          RD
                        </span>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-display text-sm font-bold text-ink-900">{cityTitle}</p>
                          {zoneBadge && (
                            <span className="rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                              {zoneBadge}
                            </span>
                          )}
                        </div>
                        {route.origin_airport && (
                          <p className="text-xs text-ink-500">{route.origin_airport}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-ink-700">{route.destination}</p>
                    <p className="text-right text-sm text-ink-900">
                      <strong className="font-display text-lg font-bold">
                        {formatPrice(route.price_1_5)}
                      </strong>
                    </p>
                    <p className="text-right text-sm text-ink-900">
                      <strong className="font-display text-lg font-bold">
                        {formatPrice(route.price_6_11)}
                      </strong>
                    </p>
                    <div className="text-right">
                      <Link
                        href={`/${locale}/book?type=transfer&route=${route.id}`}
                        className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition hover:bg-teal-800"
                      >
                        {t.ctaButton}
                      </Link>
                    </div>
                    {route.price_note && (
                      <p className="col-span-5 text-xs text-ink-500">{route.price_note}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
