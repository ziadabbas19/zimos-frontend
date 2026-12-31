import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestIdFor, settleRequest } from "./requestId";

/** One id per money request: the same one until its answer arrives, then never again. */
describe("the id of a money request", () => {
  beforeEach(() => settleRequest("credit"));

  it("is the same for the same request until it is settled, and new after", () => {
    const first = requestIdFor("credit");
    expect(requestIdFor("credit")).toBe(first);
    settleRequest("credit");
    expect(requestIdFor("credit")).not.toBe(first);
  });

  it("is another one for another request", () => {
    expect(requestIdFor("credit")).not.toBe(requestIdFor("credit of another store"));
  });

  it("outlives a reload of the page", async () => {
    const first = requestIdFor("credit");
    vi.resetModules();
    const reloaded = await import("./requestId");
    expect(reloaded.requestIdFor("credit")).toBe(first);
  });
});
