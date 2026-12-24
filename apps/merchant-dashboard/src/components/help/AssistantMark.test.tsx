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
      const own = [...mark.querySelectorAll("linearGradient")].map(
        (gradient) => `url(#${gradient.id})`,
      );
      const used = [...mark.querySelectorAll("path")]
        .map((path) => path.getAttribute("fill") ?? "")
        .filter((fill) => fill.startsWith("url"));
      expect([...new Set(used)].sort()).toEqual([...own].sort());
    }
    const ids = [...container.querySelectorAll("linearGradient")].map(
      (gradient) => gradient.id,
    );
    expect(new Set(ids).size).toBe(10);
  });
});
