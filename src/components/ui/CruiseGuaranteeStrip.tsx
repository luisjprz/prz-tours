import { ShieldCheck } from "lucide-react";

import type { Locale } from "@/types";

export function CruiseGuaranteeStrip({ locale }: { locale: Locale }) {
  const es = locale === "es";
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium leading-relaxed text-emerald-950">
      <ShieldCheck size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
      <p>
        {es
          ? "Garantía de regreso puntual al barco · Reembolso del 100% si tu crucero no atraca · Cancelación gratuita hasta 24 horas antes"
          : "Back to ship on time guarantee · 100% refund if your ship skips port · Free cancellation up to 24 hours before"}
      </p>
    </div>
  );
}
