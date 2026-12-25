import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@store-builder/ui";
import { IconOrders } from "@/components/icons";
import { Section } from "@/components/Section";
import { SidebarNav } from "@/components/shell/SidebarNav";
import { KpiCard } from "@/components/KpiCard";
import { StatusBadge } from "@/components/StatusBadge";
import { renderWithProviders } from "@/test/renderWithProviders";

const SRC = join(__dirname, "..");
const css = readFileSync(join(SRC, "components", "iconTile.css"), "utf8");

describe("the colours icons carry", () => {
  it("draws every icon in the same quiet ink, whatever it is about", () => {
    expect(css).not.toContain("data-tone");
    expect(css).not.toMatch(/#[0-9a-f]{6}/i);
    render(<StatusBadge value="delivered" />);
    expect(screen.getByText("Delivered").className).not.toContain("bg-success-soft");
  });

  it("colours the one figure that needs a look, and only while it does", () => {
    const tile = (alert: boolean) => {
      const { container, unmount } = renderWithProviders(<KpiCard label="Sold out" value={3} icon={<IconOrders />} alert={alert} />);
      const marked = container.querySelector(".icon-tile")!.hasAttribute("data-alert");
      unmount();
      return marked;
    };
    expect([tile(true), tile(false)]).toEqual([true, false]);
    expect(css).toMatch(/\.icon-tile\[data-alert\] \{[^}]*--color-accent-soft/);
  });

  it("loads the colours with the menu, which is on pages that draw no tile", () => {
    expect(SidebarNav).toBeTypeOf("function");
    expect(readFileSync(join(SRC, "components", "shell", "SidebarNav.tsx"), "utf8")).toContain('import "@/components/iconTile.css";');
  });

  it("puts a card's icon before its title, out of what a screen reader says", () => {
    render(<Section title="Orders by status" icon={IconOrders} tone="orange">rows</Section>);
    const heading = screen.getByRole("heading", { name: "Orders by status" });
    const icon = heading.parentElement!.querySelector("svg.icon-tone")!;
    expect(icon).toHaveAttribute("data-tone", "orange");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("the shared button", () => {
  it("says which variant it is: the glass rules pick buttons by it", () => {
    render(<><Button>Save</Button><Button variant="outline">Cancel</Button></>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-variant", "default");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-variant", "outline");
  });
});
