"use client";

import { useCallback, useSyncExternalStore, type MouseEvent } from "react";
import { animateThemeChange } from "@store-builder/ui/theme-reveal";
import { useI18n } from "@/i18n/provider";
import { writeThemeCookie, type SiteTheme } from "@/lib/theme-cookie";
import { Moon, Sun } from "./icons";

type Theme = SiteTheme;

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function domTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(theme: Theme) {
  const el = document.documentElement;
  el.classList.toggle("dark", theme === "dark");
  el.style.colorScheme = theme;
}

// Subscribers in this tab — `storage` events only fire in *other* tabs.
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);

  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => {
    if (storedTheme() !== null) return; // an explicit choice wins over the OS
    apply(mq.matches ? "dark" : "light");
    emit();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== "theme") return;
    apply(storedTheme() ?? (mq.matches ? "dark" : "light"));
    emit();
  };

  mq.addEventListener("change", onMedia);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    mq.removeEventListener("change", onMedia);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Put the theme back on <html>. Switching the language mounts the other
 * language's root layout, and React rebuilds <html>'s attributes from its
 * props — the class the pre-paint script set is gone. Same choice as that
 * script: the stored one, else the system's.
 */
export function restoreTheme(): void {
  apply(storedTheme() ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  emit();
}

/** The light/dark switch of the header, its sheet and the footer. */
export function ThemeToggle({ className = "lz-icon" }: { className?: string }) {
  const { dict } = useI18n();

  // The server snapshot is a stable "light" so SSR and the first client render
  // agree; React then re-renders with the real value the pre-paint script set.
  const theme = useSyncExternalStore<Theme>(subscribe, domTheme, () => "light");

  const toggle = useCallback(() => {
    const next: Theme = domTheme() === "dark" ? "light" : "dark";
    apply(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode — the pre-paint script falls back to the system theme */
    }
    // The dashboard's sign-in and sign-up screens (another host) open in the same theme.
    writeThemeCookie(next);
    emit();
  }, []);

  // The new theme grows over the old one as a circle from where the button was pressed (@store-builder/ui/theme-reveal).
  const onClick = useCallback((event: MouseEvent<HTMLButtonElement>) => animateThemeChange(event, toggle), [toggle]);

  const label = theme === "dark" ? dict.nav.switchToLight : dict.nav.switchToDark;

  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={className}>
      {/* Both are drawn and CSS shows the one for the theme, so the icon is right in the first paint. */}
      <Moon size={20} className="lz-when-light" />
      <Sun size={20} className="lz-when-dark" />
    </button>
  );
}
