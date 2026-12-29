import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FEATURE_SECTION_IDS, getFeatures } from "@/content/features";
import { ROLE_AREAS, TEAM_ROLES } from "@/lib/team-roles";
import { FeatureSection } from "./feature-section";
import { FeaturesNav } from "./features-nav";

/**
 * The way through /features (features-nav.tsx) over the list the server drew
 * (feature-section.tsx): the subjects, and the search that hides what does
 * not match in that same list.
 */

const copy = getFeatures("en");
const subjects = FEATURE_SECTION_IDS.map((id) => ({ id, label: copy.sections[id].label, title: copy.sections[id].title }));

const draw = () =>
  render(
    <>
      <FeaturesNav sections={subjects} copy={copy.bar} />
      <div id="ft-list">
        {FEATURE_SECTION_IDS.map((id) => (
          <FeatureSection key={id} id={id} copy={copy} locale="en" />
        ))}
      </div>
    </>,
  );

const field = () => screen.getByRole("searchbox", { name: copy.bar.searchLabel });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
/** The subjects still shown, and the features of one. */
const shown = () => [...document.querySelectorAll<HTMLElement>("[data-ft-section]")].filter((el) => !el.hidden).map((el) => el.id);
const features = (id: string) => [...document.querySelectorAll<HTMLElement>(`#${id} [data-ft-card]`)].filter((el) => !el.hidden).map((el) => el.querySelector("h3")!.textContent);

beforeEach(() => {
  // jsdom lays nothing out, and has no scrollIntoView.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(cleanup);

describe("the subjects", () => {
  it("are links to their place on the page, in its order, so they work without the script", () => {
    draw();
    const nav = screen.getByRole("navigation", { name: copy.bar.navLabel });
    expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(FEATURE_SECTION_IDS.map((id) => `#${id}`));
    for (const id of FEATURE_SECTION_IDS) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("are a menu below a computer's width, which goes to the one chosen", () => {
    draw();
    fireEvent.change(screen.getByRole("combobox", { name: copy.bar.jumpLabel }), { target: { value: "orders" } });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(document.getElementById("orders"));
    expect(window.location.hash).toBe("#orders");
  });
});

describe("the search", () => {
  it("leaves the features that match, and the subjects they are in", () => {
    draw();
    type("blog");
    expect(shown()).toEqual(["store"]);
    expect(features("store")).toEqual(["Blog"]);
    // The subject's screen is not a result.
    expect(document.querySelector<HTMLElement>("#store [data-ft-extra]")?.hidden).toBe(true);
    expect(within(screen.getByRole("navigation", { name: copy.bar.navLabel })).getAllByRole("link")).toHaveLength(1);
  });

  it("finds a feature by another word for it, and doesn't show that word", () => {
    draw();
    type("coupon");
    expect(features("marketing")).toContain("Discount codes");
    expect(document.getElementById("ft-list")!.textContent).not.toMatch(/coupon/i);
  });

  it("keeps a subject whole when its own name matches", () => {
    draw();
    type("shipping and delivery");
    expect(shown()).toContain("shipping");
    expect(features("shipping")).toHaveLength(copy.sections.shipping.items.length);
  });

  it("says when nothing matches, and gives everything back when it is cleared or Esc is pressed", () => {
    draw();
    type("zzz");
    expect(shown()).toEqual([]);
    expect(screen.getByRole("status").textContent).toContain(copy.bar.empty);
    fireEvent.click(within(screen.getByRole("status")).getByRole("button"));
    expect(shown()).toEqual([...FEATURE_SECTION_IDS]);

    type("blog");
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(shown()).toEqual([...FEATURE_SECTION_IDS]);
    expect((field() as HTMLInputElement).value).toBe("");
  });
});

describe("a subject", () => {
  it("shows its screen with whose figures they are, where it has one", () => {
    draw();
    const orders = document.getElementById("orders")!;
    expect(within(orders).getAllByRole("img", { name: copy.sections.orders.shot }).length).toBeGreaterThan(0);
    expect(within(orders).getByText(copy.shotNote.live)).toBeTruthy();
    // The profit page is the sample store's, and says so.
    expect(within(document.getElementById("reports")!).getByText(copy.shotNote.sample)).toBeTruthy();
    expect(document.querySelector("#shipping figure")).toBeNull();
  });
});

describe("the team's roles", () => {
  it("are among the team's features, each with what it opens as the API gives it", () => {
    draw();
    const { names, areas, and, everything } = copy.roles;
    const listed = [...document.querySelectorAll("#team .ft-roles dl > div")].map((row) => [row.querySelector("dt")!.textContent, row.querySelector("dd")!.textContent]);
    expect(listed).toEqual(TEAM_ROLES.map(({ id, opens }) => [names[id], opens.length === ROLE_AREAS.length ? everything : opens.map((area) => areas[area]).join(and)]));
  });

  it("are found by the search, by a word for them", () => {
    draw();
    type("permissions");
    expect(shown()).toContain("team");
    expect(features("team")).toContain(copy.roles.title);
  });
});
