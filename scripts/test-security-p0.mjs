import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

import {
  extractPayPalCaptureDetails,
  isValidPayPalOrderId,
  matchesExpectedPayment,
} from "../src/lib/payments/paypal-validation.ts";
import {
  checkRateLimit,
  resetRateLimitsForTests,
  verifyTurnstileIfConfigured,
} from "../src/lib/security/rate-limit.ts";

// Importar escapeHtml sin disparar `server-only` / `@/lib/...` mediante loader ligero o evaluación directa
const emailSrc = readFileSync(new URL("../src/lib/notify/email.ts", import.meta.url), "utf8");
const escapeMatch = emailSrc.match(/export function escapeHtml\(value: string\): string \{([\s\S]*?)\n\}/);
if (!escapeMatch) throw new Error("escapeHtml not found in src/lib/notify/email.ts");
const escapeHtml = new Function("value", escapeMatch[1]);

test("SEC-04: escapeHtml neutraliza etiquetas HTML, comillas y scripts en correos", () => {
  const payload = `<img src=x onerror="alert('xss')">&<b>hola</b>`;
  const escaped = escapeHtml(payload);
  assert.equal(escaped.includes("<"), false);
  assert.equal(escaped.includes(">"), false);
  assert.equal(escaped.includes('"'), false);
  assert.equal(escaped.includes("'"), false);
  assert.equal(
    escaped,
    "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&lt;b&gt;hola&lt;/b&gt;",
  );
});

test("SEC-01/05: valida orderID PayPal y rechaza montos o monedas alterados", () => {
  assert.equal(isValidPayPalOrderId("5O190127TN364715T"), true);
  assert.equal(isValidPayPalOrderId("../../v1/payouts"), false);
  assert.equal(isValidPayPalOrderId("ORDER123?foo=bar"), false);
  assert.equal(isValidPayPalOrderId("abc"), false);

  const paypalBody = {
    purchase_units: [
      {
        reference_id: "PRZ-2026-0042",
        custom_id: "PRZ-2026-0042",
        payments: {
          captures: [
            {
              status: "COMPLETED",
              amount: { currency_code: "USD", value: "50.00" },
            },
          ],
        },
      },
    ],
  };

  const details = extractPayPalCaptureDetails(paypalBody);
  assert.equal(details.referenceId, "PRZ-2026-0042");
  assert.equal(details.amount, 50);
  assert.equal(details.currency, "USD");

  assert.equal(
    matchesExpectedPayment({
      actualAmount: details.amount,
      actualCurrency: details.currency,
      expectedAmount: 50,
      expectedCurrency: "USD",
    }),
    true,
  );
  // Monto alterado (ej. orden de $1 para reserva de $50)
  assert.equal(
    matchesExpectedPayment({
      actualAmount: 1,
      actualCurrency: "USD",
      expectedAmount: 50,
      expectedCurrency: "USD",
    }),
    false,
  );
  // Moneda alterada
  assert.equal(
    matchesExpectedPayment({
      actualAmount: 50,
      actualCurrency: "DOP",
      expectedAmount: 50,
      expectedCurrency: "USD",
    }),
    false,
  );
});

test("SEC-02: DELETE ... RETURNING consume pending_booking una sola vez de forma atómica", () => {
  const db = new DatabaseSync(":memory:");
  const migration = readFileSync(
    new URL("../migrations/0012_pending_bookings.sql", import.meta.url),
    "utf8",
  );
  db.exec(migration);

  db.prepare(
    `INSERT INTO pending_bookings (paypal_order_id, payload, expires_at)
     VALUES (?, ?, datetime('now', '+1800 seconds'))`,
  ).run("ORDER_ATOMIC_12345", JSON.stringify({ userId: 7, amount: 50, currency: "USD" }));

  const consumeStmt = db.prepare(
    `DELETE FROM pending_bookings
     WHERE paypal_order_id = ? AND expires_at > datetime('now')
     RETURNING payload`,
  );

  const first = consumeStmt.all("ORDER_ATOMIC_12345");
  const second = consumeStmt.all("ORDER_ATOMIC_12345");

  assert.equal(first.length, 1);
  assert.equal(JSON.parse(first[0].payload).amount, 50);
  assert.equal(second.length, 0);

  // Expirada tampoco se consume
  db.prepare(
    `INSERT INTO pending_bookings (paypal_order_id, payload, expires_at)
     VALUES (?, ?, datetime('now', '-60 seconds'))`,
  ).run("ORDER_EXPIRED_12345", JSON.stringify({ userId: 7, amount: 50, currency: "USD" }));
  assert.equal(consumeStmt.all("ORDER_EXPIRED_12345").length, 0);
});

test("SEC-03: rate limiting y Turnstile opcional no rompen tests locales", async () => {
  resetRateLimitsForTests();
  for (let i = 0; i < 3; i++) {
    const r = checkRateLimit("contact:1.2.3.4", { limit: 3, windowMs: 60_000, now: 1000 });
    assert.equal(r.allowed, true);
  }
  const blocked = checkRateLimit("contact:1.2.3.4", { limit: 3, windowMs: 60_000, now: 2000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const skipped = await verifyTurnstileIfConfigured(undefined, null, "1.2.3.4");
  assert.equal(skipped.ok, true);
  assert.equal(skipped.skipped, true);

  const missingToken = await verifyTurnstileIfConfigured("turnstile-secret-real", "", "1.2.3.4");
  assert.equal(missingToken.ok, false);
});

test("PR-20: API hardening (WebAuthn rate limit, media key traversal/prefix, PayPal return orderID)", () => {
  const webauthnSrc = readFileSync(
    new URL("../src/app/api/webauthn/login/options/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(webauthnSrc, /checkRateLimit\(/);
  assert.match(webauthnSrc, /status:\s*429/);

  const paypalReturnSrc = readFileSync(
    new URL("../src/app/api/paypal/return/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(paypalReturnSrc, /isValidPayPalOrderId\(orderID\)/);

  const mediaSrc = readFileSync(
    new URL("../src/app/api/media/[...key]/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(mediaSrc, /ALLOWED_MEDIA_PREFIXES/);
  assert.match(mediaSrc, /X-Content-Type-Options":\s*"nosniff"/);

  const fnMatch = mediaSrc.match(
    /const ALLOWED_MEDIA_PREFIXES = new Set\(([\s\S]*?)\);\s*\n\s*function sanitizeMediaObjectKey\(segments: string\[\]\): string \| null \{([\s\S]*?)\n\}/,
  );
  assert.ok(fnMatch, "sanitizeMediaObjectKey not found");
  const buildSanitizer = new Function(
    `const ALLOWED_MEDIA_PREFIXES = new Set(${fnMatch[1]}); return function sanitizeMediaObjectKey(segments) {${fnMatch[2]} };`,
  );
  const sanitize = buildSanitizer();
  assert.equal(sanitize(["tours", "abc-123.jpg"]), "tours/abc-123.jpg");
  assert.equal(sanitize(["secrets", "abc-123.jpg"]), null);
  assert.equal(sanitize(["tours", "../secret.jpg"]), null);
  assert.equal(sanitize(["tours", "sub", "abc.jpg"]), null);
});

