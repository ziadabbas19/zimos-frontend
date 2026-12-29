import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { type XsHomeProps, XsHeroElement } from "./home";

const hero = (funnel: boolean, buttonHref: string) =>
  renderToStaticMarkup(
    XsHeroElement({ props: { heading: "A jacket", buttonLabel: "Order now", buttonHref }, look: "22", locale: "en", elementId: "hero", eager: true, funnel } as unknown as XsHomeProps) as ReactElement
  );

/** A band's button with no link: nowhere to go on a store page, the way on in a funnel. */
describe("a store look's hero on a funnel step", () => {
  it("moves the shopper on, under the band's own id", () => {
    expect(hero(true, "")).toContain('data-funnel-action="clicked_through" data-funnel-source="hero"');
  });

  it("draws no button without a link on a store page", () => {
    expect(hero(false, "")).not.toContain("Order now");
  });
});
