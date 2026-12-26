import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AssistantMark } from "./AssistantMark";

describe("AssistantMark", () => {
  it("is decorative, and two on one page each paint from their own gradients", () => {
    const { container } = render(
      <>
        <AssistantMark />
        <AssistantMark />
      </>,
    );
    const marks = [...container.querySelectorAll("svg")];
    expect(marks).toHaveLength(2);
    for (const mark of marks) {
      expect(mark).toHaveAttribute("aria-hidden", "true");
      const own = [...mark.querySelectorAll("linearGradient")].map((gradient) => `url(#${gradient.id})`);
      const used = [...mark.querySelectorAll("path")]
        .map((path) => path.getAttribute("fill") ?? "")
        .filter((fill) => fill.startsWith("url"));
      expect(own).toHaveLength(5);
      expect([...new Set(used)].sort()).toEqual([...own].sort());
    }
    const ids = [...container.querySelectorAll("linearGradient")].map((gradient) => gradient.id);
    expect(new Set(ids).size).toBe(10);
  });

  it("is only his face where there is no room for the rest", () => {
    const { container } = render(<AssistantMark faceOnly />);
    const whole = render(<AssistantMark />).container;
    expect(container.querySelectorAll("path").length).toBeLessThan(whole.querySelectorAll("path").length);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).not.toBe(whole.querySelector("svg")?.getAttribute("viewBox"));
  });

  it("blinks with both eyes together, and holds still for reduced motion", () => {
    const { container } = render(<AssistantMark />);
    expect(container.querySelectorAll(".zimos-assistant-eyes circle")).toHaveLength(2);
    const css = readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.zimos-assistant-eyes \{[^}]*animation: zimos-assistant-blink/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.zimos-assistant-eyes \{\s*animation: none/);
  });
});
