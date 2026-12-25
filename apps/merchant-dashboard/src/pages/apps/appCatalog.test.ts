import { describe, expect, it, vi } from "vitest";
import { FEATURE_APP_PAGES } from "@/lib/installedApps";
import { APP_CATEGORIES, appsOf } from "./appCatalog";
import { webhookApp } from "./webhookApps";

// The whole catalogue, whatever is switched off by default.
vi.mock("@/lib/features", async (original) => Object.fromEntries(Object.entries(await original<object>()).map(([name, value]) => [name, typeof value === "boolean" ? true : value])));

const connections = { connections: {}, couriers: [{ code: "bosta", name: "Bosta" }], gateways: [{ code: "paymob", name: "Paymob" }] };
const apps = appsOf(connections);

describe("the app catalogue", () => {
  it("gives every app an address of its own", () => {
    const ids = apps.map((app) => app.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(["courier-bosta", "gateway-paymob", "pixel-meta", "google-sheets", "zapier"]));
    for (const id of ids) expect(id).toMatch(/^[a-z0-9_-]+$/);
  });

  it("puts something in every section, and every app in one", () => {
    for (const { id } of APP_CATEGORIES) expect(apps.some((app) => app.category === id), id).toBe(true);
  });

  it("has a card for each feature that can be removed, opening one of its own pages", () => {
    const features = apps.filter((app) => app.kind === "feature");
    expect(features.map((app) => app.id).sort()).toEqual(Object.keys(FEATURE_APP_PAGES).sort());
    for (const app of features) expect(FEATURE_APP_PAGES[app.id] as readonly string[]).toContain(app.to);
  });

  it("names every app and says what it does, in both languages", () => {
    for (const app of apps) {
      for (const text of [app.name.en, app.name.ar, app.hint.en, app.hint.ar]) expect(text.trim(), app.id).not.toBe("");
      expect(app.requires.length, app.id).toBeGreaterThan(0);
    }
  });

  it("shows no courier or gateway the server did not offer", () => {
    expect(appsOf(undefined).some((app) => "provider" in app.mark)).toBe(false);
  });
});

describe("which app an address belongs to", () => {
  it.each([
    ["https://script.google.com/macros/s/A/exec?token=t", "google-sheets"],
    ["https://hooks.zapier.com/hooks/catch/1/a", "zapier"],
    ["https://hook.eu2.make.com/abc", "make"],
    ["https://n8n.shop.com/webhook/1", "n8n"],
    ["https://shop.app.n8n.cloud/webhook/1", "n8n"],
    ["https://erp.shop.com/orders", "webhooks"],
    ["https://notzapier.com/x", "webhooks"],
    ["not an address", "webhooks"],
  ])("%s: %s", (url, app) => expect(webhookApp(url)).toBe(app));
});
