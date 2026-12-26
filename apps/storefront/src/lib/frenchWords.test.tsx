// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import type { StoreInfo } from "./StoreContext";

// Every test starts as a browser does: the French words not here yet.
beforeEach(() => vi.resetModules());
afterEach(cleanup);

async function page() {
  const [{ StoreContextProvider, useStore }, i18n] = await Promise.all([import("./StoreContext"), import("./i18n")]);
  const Words = () => <p>{useStore().t.common.cart}</p>;
  const at = (locale: "ar" | "en" | "fr", inside: ReactNode = <Words />) => (
    <StoreContextProvider locale={locale} store={{ currency: "EGP" } as StoreInfo}>{inside}</StoreContextProvider>
  );
  return { at, Words, i18n };
}

describe("the words a page brings", () => {
  it("draws an Arabic or English page at once and leaves French out", async () => {
    const { at, i18n } = await page();
    render(at("en"));
    expect(screen.getByText("Cart")).toBeTruthy();
    expect(i18n.hasFrench()).toBe(false);
  });

  it("holds a French page until its words are here", async () => {
    const { at, i18n } = await page();
    await act(async () => {
      render(at("fr"));
    });
    expect(await screen.findByText("Panier")).toBeTruthy();
    expect(i18n.hasFrench()).toBe(true);
  });

  it("goes on in English when the words cannot be downloaded", async () => {
    vi.doMock("./i18nFr", () => {
      throw new Error("offline");
    });
    try {
      const { at, i18n } = await page();
      await act(async () => {
        render(at("fr"));
      });
      expect(await screen.findByText("Cart")).toBeTruthy();
      expect(i18n.hasFrench()).toBe(false);
    } finally {
      vi.doUnmock("./i18nFr");
    }
  });

  it("keeps the page's state when the shopper changes to French", async () => {
    const { at, Words } = await page();
    let made = 0;
    function Kept() {
      const [id] = useState(() => ++made);
      return <b>kept {id}</b>;
    }
    const inside = <><Kept /><Words /></>;
    const view = render(at("ar", inside));
    await act(async () => view.rerender(at("fr", inside)));
    expect(await screen.findByText("Panier")).toBeTruthy();
    expect(screen.getByText("kept 1")).toBeTruthy();
  });
});
