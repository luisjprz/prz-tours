/**
 * Encabezado de sección reutilizable: etiqueta pequeña + título + subtítulo.
 */
type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
};

export function SectionHeading({ eyebrow, title, subtitle, align = "center", as = "h2" }: Props) {
  const alignClass = align === "center" ? "text-center mx-auto" : "text-left";
  const Tag = as;
  return (
    <div className={`max-w-2xl ${alignClass}`}>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coral-600">
          {eyebrow}
        </p>
      )}
      <Tag className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
        {title}
      </Tag>
      {subtitle && (
        <p className="mt-3 text-base leading-relaxed text-ink-500">{subtitle}</p>
      )}
    </div>
  );
}
