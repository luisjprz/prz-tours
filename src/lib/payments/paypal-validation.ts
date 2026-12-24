/**
 * Validaciones puras de órdenes y capturas PayPal (sin dependencias de Next/D1).
 * Se importan tanto desde el servidor como desde tests unitarios.
 */

export interface PayPalCaptureDetails {
  referenceId: string;
  customId: string;
  amount: number | null;
  currency: string | null;
}

const ORDER_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Valida que el `orderId` tenga formato seguro antes de enviarlo en una URL. */
export function isValidPayPalOrderId(orderId: unknown): orderId is string {
  return typeof orderId === "string" && ORDER_ID_RE.test(orderId.trim());
}

/**
 * Extrae `reference_id`, `custom_id`, monto y moneda reales de la respuesta de
 * PayPal `/v2/checkout/orders/{id}/capture`.
 */
export function extractPayPalCaptureDetails(paypalBody: unknown): PayPalCaptureDetails {
  const empty: PayPalCaptureDetails = {
    referenceId: "",
    customId: "",
    amount: null,
    currency: null,
  };
  if (!paypalBody || typeof paypalBody !== "object") return empty;

  const units = (paypalBody as { purchase_units?: unknown }).purchase_units;
  if (!Array.isArray(units) || units.length === 0) return empty;
  const unit = units[0];
  if (!unit || typeof unit !== "object") return empty;

  const u = unit as {
    reference_id?: unknown;
    custom_id?: unknown;
    amount?: { value?: unknown; currency_code?: unknown };
    payments?: {
      captures?: Array<{
        status?: unknown;
        amount?: { value?: unknown; currency_code?: unknown };
      }>;
    };
  };

  const referenceId =
    typeof u.reference_id === "string" ? u.reference_id.trim().toUpperCase() : "";
  const customId =
    typeof u.custom_id === "string" ? u.custom_id.trim().toUpperCase() : "";

  const capture = Array.isArray(u.payments?.captures) ? u.payments.captures[0] : undefined;
  const rawAmount = capture?.amount ?? u.amount;
  const parsedValue =
    rawAmount?.value != null ? Number(String(rawAmount.value)) : Number.NaN;
  const amount = Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : null;
  const currency =
    typeof rawAmount?.currency_code === "string" && rawAmount.currency_code.trim()
      ? rawAmount.currency_code.trim().toUpperCase()
      : null;

  return { referenceId, customId, amount, currency };
}

/**
 * Comprueba que el monto y la moneda capturados coincidan con lo cotizado en
 * el servidor (tolerancia de < 1 centavo por redondeos de punto flotante).
 */
export function matchesExpectedPayment(opts: {
  actualAmount: number | null;
  actualCurrency: string | null;
  expectedAmount: number;
  expectedCurrency: string;
}): boolean {
  if (opts.actualAmount == null || !opts.actualCurrency) return false;
  if (!Number.isFinite(opts.expectedAmount) || opts.expectedAmount <= 0) return false;
  const sameCurrency =
    opts.actualCurrency.trim().toUpperCase() === opts.expectedCurrency.trim().toUpperCase();
  if (!sameCurrency) return false;
  return Math.abs(opts.actualAmount - opts.expectedAmount) < 0.01;
}
