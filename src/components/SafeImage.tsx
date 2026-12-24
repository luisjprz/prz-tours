/**
 * `next/image` que sabe cuándo no debe optimizar.
 *
 * Para todo lo que vive en el proyecto (`/img/…`) se comporta exactamente
 * como el `Image` de Next.
 *
 * Para las fotos subidas por el panel, que están en ImageKit, deja la URL
 * intacta y añade la transformación de tamaño (`tr:w-…,q-…,f-auto`) para que
 * sea el propio ImageKit el que redimensione y sirva en WebP o AVIF.
 *
 * ¿Por qué? ImageKit rechaza (`403 Blocked`) las peticiones que salen de un
 * Worker de Cloudflare, que es justo lo que hace el optimizador de Next al
 * ejecutarse en el Worker. Y aunque las aceptara, sería peor: ImageKit ya
 * optimiza, así que pasar por Next sería descargar la foto dos veces.
 */
"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";

import { imageKitTransform, isImageKitUrl } from "@/lib/media/imagekit-url";

/** El `src` como texto, si lo es. Los imports estáticos no se tocan. */
function asUrl(src: ImageProps["src"]): string | null {
  if (typeof src === "string") return src;
  // `StaticImport` es un objeto con la ruta; los imports compilados de Next
  // llegan como `{ src: string }`.
  const posible = src as { src?: unknown };
  return typeof posible?.src === "string" ? posible.src : null;
}

function imageKitLoader({ src, width, quality }: ImageLoaderProps): string {
  return imageKitTransform(src, { width, quality: quality ?? 75 });
}

export function SafeImage(props: ImageProps) {
  // `alt` y `src` se sacan del resto a propósito: el aviso de accesibilidad
  // no ve las props que llegan por `...rest` y se quejaría de un <img> sin
  // texto alternativo aunque sí lo lleve.
  const { src, alt, sizes, quality, ...rest } = props;
  const url = asUrl(src);

  if (!url || !isImageKitUrl(url)) {
    return <Image src={src} alt={alt} sizes={sizes} quality={quality} {...rest} />;
  }

  return (
    <Image
      {...rest}
      src={src}
      loader={imageKitLoader}
      alt={alt}
      sizes={sizes}
      quality={quality}
    />
  );
}