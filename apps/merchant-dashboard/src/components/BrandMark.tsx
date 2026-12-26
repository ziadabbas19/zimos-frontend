import { useId, type ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { brandOf, type Brand } from "@/components/brandIcons";

/** The logo alone, in its own colours, decorative: for a place that already says the name. */
export function BrandLogo({ brand, className }: { brand: Brand; className?: string }) {
  const glowId = useId();
  return (
    <svg viewBox={brand.viewBox} aria-hidden focusable="false" className={cn("size-4 shrink-0", className)}>
      {brand.glow && (
        <radialGradient id={glowId} cx="0.27" cy="1.08" r="1.25">
          {brand.glow.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </radialGradient>
      )}
      {brand.paths.map(({ fill, d, outlined, shift, glow }, i) => (
        <path
          key={i}
          fill={glow ? `url(#${glowId})` : fill}
          d={d}
          transform={shift && `translate(${shift.join(" ")})`}
          {...(outlined ? { stroke: "currentColor", strokeWidth: 0.9 } : {})}
        />
      ))}
    </svg>
  );
}

/**
 * A service shown by its logo instead of its name. The name is on hover and is
 * what a screen reader says. A service with no logo keeps its name in words
 * (or `fallback`), so nothing is ever left blank.
 */
export function BrandMark({
  code,
  label,
  fallback,
  className,
}: {
  /** The service's code, name or address: "meta", "Claude", "l.instagram.com". */
  code: string;
  /** What it is called here, when that says more than the brand's name ("Meta ad"). */
  label?: string;
  fallback?: ReactNode;
  className?: string;
}) {
  const brand = brandOf(code);
  if (!brand) return <>{fallback ?? label ?? code}</>;
  const name = label ?? brand.name;
  return (
    <span role="img" aria-label={name} title={name} data-brand={brand.name} className="inline-flex shrink-0 align-middle text-ink">
      <BrandLogo brand={brand} className={cn("size-5", className)} />
    </span>
  );
}
