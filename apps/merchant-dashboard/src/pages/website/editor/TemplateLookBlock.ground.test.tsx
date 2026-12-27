import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/renderWithProviders";
import { TemplateLookBlock } from "./TemplateLookBlock";
import { WornLookContext } from "./wornLook";

function renderBlock(look: string, saved?: Record<string, unknown>) {
  const onChange = vi.fn();
  const utils = renderWithProviders(
    <WornLookContext.Provider value={look}>
      <TemplateLookBlock saved={saved} onChange={onChange} />
    </WornLookContext.Provider>
  );
  return { ...utils, onChange };
}

describe("TemplateLookBlock: the page's colour", () => {
  it("saves the colour picked beside the rest of the look, and goes back to the template's", async () => {
    const { user, onChange } = renderBlock("23", { radius: 8 });
    expect(screen.getByRole("button", { name: "The template's" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Page colour #ffffff" }));
    expect(onChange).toHaveBeenLastCalledWith({ radius: 8, ground: "#ffffff" }, undefined);
    await user.click(screen.getByRole("button", { name: "The template's" }));
    expect(onChange).toHaveBeenLastCalledWith({ radius: 8 }, undefined);
  });

  it("takes a light colour from the picker, never one too dark to read on", () => {
    const { onChange } = renderBlock("23");
    const picker = screen.getByLabelText("Another page colour");
    fireEvent.change(picker, { target: { value: "#101010" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(picker, { target: { value: "#fdf6f6" } });
    expect(onChange).toHaveBeenLastCalledWith({ ground: "#fdf6f6" }, "template-look:ground");
  });

  it("is not offered on a template drawn on a dark ground", () => {
    renderBlock("19");
    expect(screen.queryByText("Page colour")).toBeNull();
  });
});
