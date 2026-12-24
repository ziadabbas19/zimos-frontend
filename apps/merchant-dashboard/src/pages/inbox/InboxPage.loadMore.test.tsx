import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { InboxConversation } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { InboxPage } from "./InboxPage";

function conversation(id: string, customerName: string, status: "open" | "closed") {
  return fake<InboxConversation>({
    id,
    phone: "201098765432",
    customerName,
    customerId: null,
    status,
    unreadCount: 0,
    lastMessageAt: "2026-09-14T08:00:00.000Z",
    lastMessagePreview: "Hello",
    canReply: false,
    assignedTo: null,
  });
}

describe("InboxPage: a further page and a change of list", () => {
  it("drops a further page of the open list that lands after the closed list is on screen", async () => {
    api.getWhatsappIntegration.mockResolvedValue(
      fake({ connected: true, status: "connected", phoneNumberId: "123", webhook: { url: "", verifyToken: "" } })
    );
    let answerLater!: (value: unknown) => void;
    api.request.mockImplementation(((path: string) => {
      const url = String(path);
      if (!url.startsWith("/workspaces/ws_1/inbox/conversations?")) return new Promise<never>(() => undefined);
      const counts = { open: 2, mine: 0, unread: 0 };
      if (url.includes("before=c1")) return new Promise((resolve) => (answerLater = resolve));
      if (url.includes("status=closed")) {
        return Promise.resolve({ conversations: [conversation("conv_c", "Closed Chat", "closed")], nextCursor: null, counts });
      }
      return Promise.resolve({ conversations: [conversation("conv_a", "Open First", "open")], nextCursor: "c1", counts });
    }) as never);

    const { user } = renderWithProviders(<InboxPage />, { route: "/inbox" });

    expect(await screen.findByRole("button", { name: /Open First/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Load more" }));
    await user.click(screen.getByRole("radio", { name: "Closed" }));
    expect(await screen.findByRole("button", { name: /Closed Chat/ })).toBeInTheDocument();

    // The open list's second page arrives now: the closed list stays as it is.
    answerLater({ conversations: [conversation("conv_b", "Open Second", "open")], nextCursor: null, counts: { open: 2, mine: 0, unread: 0 } });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("button", { name: /Open Second/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Closed Chat/ })).toBeInTheDocument();
  });
});
