import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { ApiKeyDto, Workspace } from "@store-builder/api-client";
import { fakeBackend } from "@/test/fakeBackend";
import { fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { AssistantsCard, useAssistantsCard } from "./AssistantsCard";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MCP_ENABLED: true }));

const PATH = `GET /workspaces/${testWorkspace.id}/api-keys`;
const key = (over: Partial<ApiKeyDto>) => fake<ApiKeyDto>({ id: "k1", name: "Claude", scopes: ["mcp", "products:read"], revokedAt: null, ...over });

describe("AssistantsCard", () => {
  it("says what it is for and leads to where it is connected", async () => {
    fakeBackend({ [PATH]: { apiKeys: [] } });
    renderWithProviders(<AssistantsCard />);
    expect(screen.getByRole("heading", { name: "AI that edits your store for you" })).toBeInTheDocument();
    for (const name of ["Claude", "ChatGPT"]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(await screen.findByRole("link", { name: "Connect it to your store" })).toHaveAttribute("href", "/settings?tab=developers");
  });

  it("offers to manage it once an assistant is connected", async () => {
    fakeBackend({ [PATH]: { apiKeys: [key({})] } });
    renderWithProviders(<AssistantsCard />);
    expect(await screen.findByRole("link", { name: "Connected: manage it" })).toBeInTheDocument();
  });

  it("still offers to connect beside a disconnected assistant, another system's key, or a list that fails", async () => {
    const answers = [
      { apiKeys: [key({ revokedAt: "2026-12-01T00:00:00.000Z" }), key({ scopes: ["orders:read"] })] },
      () => {
        throw new Error("down");
      },
    ];
    for (const answer of answers) {
      const calls = fakeBackend({ [PATH]: answer });
      const { unmount } = renderWithProviders(<AssistantsCard />);
      await waitFor(() => expect(calls).toHaveLength(1));
      expect(await screen.findByRole("link", { name: "Connect it to your store" })).toBeInTheDocument();
      unmount();
    }
  });

  it("is only for a member who may connect one", () => {
    const Probe = () => <p>{useAssistantsCard() ? "offered" : "left out"}</p>;
    const as = (permissions: string[]) => ({ workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, permissions }) } });
    const { unmount } = renderWithProviders(<Probe />, as(["*"]));
    expect(screen.getByText("offered")).toBeInTheDocument();
    unmount();
    renderWithProviders(<Probe />, as(["analytics.view", "orders.view"]));
    expect(screen.getByText("left out")).toBeInTheDocument();
  });
});
