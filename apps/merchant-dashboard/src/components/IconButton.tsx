import type { ComponentProps } from "react";
import { Link } from "react-router-dom";
import { Button, ZLoader, cn } from "@store-builder/ui";
import type { IconComponent } from "@/components/icons";

type ButtonProps = ComponentProps<typeof Button>;

/**
 * An action everyone knows by its picture (edit, delete, copy, refresh,
 * download), drawn without its word. The word is on hover and is what a screen
 * reader says. An action that needs reading (save, confirm, delete for good)
 * keeps a worded <Button>.
 *
 * `to` / `href` make it a link; `busy` swaps the icon for the loader.
 */
export function IconButton({
  icon: Glyph,
  label,
  to,
  href,
  busy = false,
  variant = "ghost",
  className,
  title,
  ...props
}: Omit<ButtonProps, "children" | "size" | "asChild" | "render" | "aria-label" | "title"> & {
  icon: IconComponent;
  label: string;
  title?: string;
  to?: string;
  /** A page outside the dashboard: opens in a new tab. */
  href?: string;
  busy?: boolean;
}) {
  const face = busy ? <ZLoader size="sm" aria-hidden /> : <Glyph aria-hidden />;
  return (
    <Button
      type={to || href ? undefined : "button"}
      variant={variant}
      size="icon-sm"
      aria-label={label}
      title={title ?? label}
      aria-busy={busy || undefined}
      data-slot="icon-button"
      // 44px under a finger, compact under a mouse.
      className={cn("pointer-coarse:size-11", className)}
      render={to ? <Link to={to}>{face}</Link> : href ? <a href={href} target="_blank" rel="noreferrer">{face}</a> : undefined}
      {...props}
    >
      {face}
    </Button>
  );
}
