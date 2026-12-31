import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { InboxConversation, WhatsappMessage } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { currentPath, renderWithProviders } from "@/test/renderWithProviders";
import { InboxPage } from "./InboxPage";

const conversation = fake<InboxConversation>({
  id: "conv_1",
  phone: "201098765432",
  customerName: "Mona Adel",
  customerId: "cus_1",
  status: "open",
  unreadCount: 2,
  lastMessageAt: "2026-09-14T08:00:00.000Z",
  lastMessagePreview: "Is my order on the way?",
  canReply: false,
  assignedTo: null,
});

const message = fake<WhatsappMessage>({
  id: "msg_1",
  direction: "in",
  type: "text",
  body: "Is my order on the way?",
  templateName: null,
  status: "received",
  error: null,
  createdAt: "2026-09-14T08:00:00.000Z",
});

/** The conversation list comes through api.request (/inbox/conversations); anything else stays pending. */
function serveConversations(conversations: InboxConversation[]) {
  api.request.mockImplementation(((path: string) =>
    String(path).startsWith("/workspaces/ws_1/inbox/conversations?")
      ? Promise.resolve({ conversations, nextCursor: null, counts: { open: conversations.length, mine: 0, unread: 1 } })
      : new Promise<never>(() => undefined)) as never);
}

describe("InboxPage", () => {
  it("sends the merchant to the WhatsApp settings card when WhatsApp isn't connected", async () => {
    api.getWhatsappIntegration.mockResolvedValue({ connected: false });

    const { user } = renderWithProviders(<InboxPage />, { route: "/inbox" });

    expect(await screen.findByText("WhatsApp isn't connected yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Connect WhatsApp" }));
    expect(currentPath()).toBe("/settings?tab=whatsapp");
    // Nothing is fetched until the integration exists.
    expect(api.request).not.toHaveBeenCalled();
    expect(api.listWhatsappMessages).not.toHaveBeenCalled();
  });

  it("lists conversations and opens a thread with the closed-window notice", async () => {
    api.getWhatsappIntegration.mockResolvedValue(
      fake({ connected: true, status: "connected", phoneNumberId: "123", webhook: { url: "", verifyToken: "" } })
    );
    serveConversations([conversation]);
    api.listWhatsappMessages.mockResolvedValue({ messages: [message], nextCursor: null });

    const { user } = renderWithProviders(<InboxPage />, { route: "/inbox" });

    await user.click(await screen.findByRole("button", { name: /Mona Adel/ }));
    expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/inbox/conversations?status=open&limit=30");
    expect(await screen.findByRole("heading", { name: "Mona Adel" })).toBeInTheDocument();
    // The thread's messages still come from listWhatsappMessages.
    expect(api.listWhatsappMessages).toHaveBeenCalledWith("ws_1", "conv_1", expect.anything());
    expect(screen.getAllByText("Is my order on the way?").length).toBeGreaterThan(1);
    expect(screen.getByText(/24-hour window is closed/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Customer profile" })).toHaveAttribute(
      "href",
      "/customers/cus_1"
    );
  });

  it("opens the conversation a customer's page asked for, even a closed one", async () => {
    api.getWhatsappIntegration.mockResolvedValue(fake({ connected: true, status: "connected", phoneNumberId: "123", webhook: { url: "", verifyToken: "" } }));
    api.listWhatsappMessages.mockResolvedValue({ messages: [message], nextCursor: null });
    const closed = fake<InboxConversation>({ ...conversation, id: "conv_9", customerName: "Huda Samir", status: "closed", unreadCount: 0 });
    api.request.mockImplementation((async (path: string) => {
      if (path.includes("/conversations/conv_9/customer")) return { customer: { id: "cus_9", phone: "201098765432" }, stats: null, orders: [] };
      if (path.includes("search=201098765432")) return { conversations: [closed], nextCursor: null, counts: { open: 0, mine: 0, unread: 0 } };
      if (path.startsWith("/workspaces/ws_1/inbox/conversations?")) return { conversations: [conversation], nextCursor: null, counts: { open: 1, mine: 0, unread: 1 } };
      return new Promise(() => undefined);
    }) as never);
    renderWithProviders(<InboxPage />, { route: "/inbox?conversation=conv_9" });
    expect(await screen.findByRole("heading", { name: "Huda Samir" })).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe("/inbox"));
  });
});
