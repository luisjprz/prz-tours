/**
 * Protección ligera anti-abuso para Cloudflare Workers / Next.js (SEC-03):
 * - Rate limiting en memoria por isolate (sin timers globales).
 * - Verificación opcional de Cloudflare Turnstile si `TURNSTILE_SECRET_KEY`
 *   está configurado en el entorno; si falta, no rompe flujos ni tests locales.
 */

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 2000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Aplica un límite de ventana fija por clave (`namespace:ip-or-user`).
 */
export function checkRateLimit(
  key: string,
  opts: { limit: number; windowMs: number; now?: number },
): RateLimitResult {
  const now = opts.now ?? Date.now();

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - 1),
      retryAfterSeconds: Math.ceil(opts.windowMs / 1000),
    };
  }

  if (existing.count >= opts.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/** Solo para tests unitarios. */
export function resetRateLimitsForTests(): void {
  buckets.clear();
}

/**
 * Verifica el token de Cloudflare Turnstile cuando `secret` está configurado.
 * Si `secret` está vacío o no existe, devuelve `{ ok: true, skipped: true }`.
 */
export async function verifyTurnstileIfConfigured(
  secret: string | undefined,
  token: string | null | undefined,
  remoteIp?: string | null,
): Promise<{ ok: boolean; skipped?: boolean }> {
  const trimmedSecret = secret?.trim();
  if (!trimmedSecret) return { ok: true, skipped: true };

  const trimmedToken = typeof token === "string" ? token.trim() : "";
  if (!trimmedToken) return { ok: false };

  try {
    const form = new URLSearchParams();
    form.set("secret", trimmedSecret);
    form.set("response", trimmedToken);
    if (remoteIp) form.set("remoteip", remoteIp);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return { ok: data?.success === true };
  } catch {
    return { ok: false };
  }
}
