import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SourceMark } from "./SourceMark";

const fillOf = (source: string) => {
  const { container } = render(<SourceMark source={source} />);
  return container.querySelector("path[fill]")?.getAttribute("fill") ?? null;
};

describe("SourceMark", () => {
  it("draws a network's own mark, by its name or its address", () => {
    expect(fillOf("facebook")).toBe("#0866FF");
    expect(fillOf("l.instagram.com")).toBe("#E4405F");
    expect(fillOf("google.com")).not.toBeNull();
  });

  it("draws a plain icon for a direct visit and for a site it does not know", () => {
    expect(fillOf("direct")).toBeNull();
    expect(fillOf("example.com")).toBeNull();
  });
});
