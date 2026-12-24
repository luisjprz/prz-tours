import { NextResponse, type NextRequest } from "next/server";

import { getBookingByReference } from "@/lib/db/bookings";
import { getCurrentUser } from "@/lib/auth/dal";
import {
  capturePayPalOrder,
  getPayPalConfig,
} from "@/lib/payments/paypal";
import {
  extractPayPalCaptureDetails,
  isValidPayPalOrderId,
  matchesExpectedPayment,
} from "@/lib/payments/paypal-validation";
import { finishPendingBooking } from "@/lib/payments/paypal-capture";
import { sendBookingUpdateEmail } from "@/lib/notify/booking-email";

/**
 * POST /api/paypal/capture-order — captura el pago tras la aprobación del
 * cliente (lo llama el SDK de PayPal en `onApprove`).
 *
 * Dos flujos:
 * - Payment-first (nuevo): el orderID tiene una reserva pendiente guardada;
 *   se consume atómicamente y se crea la reserva real marcada como pagada.
 * - Legacy: la reserva ya existía (anticipo) y se busca por referencia,
 *   validando titularidad, correspondencia de orden, monto y moneda.
 */
export async function POST(request: NextRequest) {
  // 1) Exige sesión activa para cualquier captura desde el cliente.
  const session = await getCurrentUser().catch(() => null);
  if (!session) {
    return NextResponse.json({ error: "auth-required" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as
    | { orderID?: string; reference?: string }
    | null;
  const rawOrderID = typeof body?.orderID === "string" ? body.orderID.trim() : "";
  const reference =
    typeof body?.reference === "string" ? body.reference.trim().toUpperCase() : "";
  if (!isValidPayPalOrderId(rawOrderID)) {
    return NextResponse.json({ error: "missing-data" }, { status: 400 });
  }

  const cfg = await getPayPalConfig();
  if (!cfg) return NextResponse.json({ error: "not-configured" }, { status: 503 });

  try {
    const { status, body: paypalBody } = await capturePayPalOrder(cfg, rawOrderID);
    if (status !== "COMPLETED") {
      return NextResponse.json({ ok: false, status }, { status: 402 });
    }

    const details = extractPayPalCaptureDetails(paypalBody);

    // --- FLUJO PAYMENT-FIRST: consumir reserva pendiente y crear la real ---
    const pendingResult = await finishPendingBooking(rawOrderID, {
      expectedUserId: session.user.id,
      capturedAmount: details.amount,
      capturedCurrency: details.currency,
    });
    if (pendingResult.ok) {
      return NextResponse.json({ ok: true, reference: pendingResult.reference });
    }
    if (pendingResult.error === "forbidden") {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }
    if (pendingResult.error === "amount-mismatch") {
      return NextResponse.json({ ok: false, error: "amount-mismatch" }, { status: 409 });
    }

    // --- FLUJO LEGACY: si no hay pendiente, buscar por referencia con validación estricta ---
    const booking = reference ? await getBookingByReference(reference) : null;
    if (booking) {
      const isOwner = booking.user_id === session.user.id;
      const isAdmin = session.user.role === "admin";
      if (!isOwner && !isAdmin) {
        return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
      }

      // Idempotente: si ya está pagada, no volver a marcar.
      if (booking.payment_status === "paid") {
        return NextResponse.json({ ok: true, reference: booking.reference });
      }

      // La orden de PayPal debe referenciar explícitamente esta reserva.
      const matchesRef =
        details.referenceId === booking.reference ||
        details.customId === booking.reference;
      if (!matchesRef) {
        return NextResponse.json(
          { ok: false, error: "order-reference-mismatch" },
          { status: 409 },
        );
      }

      const expectedAmount =
        booking.deposit_due > 0 ? booking.deposit_due : booking.total_price;
      if (
        !matchesExpectedPayment({
          actualAmount: details.amount,
          actualCurrency: details.currency,
          expectedAmount,
          expectedCurrency: booking.currency,
        })
      ) {
        return NextResponse.json(
          { ok: false, error: "amount-mismatch" },
          { status: 409 },
        );
      }

      await markPaidLegacy(booking.reference);
      try {
        await sendBookingUpdateEmail(
          {
            reference: booking.reference,
            customer_name: booking.customer_name,
            customer_email: booking.customer_email,
            tour_title: booking.tour_title,
            transfer_label: booking.transfer_label,
            booked_for: booking.booked_for,
            pickup_time: booking.pickup_time,
            guests: booking.guests,
            total_price: booking.total_price,
            currency: booking.currency,
          },
          "paid",
          (booking.locale as "es" | "en") ?? "es",
        );
      } catch (err) {
        console.error("[paypal] no se pudo enviar el correo de pago:", err);
      }
      return NextResponse.json({ ok: true, reference: booking.reference });
    }

    return NextResponse.json(
      { ok: false, error: pendingResult.error ?? "no-booking" },
      { status: 404 },
    );
  } catch (err) {
    console.error("[paypal] fallo al capturar:", err);
    return NextResponse.json({ error: "capture-failed" }, { status: 502 });
  }
}

async function markPaidLegacy(reference: string): Promise<void> {
  const { markBookingPaidByReference } = await import("@/lib/db/bookings");
  await markBookingPaidByReference(reference);
}