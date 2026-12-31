import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@store-builder/api-client";

const read = vi.fn();
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/lib/serverApiClient", () => ({ createServerStorefrontApiClient: async () => ({ request: read }) }));
vi.mock("@/lib/storeLocale", () => ({ getStoreLocale: async () => "en" }));
vi.mock("@/lib/storeMeta", () => ({ getStoreMeta: async () => ({}) }));

const { default: PolicyPage } = await import("./page");
const open = () => PolicyPage({ params: Promise.resolve({ workspaceId: "ws1", key: "refund-policy" }) });

afterEach(() => read.mockReset());

describe("a policy's page", () => {
  it("is a failure to try again, not a missing page, when the server answers an error", async () => {
    read.mockRejectedValue(new ApiError("Internal error", 500));
    await expect(open()).rejects.toThrow("Internal error");
  });

  it.each([404, 422])("is not found for a policy the store does not have (%s)", async (status) => {
    read.mockRejectedValue(new ApiError("Policy not found", status));
    await expect(open()).rejects.toThrow("not found");
  });
});
