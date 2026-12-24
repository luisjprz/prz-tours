/**
 * GET /api/media/[...key] — sirve imágenes del bucket R2 `MEDIA`.
 *
 * Público con caché larga (las claves llevan UUID, así que son inmutables).
 * Si el bucket no existe o la clave no se encuentra, 404.
 */
import { NextResponse, type NextRequest } from "next/server";

import { getMediaBucket } from "@/lib/db/client";

type Props = {
  params: Promise<{ key: string[] }>;
};

const ALLOWED_MEDIA_PREFIXES = new Set([
  "tours",
  "gallery",
  "blog",
  "avatars",
  "uploads",
  "hero",
  "transfers",
  "testimonials",
]);

function sanitizeMediaObjectKey(segments: string[]): string | null {
  if (segments.length !== 2) return null;
  if (segments.some((s) => !s || s === "." || s === ".." || s.includes("..") || s.includes("\\"))) {
    return null;
  }
  if (!ALLOWED_MEDIA_PREFIXES.has(segments[0])) return null;
  const objectKey = `${segments[0]}/${segments[1]}`;
  if (!/^[a-z0-9-]+\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.test(objectKey)) {
    return null;
  }
  return objectKey;
}

export async function GET(_request: NextRequest, { params }: Props) {
  const { key } = await params;
  const objectKey = sanitizeMediaObjectKey(key);
  if (!objectKey) {
    return new NextResponse("Not found", { status: 404 });
  }

  const bucket = await getMediaBucket();
  if (!bucket) return new NextResponse("Not found", { status: 404 });

  const object = await bucket.get(objectKey);
  if (!object) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(object.body, {
    headers: {
      "Content-Type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
