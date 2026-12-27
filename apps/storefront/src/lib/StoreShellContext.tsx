"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { StorefrontMeta } from "@store-builder/api-client";
import { announcementOf, type StoreAnnouncement } from "./storeAnnouncement";
import {
  readFooterShell,
  readHeaderShell,
  type FooterShell,
  type HeaderShell,
  type ShellOverride,
} from "./storeShell";

export type { ShellOverride };

interface ShellOverrideState {
  override: ShellOverride | null;
  setOverride: (next: ShellOverride | null) => void;
}

const ShellOverrideContext = createContext<ShellOverrideState | null>(null);

/**
 * Holds the website editor's unsaved header/footer settings while its preview
 * is open (see ShellOverride in lib/storeShell.ts). Only the preview bridge
 * (components/preview/PreviewBridge) ever sets one; on a shopper's page it
 * stays null and the header and footer render from the store's saved
 * themeSettings, exactly as before.
 */
export function StoreShellProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<ShellOverride | null>(null);
  const value = useMemo(() => ({ override, setOverride }), [override]);
  return <ShellOverrideContext value={value}>{children}</ShellOverrideContext>;
}

const noop = () => {};

/** For the preview bridge: show these (unsaved) settings instead of the saved ones. */
export function useSetShellOverride(): (next: ShellOverride | null) => void {
  return useContext(ShellOverrideContext)?.setOverride ?? noop;
}

export interface StoreShell {
  header: HeaderShell;
  footer: FooterShell;
  announcement: StoreAnnouncement | null;
}

/**
 * The editor's unsaved store fonts (`themeSettings.fonts`, lib/storeFonts.ts):
 * undefined while nothing overrides them — every page a shopper sees — and
 * null for "none picked".
 */
export function useStoreFontsOverride(): Record<string, unknown> | null | undefined {
  const override = useContext(ShellOverrideContext)?.override ?? null;
  return override && override.fonts !== undefined ? override.fonts : undefined;
}

/** The settings of the bar along the bottom of a phone (lib/phoneBar.ts): the editor's unsaved ones in its preview, else the saved ones. */
export function usePhoneBarSettings(store: StorefrontMeta): Record<string, unknown> {
  const live = useContext(ShellOverrideContext)?.override?.phoneBar;
  const saved = (store.themeSettings ?? {}) as Record<string, unknown>;
  return live ? { ...saved, ...live } : saved;
}

/** The Template look this store shows right now (lib/xsTokens.ts): the editor's unsaved one in its preview, else the saved one. */
export function useXsTokensSource(store: StorefrontMeta): unknown {
  const live = useXsTokensOverride();
  return live !== undefined ? live : store.themeSettings?.xsTokens;
}

/** The editor's unsaved Template look: undefined on every page a shopper sees, null for "the template's own". */
export function useXsTokensOverride(): unknown {
  return useContext(ShellOverrideContext)?.override?.tokens;
}

/** The header, footer and announcement bar this store shows right now. */
export function useStoreShell(store: StorefrontMeta): StoreShell {
  const override = useContext(ShellOverrideContext)?.override ?? null;
  return useMemo(() => {
    if (!override) {
      return {
        header: readHeaderShell(store.themeSettings),
        footer: readFooterShell(store.themeSettings),
        announcement: announcementOf(store),
      };
    }
    const themeSettings: Record<string, unknown> = { ...(store.themeSettings ?? {}) };
    if (override.header) themeSettings.header = override.header;
    else delete themeSettings.header;
    if (override.footer) themeSettings.footer = override.footer;
    else delete themeSettings.footer;
    return {
      header: readHeaderShell(themeSettings),
      footer: readFooterShell(themeSettings),
      // Through announcementOf itself, so the preview keeps its precedence rules.
      announcement: announcementOf({ ...store, themeSettings }),
    };
  }, [store, override]);
}
