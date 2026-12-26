import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/test/mocks";
import { loadCollections } from "./storePlaces";

describe("the store's collections in the editor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    api.listCollections.mockReset().mockResolvedValue([]);
  });
  afterEach(() => vi.useRealTimers());

  it("are asked for once for the lists on screen, again a minute later, and always for the publish check", async () => {
    await Promise.all([loadCollections("ws_places"), loadCollections("ws_places")]);
    expect(api.listCollections).toHaveBeenCalledTimes(1);
    await loadCollections("ws_places", { fresh: true });
    expect(api.listCollections).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(61_000);
    await loadCollections("ws_places");
    expect(api.listCollections).toHaveBeenCalledTimes(3);
  });
});
