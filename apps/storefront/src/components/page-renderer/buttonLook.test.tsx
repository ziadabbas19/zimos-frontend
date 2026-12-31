import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PageTree } from "@store-builder/api-client";
import { btnPrimary } from "@/components/ui";
import { ButtonElement, buttonClass } from "./elements";
import { pageStyleSheet } from "./elementStyle";

// How big a button is, and what its width in the editor's Style page does.

vi.mock("@/components/StoreRoute", () => ({ StoreLink: ({ children, className }: { children?: React.ReactNode; className?: string }) => <a className={className}>{children}</a> }));

const draw = (props: Record<string, unknown>) => renderToStaticMarkup(<ButtonElement props={{ label: "Shop", href: "/products", ...props }} />);

describe("a button's size", () => {
  it("is the one it always had until a bigger one is chosen", () => {
    expect(buttonClass({}, btnPrimary)).toBe(`w-fit self-start ${btnPrimary}`);
    expect(buttonClass({ wide: true }, btnPrimary)).toBe(`w-full text-base ${btnPrimary}`);
    expect(buttonClass({ buttonSize: "enormous" }, btnPrimary)).toBe(buttonClass({}, btnPrimary));
  });

  it("grows its words and the room around them, in every look", () => {
    for (const variant of ["primary", "secondary", "outline"]) {
      expect(draw({ variant, buttonSize: "large" })).toMatch(/px-8 py-4 text-lg/);
      expect(draw({ variant, buttonSize: "xl" })).toMatch(/px-10 py-5 text-xl/);
      expect(draw({ variant, buttonSize: "xl" })).not.toMatch(/px-5 |text-sm/);
    }
    expect(draw({ buttonSize: "large", wide: true })).toContain('class="w-full ');
  });
});

describe("a width given to a button", () => {
  const css = (type: string, style: object) =>
    pageStyleSheet({ sections: [{ id: "s", rows: [{ id: "r", columns: [{ id: "c", elements: [{ id: "e", type, props: {}, settings: { style } }] }] }] }] } as unknown as PageTree);

  it("is the button's own, not only its box's", () => {
    expect(css("button", { base: { width: 60 } })).toContain('[data-zs="e"]>*{width:100%}');
    expect(css("button", { mobile: { width: 100 } })).toContain('[data-zs="e"]>*{width:100%}');
    expect(css("button", { base: { color: "#112233" } })).not.toContain(">*{");
    expect(css("heading", { base: { width: 60 } })).not.toContain(">*{");
  });
});
