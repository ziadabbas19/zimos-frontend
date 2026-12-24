import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { AppearanceSection } from "./AppearanceSection";

vi.mock("@/lib/features", async (importOriginal) => ({ ...(await importOriginal<object>()), PLAIN_LOOK_ENABLED: true }));

describe("Language and look in the plain look", () => {
  it("offers no glow colours: the page stays white", () => {
    renderWithProviders(<AppearanceSection />);
    expect(screen.queryByRole("group", { name: "Glow colours" })).not.toBeInTheDocument();
    // The rest of the look is still the merchant's to choose.
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
  });

  it("keeps the glass on the cards and takes only the colour behind them", () => {
    const css = readFileSync(join(__dirname, "../../theme/plain.css"), "utf8");
    for (const pool of ["brand", "violet", "pink", "peach", "sky"]) expect(css).toMatch(new RegExp(`--lg-bg-${pool}: transparent;`));
    expect(css).not.toMatch(/--lg-(sheen|edge|rim|fill):/);
    // An empty shadow is `0 0 #0000`: `none` would drop the whole list it sits in.
    expect(css).not.toMatch(/--shadow-[a-z]+: none/);
  });
});
