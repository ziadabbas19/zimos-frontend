import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetStills, keepStill, readStill, stillMark } from "./storeStills";

// The merchant's own store as it was last drawn, kept in this browser for the next visit.

function cacheStorage() {
  const shelves = new Map<string, Map<string, Response>>();
  return {
    open: async (name: string) => {
      const kept = shelves.get(name) ?? new Map<string, Response>();
      shelves.set(name, kept);
      return {
        match: async (key: string) => kept.get(key)?.clone(),
        put: async (key: string, response: Response) => void kept.set(key, response),
        delete: async (key: string) => kept.delete(key),
        keys: async () => [...kept.keys()],
      };
    },
    delete: async (name: string) => shelves.delete(name),
  };
}

beforeEach(() => vi.stubGlobal("caches", cacheStorage()));
afterEach(() => vi.unstubAllGlobals());

describe("a store's kept pictures", () => {
  it("come back with what they were drawn from", async () => {
    await keepStill("ws:site:1", "<p>Khatab</p>", "mark");
    expect(await readStill("ws:site:1")).toMatchObject({ html: "<p>Khatab</p>", madeFrom: "mark" });
    expect(await readStill("ws:site:2")).toBeNull();
  });

  it("go when the account signs out", async () => {
    await keepStill("ws:site:1", "<p>Khatab</p>", "mark");
    await forgetStills();
    expect(await readStill("ws:site:1")).toBeNull();
  });

  it("make room for new ones, the oldest first", async () => {
    for (let n = 0; n < 30; n += 1) await keepStill(`ws:site:${n}`, "<p></p>", "mark");
    expect(await readStill("ws:site:0")).toBeNull();
    expect(await readStill("ws:site:29")).not.toBeNull();
  });

  it("are done without where the browser keeps nothing", async () => {
    vi.stubGlobal("caches", undefined);
    await keepStill("ws:site:1", "<p></p>", "mark");
    expect(await readStill("ws:site:1")).toBeNull();
    await expect(forgetStills()).resolves.toBeUndefined();
  });

  it("are marked by everything they were drawn from", () => {
    expect(stillMark({ sections: [1] }, "ar")).toBe(stillMark({ sections: [1] }, "ar"));
    expect(stillMark({ sections: [1] }, "ar")).not.toBe(stillMark({ sections: [2] }, "ar"));
  });
});
