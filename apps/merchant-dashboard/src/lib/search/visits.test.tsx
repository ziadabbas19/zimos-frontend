import { beforeEach, describe, expect, it, vi } from "vitest";
import { readRecent } from "./recent";

/** The page's own copy each time: the addresses waiting are kept in the module. */
async function fresh() {
  vi.resetModules();
  return import("./visits");
}

describe("the places opened before the index of the dashboard is here", () => {
  beforeEach(() => window.localStorage.clear());

  it("wait, and are named in their order when it comes", async () => {
    const { visited, nameVisits } = await fresh();
    visited("ws_1", "/orders", "");
    visited("ws_1", "/orders/o1", "");
    visited("ws_2", "/catalog", "");
    expect(readRecent("ws_1").places).toEqual([]);

    nameVisits((pathname) => `page:${pathname.split("/")[1]}`);
    expect(readRecent("ws_1").places).toEqual(["page:orders"]);
    expect(readRecent("ws_2").places).toEqual(["page:catalog"]);
    // Only the index's own names are kept, never the address of an order.
    expect(JSON.stringify(window.localStorage)).not.toContain("o1");
  });

  it("are named at once afterwards, and an address the index does not know is not kept", async () => {
    const { visited, nameVisits } = await fresh();
    nameVisits((pathname) => (pathname === "/orders" ? "page:/orders" : undefined));
    visited("ws_1", "/nowhere", "");
    visited("ws_1", "/orders", "?stage=new");
    expect(readRecent("ws_1").places).toEqual(["page:/orders"]);
  });
});
