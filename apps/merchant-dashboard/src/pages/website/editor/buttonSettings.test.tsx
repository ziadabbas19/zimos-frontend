import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { PageElement, PageSection } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { sectionElements, sectionName } from "./blocks";
import { SectionInspector } from "./SectionInspector";

/** A section holding only a button: its size and its place are on the first page of its settings. */
function buttonSection(props: Record<string, unknown> = {}): PageSection {
  const button = { id: "e1", type: "button", props: { label: "Shop now", href: "/products", variant: "primary", ...props } };
  return { id: "s1", type: "section", rows: [{ id: "r1", type: "row", columns: [{ id: "c1", type: "column", span: 12, elements: [button] }] }] } as unknown as PageSection;
}

function open(start: PageSection) {
  const onChange = vi.fn<(section: PageSection) => void>();
  function Harness() {
    const [section, setSection] = useState(start);
    return (
      <SectionInspector
        section={section}
        onChange={(next) => {
          setSection(next);
          onChange(next);
        }}
        namedStyles={[]}
        onNamedStylesChange={() => undefined}
        onDelete={() => undefined}
        onDuplicate={() => undefined}
        onClose={() => undefined}
        focusElementId="e1"
        tab="content"
        onTabChange={() => undefined}
        onRequestImage={() => undefined}
        onFocusElementChange={() => undefined}
        variant="panel"
      />
    );
  }
  const view = renderWithProviders(<Harness />);
  const saved = () => sectionElements(onChange.mock.lastCall![0])[0] as PageElement & { settings?: { style?: { base?: Record<string, unknown> } } };
  return { ...view, saved };
}

describe("a button's settings", () => {
  it("makes it bigger and puts it in the middle in one press each", async () => {
    const { user, saved } = open(buttonSection());
    await user.click(await screen.findByRole("radio", { name: "Larger" }));
    expect(saved().props?.buttonSize).toBe("xl");
    await user.click(screen.getByRole("radio", { name: "Centre" }));
    expect(saved().settings?.style?.base?.align).toBe("center");
    // Back to the size it always had leaves nothing behind.
    await user.click(screen.getByRole("radio", { name: "Normal" }));
    expect(saved().props).not.toHaveProperty("buttonSize");
  });

  it("asks for a product only once the button sells one", async () => {
    const plain = open(buttonSection());
    expect(await screen.findByText("When pressed")).toBeTruthy();
    expect(screen.queryByText("Variant ID")).toBeNull();
    plain.unmount();
    open(buttonSection({ action: "add_to_cart" }));
    expect(await screen.findByText("Variant ID")).toBeTruthy();
  });
});

describe("a section's name", () => {
  const holding = (...elements: { type: string; props?: Record<string, unknown> }[]) =>
    ({ id: "s", rows: [{ id: "r", columns: [{ id: "c", span: 12, elements: elements.map((e, i) => ({ id: `e${i}`, ...e })) }] }] }) as unknown as PageSection;

  it("is its first heading, whatever stands before it", () => {
    expect(sectionName(holding({ type: "image" }, { type: "text", props: { text: "small" } }, { type: "heading", props: { text: "How to order" } }))).toBe("How to order");
  });

  it("is its kind while it says nothing", () => {
    expect(sectionName(holding({ type: "heading", props: { text: "  " } }))).not.toBe("  ");
    expect(sectionName(holding({ type: "image" }, { type: "video" }, { type: "map" }))).toContain("2 more");
  });
});
