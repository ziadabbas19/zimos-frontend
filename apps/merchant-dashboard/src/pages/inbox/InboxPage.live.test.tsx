import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import type { InboxConversation, InboxStreamEvent } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";

// The inbox beside the live stream: a burst of events is one read a second, a
// hidden tab reads nothing until it is looked at, and the poll slows down
// while the stream is open.

const h = vi.hoisted(() => ({ fire: (() => undefined) as (event: unknown) => void, live: true }));
vi.mock("./useInboxLive", () => ({
  isInboxLive: () => h.live,
  useInboxLive: (_workspaceId: string, onChange: (event: unknown) => void) => {
    h.fire = onChange;
  },
}));

const { InboxPage } = await import("./InboxPage");

const conversation = fake<InboxConversation>({ id: "conv_1", phone: "201098765432", customerName: "Mona Adel", customerId: "cus_1", status: "open", unreadCount: 0, lastMessageAt: "2026-09-14T08:00:00.000Z", lastMessagePreview: "Hi", canReply: false, assignedTo: null });
const event = { type: "change", conversationId: "conv_1" } as unknown as InboxStreamEvent;
let reads = 0;
let visible: DocumentVisibilityState = "visible";
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(async () => {
  h.live = true;
  visible = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visible);
  api.getWhatsappIntegration.mockResolvedValue(fake({ connected: true, status: "connected", phoneNumberId: "123", webhook: { url: "", verifyToken: "" } }));
  api.request.mockImplementation(((path: string) => {
    if (!String(path).startsWith("/workspaces/ws_1/inbox/conversations?")) return new Promise<never>(() => undefined);
    reads += 1;
    return Promise.resolve({ conversations: [conversation], nextCursor: null, counts: { open: 1, mine: 0, unread: 0 } });
  }) as never);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  renderWithProviders(<InboxPage />, { route: "/inbox" });
  await screen.findByRole("button", { name: /Mona Adel/ });
  reads = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the inbox beside the live stream", () => {
  it("a burst of events reads the list at once, then once more", async () => {
    act(() => {
      for (let i = 0; i < 20; i += 1) h.fire(event);
    });
    expect(reads).toBe(1);
    await pass(1_100);
    expect(reads).toBeLessThanOrEqual(2);
  });

  it("a hidden tab reads nothing, and reads on return", async () => {
    visible = "hidden";
    act(() => h.fire(event));
    await pass(30_000);
    expect(reads).toBe(0);
    visible = "visible";
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(reads).toBe(1);
  });

  it("polls once a minute while the stream is open, every ten seconds without it", async () => {
    act(() => h.fire(event));
    reads = 0;
    await pass(50_000);
    expect(reads).toBe(0);
    await pass(20_000);
    expect(reads).toBe(1);
    h.live = false;
    await pass(30_000);
    expect(reads).toBe(4);
  });
});
