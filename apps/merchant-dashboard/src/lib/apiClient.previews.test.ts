import { afterEach, beforeEach, expect, it, vi } from "vitest";

// A POST that only works something out (a till's totals, an order form's) leaves
// what is kept; one that saves something forgets it.

vi.unmock("@/lib/apiClient");
const { apiClient } = await vi.importActual<typeof import("./apiClient")>("./apiClient");
const { resetRequestCache } = await import("./requestCache");

let sent: string[] = [];
beforeEach(() => {
  resetRequestCache();
  sent = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    sent.push(`${init?.method ?? "GET"} ${new URL(url, "http://x").pathname.replace(/^.*\/workspaces/, "/workspaces")}`);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
});
afterEach(() => vi.unstubAllGlobals());

const access = "/workspaces/ws_1/access";
const post = (path: string) => apiClient.request(path, { method: "POST", body: {} });

it("a preview leaves what is kept, a save forgets it", async () => {
  await apiClient.request(access);
  for (const path of ["pos/sales/preview", "orders/manual/preview", "orders/o1/items/preview", "orders/o1/refund-quote", "contacts/segments/preview", "combos/preview", "bundles/preview"]) {
    await post(`/workspaces/ws_1/${path}`);
  }
  await apiClient.request(access);
  expect(sent.filter((line) => line === `GET ${access}`)).toHaveLength(1);

  await post("/workspaces/ws_1/pos/sales");
  await apiClient.request(access);
  expect(sent.filter((line) => line === `GET ${access}`)).toHaveLength(2);
});
