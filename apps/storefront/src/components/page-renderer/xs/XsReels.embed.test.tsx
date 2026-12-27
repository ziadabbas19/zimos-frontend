import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

// A reel kept on Facebook or Instagram in `xs_reels`: its picture first, that
// site's player on a press, one at a time, its product always there.

vi.mock("@/components/StoreRoute", () => ({ StoreLink: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }));
const { XsReels } = await import("./XsReels");

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
  HTMLMediaElement.prototype.play = vi.fn(async () => undefined);
});
afterEach(() => cleanup());

const embed = (code: string) => ({ src: `https://www.instagram.com/reel/${code}/embed/`, sandbox: "allow-scripts", page: `https://www.instagram.com/reel/${code}/`, site: "Instagram" });
const card = (key: string, extra: object) => ({ key, video: null, embed: null, poster: `https://cdn.example.com/${key}.jpg`, label: key, href: `/products/${key}`, chip: <b>{`${key} 250 EGP`}</b>, ...extra });
const labels = { prev: "Previous", next: "Next", sound: "Sound", open: "Open the product", play: "Play video", watchOn: "Watch it on {site}" };

describe("reels from another site", () => {
  it("loads no player until a card is pressed, then one at a time, with the product under it", () => {
    const { container } = render(<XsReels heading="" text="" labels={labels} cards={[card("a", { embed: embed("Caaaaa1") }), card("b", { embed: embed("Cbbbbb2") })]} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Play video: a" }));
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(screen.getByTitle("a").getAttribute("src")).toContain("Caaaaa1");
    expect(screen.getByText("a 250 EGP")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Watch it on Instagram" }).getAttribute("href")).toBe("https://www.instagram.com/reel/Caaaaa1/");
    fireEvent.click(screen.getByRole("button", { name: "Play video: b" }));
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(screen.getByTitle("b")).toBeTruthy();
  });

  it("marks the card, whose product then stands under the player and not over the page", () => {
    const { container } = render(<XsReels heading="" text="" labels={labels} cards={[card("a", { embed: embed("Caaaaa1") }), card("f", { video: "https://cdn.example.com/f.mp4" })]} />);
    expect(Array.from(container.querySelectorAll(".xs-reels__card")).map((el) => el.hasAttribute("data-embed"))).toEqual([true, false]);
    const css = readFileSync(resolve(__dirname, "../../../app/xs-home.css"), "utf8");
    expect(css).toMatch(/\.xs-reels__card\[data-embed\] \.xs-reels__product \{[^}]*position: relative/);
  });

  it("turning a file's sound on closes the player", () => {
    const { container } = render(<XsReels heading="" text="" labels={labels} cards={[card("a", { embed: embed("Caaaaa1") }), card("f", { video: "https://cdn.example.com/f.mp4" })]} />);
    fireEvent.click(screen.getByRole("button", { name: "Play video: a" }));
    fireEvent.click(screen.getByRole("button", { name: "Sound" }));
    expect(container.querySelector("iframe")).toBeNull();
  });
});
