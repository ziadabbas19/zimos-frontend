import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OptionRenameDialog, looksLikeColours } from "./OptionRenameDialog";

afterEach(() => api.request.mockReset());

describe("renaming an option", () => {
  it("offers a better name for colours, and sends only what changed", async () => {
    api.request.mockResolvedValue({ product: {} });
    const onRenamed = vi.fn();
    const { user } = renderWithProviders(<OptionRenameDialog productId="p1" name="الخيار" values={["ازرق", "احمر"]} onClose={vi.fn()} onRenamed={onRenamed} />, { locale: "ar" });
    await user.click(screen.getByRole("button", { name: /هذه ألوان/ }));
    const blue = screen.getByLabelText("بدل «ازرق»");
    await user.clear(blue);
    await user.type(blue, "أزرق");
    await user.click(screen.getByRole("button", { name: "حفظ الأسماء" }));
    expect(api.request).toHaveBeenCalledWith(expect.stringContaining("/products/p1/options/rename"), { method: "POST", body: { option: "الخيار", name: "اللون", values: { ازرق: "أزرق" } } });
    expect(onRenamed).toHaveBeenCalled();
  });

  it("suggests the word in the language of the values", () => {
    renderWithProviders(<OptionRenameDialog productId="p1" name="الخيار" values={["ازرق"]} onClose={vi.fn()} onRenamed={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Call it “اللون”/ })).toBeInTheDocument();
  });

  it("knows colours from sizes", () => {
    expect(looksLikeColours("الخيار", ["ازرق", "نبيتي غامق", "L"])).toBe(true);
    expect(looksLikeColours("Size", ["M", "L"])).toBe(false);
    expect(looksLikeColours("اللون", ["ازرق"])).toBe(false);
  });
});
