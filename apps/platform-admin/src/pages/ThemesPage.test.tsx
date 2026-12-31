import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminThemeUpdate, adminThemesList } from "@store-builder/api-client";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { ThemesPage } from "./ThemesPage";

/** A theme's price is typed in its currency and kept in that currency's own smallest unit. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me" } }) }));
vi.mock("@store-builder/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@store-builder/api-client")>()),
  adminThemesList: vi.fn(),
  adminThemeUpdate: vi.fn(),
}));

const THEME = {
  key: "salon",
  name: { en: "Salon", ar: "" },
  description: { en: "", ar: "" },
  category: "beauty",
  kind: "store",
  tags: [],
  previewImages: [],
  position: 1,
  isActive: true,
  price: { amount: 4500, currency: "KWD" },
  storeCount: 0,
};

beforeEach(async () => {
  vi.mocked(adminThemesList).mockResolvedValue([THEME] as never);
  vi.mocked(adminThemeUpdate).mockResolvedValue({} as never);
  render(
    <LocaleProvider>
      <ToastProvider>
        <ThemesPage />
      </ToastProvider>
    </LocaleProvider>
  );
  fireEvent.click(await screen.findByRole("button", { name: /Edit/ }));
});
afterEach(() => vi.clearAllMocks());

const save = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: /Save/ }));

describe("a theme's price", () => {
  it("shows and saves in the currency's own unit", async () => {
    const dialog = screen.getByRole("dialog");
    const price = within(dialog).getByLabelText(/^Price/) as HTMLInputElement;
    expect(price.value).toBe("4.5");
    fireEvent.change(price, { target: { value: "5.25" } });
    save(dialog);
    await waitFor(() => expect(adminThemeUpdate).toHaveBeenCalled());
    expect(vi.mocked(adminThemeUpdate).mock.calls[0][2]).toMatchObject({ price: { amount: 5250, currency: "KWD" } });
  });

  it("asks for a whole currency code instead of failing on half of one", async () => {
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Currency/), { target: { value: "K" } });
    save(dialog);
    expect(await screen.findByText(/three letters/)).toBeTruthy();
    expect(adminThemeUpdate).not.toHaveBeenCalled();
  });
});
