import { describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ELEMENT_SPECS } from "./blocks";
import { ElementField } from "./inspector/ElementFields";

/**
 * A setting added to a band after stores had it: the storefront takes a band
 * without it as on, so its switch shows on, and one press turns it off.
 */
describe("a switch that is on until it is turned off", () => {
  it.each([
    ["xs_products", "showMore"],
    ["xs_slider", "veil"],
  ] as const)("%s %s", async (type, key) => {
    const spec = ELEMENT_SPECS[type].fields.find((field) => field.key === key)!;
    const onChange = vi.fn();
    const draw = (props: Record<string, unknown>) => renderWithProviders(<ElementField elementType={type} spec={spec} props={props} onChange={onChange} />);
    const { user } = draw({});
    expect(screen.getByRole("switch")).toBeChecked();
    await user.click(screen.getByRole("switch"));
    expect(onChange).toHaveBeenCalledWith(key, false);
    cleanup();
    draw({ [key]: false });
    expect(screen.getByRole("switch")).not.toBeChecked();
  });
});
