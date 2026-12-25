import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { fakeBackend } from "@/test/fakeBackend";
import { fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { AssistantsPanel } from "./AssistantsPanel";

const key = (over: object) => ({ id: "k", name: "k", keyPrefix: "zk_1", scopes: ["orders:read"], rateLimitPerMinute: 60, lastUsedAt: null, revokedAt: null, createdAt: "2026-09-29T10:00:00.000Z", createdBy: { id: "u", fullName: "Amr" }, ...over });

describe("AssistantsPanel", () => {
  it("shows the address and the connected assistants only, and disconnects one", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", role: "owner" });
    let live = true;
    const calls = fakeBackend({
      "GET /workspaces/ws_1/mcp": { url: "https://api.zimos.test/api/v1/mcp", scopes: [] },
      "GET /workspaces/ws_1/api-keys": () => ({
        apiKeys: [
          key({ id: "k1", name: "Claude", scopes: ["mcp", "store:publish"], revokedAt: live ? null : "2026-09-30T10:00:00.000Z" }),
          key({ id: "k2", name: "Warehouse" }),
        ],
        scopes: [],
      }),
      "DELETE /workspaces/ws_1/api-keys/k1": () => {
        live = false;
        return { apiKey: key({ id: "k1" }) };
      },
      "GET /workspaces/ws_1/plan-features": { planFeatures: { features: ["api_access"], enforced: true } },
    });
    const { user } = renderWithProviders(<AssistantsPanel onForbidden={vi.fn()} />);
    expect(await screen.findByText("https://api.zimos.test/api/v1/mcp")).toBeInTheDocument();
    // Named on the page like the API keys and the webhooks beside it, not only for screen readers.
    expect(screen.getByRole("heading", { name: "AI assistants" })).toBeVisible();
    expect(screen.queryByText("Warehouse")).not.toBeInTheDocument();
    expect(screen.getByText(/may publish/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Disconnect" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Disconnect" }));
    await waitFor(() => expect(calls.some((c) => c.method === "DELETE")).toBe(true));
    expect(await screen.findByText("No assistant is connected yet.")).toBeInTheDocument();
  });

  it("says step by step how each assistant is connected", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", role: "owner" });
    fakeBackend({
      "GET /workspaces/ws_1/mcp": { url: "https://api.zimos.test/api/v1/mcp", scopes: [] },
      "GET /workspaces/ws_1/api-keys": { apiKeys: [], scopes: [] },
      "GET /workspaces/ws_1/plan-features": { planFeatures: { features: ["api_access"], enforced: true } },
    });
    const { user } = renderWithProviders(<AssistantsPanel onForbidden={vi.fn()} />);
    const steps = await screen.findByRole("list", { name: "How to connect it" });
    expect(within(steps).getAllByRole("listitem")).toHaveLength(7);
    expect(within(steps).getByRole("link", { name: /Connectors/ })).toHaveAttribute("href", "https://claude.ai/customize/connectors");

    await user.click(screen.getByRole("radio", { name: "ChatGPT" }));
    expect(screen.getByText("+ → Add custom MCP server")).toBeInTheDocument();
    expect(screen.getByText(/Business, Enterprise and Edu/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Terminal" }));
    expect(screen.getByText("claude mcp add --transport http zimos https://api.zimos.test/api/v1/mcp")).toBeInTheDocument();
  });
});
