import { describe, expect, it } from "vitest";
import { sameLook, readStoreLook } from "../storeLook";
import { lookDraftOf, ownLookPatch, wholeLookDraft, withLookDraft } from "./lookDraft";

const live = { logoUrl: null, themeSettings: { primaryColor: "#e8415b", tracking: { ga: "G-1" } } };

describe("the store look's draft", () => {
  it("opens on the live look when nothing waits", () => {
    expect(sameLook(withLookDraft(live, null), readStoreLook(live))).toBe(true);
    expect(sameLook(withLookDraft(live, undefined), readStoreLook(live))).toBe(true);
  });

  it("opens on what was being edited", () => {
    const base = readStoreLook(live);
    const edited = { ...base, logoUrl: "https://cdn.test/logo.png" };
    expect(sameLook(withLookDraft(live, lookDraftOf(edited, base)), edited)).toBe(true);
  });

  it("keeps what changed live since, where the draft never touched it", () => {
    const base = readStoreLook(live);
    const draft = lookDraftOf({ ...base, logoUrl: "https://cdn.test/logo.png" }, base);
    const since = { ...live, themeSettings: { ...live.themeSettings, primaryColor: "#112233" } };
    const opened = withLookDraft(since, draft);
    expect(opened.logoUrl).toBe("https://cdn.test/logo.png");
    expect(sameLook({ ...opened, logoUrl: base.logoUrl }, readStoreLook(since))).toBe(true);
  });

  it("goes live without putting back what another tab put live since", () => {
    const base = readStoreLook(live);
    const mine = { ...base, secondaryColor: "#445566" };
    const now = { ...live.themeSettings, primaryColor: "#112233", header: { layout: "x" } };
    const patch = ownLookPatch(now, mine, base);
    expect(patch.themeSettings).toMatchObject({ primaryColor: "#112233", secondaryColor: "#445566", header: { layout: "x" }, tracking: { ga: "G-1" } });
    // The logo was not touched here, so the save says nothing about it.
    expect(patch).not.toHaveProperty("logoUrl");
    expect(ownLookPatch(now, { ...base, logoUrl: "https://cdn.test/logo.png" }, base).logoUrl).toBe("https://cdn.test/logo.png");
  });

  it("keeps a copy's look whole, whatever the store changes to", () => {
    const kept = readStoreLook(live);
    const later = { logoUrl: "https://cdn.test/new.png", themeSettings: { primaryColor: "#000000", secondaryColor: "#ffffff", storeWords: { ar: {} } } };
    expect(sameLook(withLookDraft(later, wholeLookDraft(kept)), kept)).toBe(true);
  });

  it("keeps the imported template a copy wears, or that it wears none, whatever the store takes since", () => {
    const wearing = (xsLook: string) => ({ ...live, themeSettings: { ...live.themeSettings, xsLook } });
    const kept = wholeLookDraft(readStoreLook(wearing("nova")));
    expect(withLookDraft(wearing("atlas"), kept).xsLook).toBe("nova");
    expect(withLookDraft(wearing("atlas"), wholeLookDraft(readStoreLook(live))).xsLook).toBeUndefined();
  });

  it("puts live the template it wears, and never one another tab took off or on since", () => {
    const base = readStoreLook(live);
    expect(ownLookPatch({}, { ...base, xsLook: "nova" }, base).themeSettings.xsLook).toBe("nova");
    expect(ownLookPatch({ xsLook: "atlas" }, { ...base, secondaryColor: "#445566" }, base).themeSettings.xsLook).toBe("atlas");
    expect(ownLookPatch({}, { ...base, xsLook: "nova", secondaryColor: "#445566" }, { ...base, xsLook: "nova" }).themeSettings).not.toHaveProperty("xsLook");
  });

  it("keeps all an imported template brings to the header, the footer and the rest", () => {
    const files = import.meta.glob<{ default: unknown }>("../../templates/generated/console/xs-*.json", { eager: true });
    const shellIn = (value: unknown): Record<string, unknown> | null => {
      if (!value || typeof value !== "object") return null;
      const settings = (value as { themeSettings?: Record<string, unknown> }).themeSettings;
      if (typeof settings?.xsLook === "string") return settings;
      for (const inner of Object.values(value)) {
        const found = shellIn(inner);
        if (found) return found;
      }
      return null;
    };
    const shells = Object.entries(files).map(([file, json]) => [file, shellIn(json.default)] as const).filter((entry) => entry[1] !== null);
    expect(shells.length).toBeGreaterThan(20);
    for (const [file, themeSettings] of shells) {
      expect(wholeLookDraft(readStoreLook({ logoUrl: null, themeSettings: themeSettings! })).look.themeSettings, file).toMatchObject(themeSettings!);
    }
  });
});
