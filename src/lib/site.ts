/**
 * Datos del negocio que se usan como fallback cuando la BD no responde.
 *
 * El valor real vive en la tabla `settings` (editable desde el panel);
 * estas constantes solo se usan si la consulta falla.
 *
 * El número de WhatsApp de trabajo actual es 18094812250. Para cambiarlo de
 * forma permanente, edítalo en el panel (/admin/settings, clave `whatsapp`)
 * o en `scripts/seed-data.mjs` antes de re-sembrar.
 */
export const DEFAULT_WHATSAPP = "18094812250";

export const DEFAULT_PHONE_DISPLAY = "+1 (809) 481-2250";

/** Buzón del dominio: correo de contacto y reply_to por defecto. */
export const DEFAULT_EMAIL = "asistencia@perez-tours.com";

/** Redes sociales públicas limpias usadas como fallback cuando la BD no responde. */
export const DEFAULT_FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61556984834291";
export const DEFAULT_TIKTOK_URL = "https://www.tiktok.com/@pereztoursandtransfer";

/** Perfiles externos verificados de reseñas (Viator, TripAdvisor, Google). */
export const VERIFIED_REVIEW_PROFILES = {
  viator: "https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3",
  tripadvisor:
    "https://www.tripadvisor.com/Attraction_Review-g147290-d34080113-Reviews-Perez_Tours_and_Transfer-Puerto_Plata_Puerto_Plata_Province_Dominican_Republic.html",
  google: "https://share.google/YRgziP7kHZ8Yu1iYA",
} as const;

/** Elimina query params de rastreo (ej. `?_r=1&_t=...`) de URLs de TikTok. */
export function sanitizeTikTokUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    if (u.hostname.toLowerCase().includes("tiktok.com")) {
      u.search = "";
      u.hash = "";
    }
    return u.toString();
  } catch {
    return trimmed.split("?")[0]?.split("#")[0] ?? trimmed;
  }
}
