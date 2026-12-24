import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BURST_MS,
  KEEP_ACCESS_MS,
  KEEP_PAGE_MS,
  PRIMED_MS,
  WARM_MS,
  coverWhile,
  forget,
  forgetAll,
  prime,
  resetRequestCache,
  sharedGet,
  warm,
} from "./requestCache";

/** A request the test answers by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("shared GETs", () => {
  beforeEach(() => {
    resetRequestCache();
    vi.useFakeTimers({ toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends the same GET asked twice at once only once, and gives each caller its own copy", async () => {
    const answer = deferred<{ n: number }>();
    const send = vi.fn(() => answer.promise);
    const a = sharedGet("/workspaces/w/access", send);
    const b = sharedGet("/workspaces/w/access", send);
    answer.resolve({ n: 1 });
    const [first, second] = await Promise.all([a, b]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ n: 1 });
    expect(second).toEqual({ n: 1 });
    expect(second).not.toBe(first);
  });

  it("sends again once the first answer is in, for a path that is not kept", async () => {
    const send = vi.fn(async () => ({ ok: true }));
    await sharedGet("/workspaces/w/orders?limit=6", send);
    await sharedGet("/workspaces/w/orders?limit=6", send);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("answers a primed path without a request, for the burst of reads that follows the first", async () => {
    prime("/auth/me", { user: { id: "u" } });
    const send = vi.fn(async () => ({ user: { id: "from-server" } }));

    expect(await sharedGet("/auth/me", send)).toEqual({ user: { id: "u" } });
    vi.setSystemTime(Date.now() + BURST_MS - 10);
    expect(await sharedGet("/auth/me", send)).toEqual({ user: { id: "u" } });
    expect(send).not.toHaveBeenCalled();

    // A later read (a poll, a refresh) goes to the server.
    vi.setSystemTime(Date.now() + 20);
    expect(await sharedGet("/auth/me", send)).toEqual({ user: { id: "from-server" } });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("drops a primed answer nobody read in time", async () => {
    prime("/workspaces", { workspaces: [] });
    vi.setSystemTime(Date.now() + PRIMED_MS + 1);
    const send = vi.fn(async () => ({ workspaces: [{ id: "w" }] }));
    expect(await sharedGet("/workspaces", send)).toEqual({ workspaces: [{ id: "w" }] });
  });

  it("makes a covered read wait for the bootstrap, then answers it from what was primed", async () => {
    const boot = deferred<void>();
    coverWhile(["/auth/me", "/workspaces"], boot.promise);
    const send = vi.fn(async () => ({ from: "server" }));

    const read = sharedGet("/auth/me", send);
    prime("/auth/me", { from: "bootstrap" });
    boot.resolve();
    expect(await read).toEqual({ from: "bootstrap" });
    expect(send).not.toHaveBeenCalled();
  });

  it("sends a covered read itself when the bootstrap fails or leaves it out", async () => {
    const boot = deferred<void>();
    coverWhile(["/workspaces/w/orders/pipeline"], boot.promise);
    const send = vi.fn(async () => ({ stages: {} }));
    const read = sharedGet("/workspaces/w/orders/pipeline", send);
    boot.reject(new Error("404"));
    expect(await read).toEqual({ stages: {} });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not make an uncovered read wait", async () => {
    coverWhile(["/auth/me"], new Promise(() => undefined));
    const send = vi.fn(async () => ({ orders: [] }));
    expect(await sharedGet("/workspaces/w/orders", send)).toEqual({ orders: [] });
  });

  it("keeps the store's access five minutes, so moving between pages does not ask again", async () => {
    const send = vi.fn(async () => ({ access: { restricted: false } }));
    await sharedGet("/workspaces/w/access", send);
    vi.setSystemTime(Date.now() + KEEP_ACCESS_MS - 1000);
    expect(await sharedGet("/workspaces/w/access", send)).toEqual({ access: { restricted: false } });
    expect(send).toHaveBeenCalledTimes(1);
    // Another store's access is its own read.
    await sharedGet("/workspaces/w2/access", send);
    expect(send).toHaveBeenCalledTimes(2);
    // Stale after five minutes: the next page reads it again.
    vi.setSystemTime(Date.now() + 2000);
    await sharedGet("/workspaces/w/access", send);
    expect(send).toHaveBeenCalledTimes(3);
    // A save here forgets it too.
    forgetAll();
    await sharedGet("/workspaces/w/access", send);
    expect(send).toHaveBeenCalledTimes(4);
  });

  it("keeps the bootstrap's access five minutes too, past the first burst of reads", async () => {
    prime("/workspaces/w/access", { access: { draft: false } });
    const send = vi.fn(async () => ({ access: { draft: true } }));
    expect(await sharedGet("/workspaces/w/access", send)).toEqual({ access: { draft: false } });
    vi.setSystemTime(Date.now() + PRIMED_MS + BURST_MS + 60_000);
    expect(await sharedGet("/workspaces/w/access", send)).toEqual({ access: { draft: false } });
    expect(send).not.toHaveBeenCalled();
  });

  it("forgets one path on demand, the rest staying", async () => {
    const send = vi.fn(async () => ({ access: {} }));
    await sharedGet("/workspaces/w/access", send);
    await sharedGet("/workspaces/w2/access", send);
    forget("/workspaces/w/access");
    await sharedGet("/workspaces/w/access", send);
    await sharedGet("/workspaces/w2/access", send);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("forgets everything kept after a save", async () => {
    const send = vi.fn(async () => ({ access: {} }));
    await sharedGet("/workspaces/w/access", send);
    prime("/auth/me", { user: {} });
    forgetAll();
    await sharedGet("/workspaces/w/access", send);
    expect(send).toHaveBeenCalledTimes(2);
    const me = vi.fn(async () => ({ user: { id: "fresh" } }));
    expect(await sharedGet("/auth/me", me)).toEqual({ user: { id: "fresh" } });
  });

  it("does not keep an answer that was on its way when a save forgot everything", async () => {
    const answer = deferred<{ access: string }>();
    const send = vi.fn(() => answer.promise);
    const read = sharedGet("/workspaces/w/access", send);
    forgetAll();
    answer.resolve({ access: "before the save" });
    await read;
    const again = vi.fn(async () => ({ access: "after" }));
    expect(await sharedGet("/workspaces/w/access", again)).toEqual({ access: "after" });
  });

  it("lets a failed request fail every caller, and keeps nothing", async () => {
    const answer = deferred<never>();
    const send = vi.fn(() => answer.promise);
    const a = sharedGet("/workspaces/w/access", send);
    const b = sharedGet("/workspaces/w/access", send);
    answer.reject(new Error("boom"));
    await expect(a).rejects.toThrow("boom");
    await expect(b).rejects.toThrow("boom");
    const retry = vi.fn(async () => ({ access: {} }));
    await sharedGet("/workspaces/w/access", retry);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  describe("reads started ahead (warm)", () => {
    it("keeps the answer for the part that reads it a little later, then only for that burst", async () => {
      const send = vi.fn(async () => ({ guide: "early" }));
      let ahead!: Promise<unknown>;
      warm(() => {
        ahead = sharedGet("/workspaces/w/setup-guide", send);
      });
      await ahead;

      vi.setSystemTime(Date.now() + WARM_MS - 1000);
      const later = vi.fn(async () => ({ guide: "from-server" }));
      expect(await sharedGet("/workspaces/w/setup-guide", later)).toEqual({ guide: "early" });
      expect(later).not.toHaveBeenCalled();

      vi.setSystemTime(Date.now() + BURST_MS + 10);
      expect(await sharedGet("/workspaces/w/setup-guide", later)).toEqual({ guide: "from-server" });
    });

    it("drops an answer read ahead that nobody read in time", async () => {
      warm(() => {
        void sharedGet("/workspaces/w/funnels", async () => ({ funnels: ["early"] }));
      });
      await Promise.resolve();
      await Promise.resolve();
      vi.setSystemTime(Date.now() + WARM_MS + 1);
      const later = vi.fn(async () => ({ funnels: [] }));
      await sharedGet("/workspaces/w/funnels", later);
      expect(later).toHaveBeenCalledTimes(1);
    });

    it("keeps nothing when the part already joined the read on its way", async () => {
      const answer = deferred<{ funnels: string[] }>();
      const send = vi.fn(() => answer.promise);
      warm(() => {
        void sharedGet("/workspaces/w/funnels", send);
      });
      const part = sharedGet("/workspaces/w/funnels", send);
      answer.resolve({ funnels: ["one"] });
      expect(await part).toEqual({ funnels: ["one"] });
      expect(send).toHaveBeenCalledTimes(1);

      const later = vi.fn(async () => ({ funnels: [] }));
      await sharedGet("/workspaces/w/funnels", later);
      expect(later).toHaveBeenCalledTimes(1);
    });

    it("keeps nothing past a save", async () => {
      let ahead!: Promise<unknown>;
      warm(() => {
        ahead = sharedGet("/workspaces/w/setup-guide", async () => ({ guide: "early" }));
      });
      await ahead;
      forgetAll();
      const later = vi.fn(async () => ({ guide: "after the save" }));
      expect(await sharedGet("/workspaces/w/setup-guide", later)).toEqual({ guide: "after the save" });
    });

    it("leaves the reads made outside it as they were", async () => {
      warm(() => undefined);
      const send = vi.fn(async () => ({ ok: true }));
      await sharedGet("/workspaces/w/orders?limit=6", send);
      await sharedGet("/workspaces/w/orders?limit=6", send);
      expect(send).toHaveBeenCalledTimes(2);
    });
  });
});

describe("answers kept longer (FEWER_REQUESTS_ENABLED)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });
  afterEach(() => {
    resetRequestCache();
    vi.useRealTimers();
  });

  it("keeps the plan's features five minutes, like the access, so a new page does not ask again", async () => {
    resetRequestCache(true);
    const send = vi.fn(async () => ({ planFeatures: { gated: true } }));
    await sharedGet("/workspaces/w/plan-features", send);
    vi.setSystemTime(Date.now() + KEEP_ACCESS_MS - 1000);
    expect(await sharedGet("/workspaces/w/plan-features", send)).toEqual({ planFeatures: { gated: true } });
    expect(send).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 2000);
    await sharedGet("/workspaces/w/plan-features", send);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("keeps the setup guide and the funnels a minute, for the parts of the home page that read them later", async () => {
    resetRequestCache(true);
    const guide = vi.fn(async () => ({ steps: [] }));
    const funnels = vi.fn(async () => []);
    await sharedGet("/workspaces/w/setup-guide", guide);
    await sharedGet("/workspaces/w/funnels", funnels);
    // Past the burst of a read ahead: the third part's read still finds them.
    vi.setSystemTime(Date.now() + BURST_MS + 5000);
    await sharedGet("/workspaces/w/setup-guide", guide);
    await sharedGet("/workspaces/w/funnels", funnels);
    expect(guide).toHaveBeenCalledTimes(1);
    expect(funnels).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + KEEP_PAGE_MS);
    await sharedGet("/workspaces/w/setup-guide", guide);
    expect(guide).toHaveBeenCalledTimes(2);
  });

  it("forgets them after a save, so what is read next is what was saved", async () => {
    resetRequestCache(true);
    const funnels = vi.fn(async () => []);
    await sharedGet("/workspaces/w/funnels", funnels);
    forgetAll();
    await sharedGet("/workspaces/w/funnels", funnels);
    expect(funnels).toHaveBeenCalledTimes(2);
  });

  it("leaves a funnel's own path and a filtered list to the usual sharing", async () => {
    resetRequestCache(true);
    const send = vi.fn(async () => ({}));
    await sharedGet("/workspaces/w/funnels/f1", send);
    await sharedGet("/workspaces/w/funnels/f1", send);
    await sharedGet("/workspaces/w/funnels?status=live", send);
    await sharedGet("/workspaces/w/funnels?status=live", send);
    expect(send).toHaveBeenCalledTimes(4);
  });

  it("keeps only the access when the switch is off", async () => {
    resetRequestCache(false);
    const send = vi.fn(async () => ({}));
    await sharedGet("/workspaces/w/plan-features", send);
    await sharedGet("/workspaces/w/plan-features", send);
    expect(send).toHaveBeenCalledTimes(2);
  });
});
