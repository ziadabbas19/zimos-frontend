import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@store-builder/ui";
import { IconOrders } from "@/components/icons";
import { Section } from "@/components/Section";
import { SidebarNav } from "@/components/shell/SidebarNav";
import { NAV_ITEMS } from "@/lib/navigation";
import { PANEL_CATALOG } from "@/pages/home/panelCatalog";

const SRC = join(__dirname, "..");
const css = readFileSync(join(SRC, "components", "iconTile.css"), "utf8");
const written = new Set(["blue", ...[...css.matchAll(/data-tone="(\w+)"/g)].map((match) => match[1])]);

describe("the colours icons carry", () => {
  it("has a colour written for every tone the menu and Home's panels use", () => {
    for (const { tone } of [...NAV_ITEMS, ...PANEL_CATALOG]) if (tone) expect(written).toContain(tone);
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
