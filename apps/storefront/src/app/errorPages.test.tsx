import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import GlobalError from "./global-error";
import StoreError from "./store/[workspaceId]/error";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a page that failed to load", () => {
  it.each([
    ["ar", "تعذّر تحميل هذه الصفحة", "حاول مرة أخرى"],
    ["en", "This page didn't load", "Try again"],
    ["fr", "Cette page ne s'est pas chargée", "Réessayer"],
  ] as const)("says so in the store's language, with a way to try again (%s)", async (locale, title, button) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(
      <StoreContextProvider locale={locale} store={{ currency: "EGP" } as StoreInfo}>
        <StoreError error={new Error("500")} retry={retry} />
      </StoreContextProvider>
    );
    expect((await screen.findByRole("alert")).textContent).toContain(title);
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("speaks both languages when the store itself could not be read", () => {
    const html = renderToStaticMarkup(<GlobalError error={new Error("500")} retry={() => {}} />);
    expect(html).toContain('<html lang="ar" dir="rtl"');
    expect(html).toContain("تعذّر فتح المتجر");
    expect(html).toContain("Try again");
  });
});
