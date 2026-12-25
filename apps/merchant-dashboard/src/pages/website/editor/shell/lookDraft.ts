import type { WebsiteLookDraft, WebsiteLookPart, Workspace } from "@store-builder/api-client";
import { lookToWorkspacePatch, readStoreLook, type StoreLook } from "../storeLook";

/**
 * The store look as a draft (websites.look_draft). It is kept as the editor
 * would save it, beside what was live when it was started, so that opening it
 * later lays only the merchant's own changes over the store as it is by then:
 * a colour saved from Settings, or a template taken in between, is not put
 * back by a draft that never touched it.
 */

type Live = Pick<Workspace, "themeSettings" | "logoUrl"> | null;

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

const partOf = (look: StoreLook): WebsiteLookPart => lookToWorkspacePatch(look.xsLook ? { xsLook: look.xsLook } : {}, look);

export function lookDraftOf(look: StoreLook, live: StoreLook): WebsiteLookDraft {
  return { look: partOf(look), base: partOf(live) };
}

/**
 * What puts the look live over the store as it is at that moment, `current`.
 * Only what differs from `base`, the live look the editor knew, is the
 * merchant's: the rest stays as it is by now, or a look published from
 * another tab would be put back by one that never touched it.
 */
export function ownLookPatch(current: Record<string, unknown>, look: StoreLook, base: StoreLook): ReturnType<typeof lookToWorkspacePatch> {
  const patch = lookToWorkspacePatch(current, look);
  const mine = partOf(look);
  const known = partOf(base);
  const themeSettings: Record<string, unknown> = { ...patch.themeSettings };
  for (const key of LOOK_KEYS) {
    if (!same(mine.themeSettings[key], known.themeSettings[key])) continue;
    if (current[key] === undefined) delete themeSettings[key];
    else themeSettings[key] = current[key];
  }
  const { logoUrl, ...rest } = { ...patch, themeSettings };
  return (same(mine.logoUrl, known.logoUrl) ? rest : { ...rest, logoUrl }) as ReturnType<typeof lookToWorkspacePatch>;
}

/** Every key of `themeSettings` the look writes (Backend siteCopies.js LOOK_KEYS). */
const LOOK_KEYS = [
  "storeTheme", "primaryColor", "primaryColorSource", "primaryColorDark", "secondaryColor", "fontFamily", "cornerRadius",
  "header", "footer", "storePages", "xsLook", "xsTokens", "storeWords", "fonts",
];

/**
 * The look of a kept copy, kept whole: its base is one no look can equal, so
 * every key is the copy's own and nothing the live store changes meanwhile
 * shows through it.
 */
export function wholeLookDraft(look: StoreLook): WebsiteLookDraft {
  return { look: partOf(look), base: { logoUrl: "", themeSettings: Object.fromEntries(LOOK_KEYS.map((key) => [key, ""])) } };
}

/** The look to open the editor on: what is live, with the draft's own changes over it. */
export function withLookDraft(live: Live, draft: WebsiteLookDraft | null | undefined): StoreLook {
  if (!live || !draft?.look?.themeSettings || !draft.base?.themeSettings) return readStoreLook(live);
  const { look, base } = draft;
  const themeSettings: Record<string, unknown> = { ...(live.themeSettings ?? {}) };
  for (const key of new Set([...Object.keys(look.themeSettings), ...Object.keys(base.themeSettings)])) {
    if (same(look.themeSettings[key], base.themeSettings[key])) continue;
    if (look.themeSettings[key] === undefined) delete themeSettings[key];
    else themeSettings[key] = look.themeSettings[key];
  }
  return readStoreLook({ themeSettings, logoUrl: same(look.logoUrl, base.logoUrl) ? live.logoUrl : look.logoUrl });
}
