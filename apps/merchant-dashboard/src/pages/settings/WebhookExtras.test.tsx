import { expect, it } from "vitest";
import { act, screen } from "@testing-library/react";
import { testWorkspace } from "@/test/mocks";
import { fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { WebhookDeliveryLog } from "./WebhookExtras";

const delivery = (id: string, eventType: string, status: string) => ({
  id,
  eventType,
  status,
  url: "https://shop.example/hook",
  attemptCount: 1,
  lastResponseStatus: 500,
  lastError: null,
  createdAt: "2026-12-01T10:00:00Z",
});

it("keeps the filter's own deliveries when the one before it answers late", async () => {
  let answerAll: (page: unknown) => void = () => undefined;
  fakeBackend({
    "GET /deliveries": ({ path }: { path: string }) =>
      path.includes("status=failed")
        ? { deliveries: [delivery("d2", "order.cancelled", "failed")], nextCursor: null }
        : new Promise((resolve) => (answerAll = resolve)),
  });
  const { user } = renderWithProviders(<WebhookDeliveryLog />, { route: "/settings", workspace: { currentWorkspace: { ...testWorkspace, role: "owner" } } });

  await user.click(await screen.findByRole("button", { name: "Failed" }));
  await screen.findByText("order.cancelled");
  await act(async () => answerAll({ deliveries: [delivery("d1", "order.created", "delivered")], nextCursor: null }));
  expect(screen.getByText("order.cancelled")).toBeInTheDocument();
  expect(screen.queryByText("order.created")).toBeNull();
});
