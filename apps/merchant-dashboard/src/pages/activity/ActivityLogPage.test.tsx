import { afterEach, describe, expect, it } from "vitest";
import { act, screen, within } from "@testing-library/react";
import type { ActivityLogEntry } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { setStoreZone } from "@/lib/reportRange";
import { ActivityLogPage } from "./ActivityLogPage";

const row = (id: string, who: string) =>
  fake<ActivityLogEntry>({ id, action: "order.updated", entityType: "Order", entityId: id, actor: { id: `u_${id}`, fullName: who, email: null }, createdAt: "2026-12-20T10:00:00.000Z" });

describe("the activity log", () => {
  afterEach(() => setStoreZone(undefined));

  it("shows the answer of the period chosen last, whichever comes in last", async () => {
    api.listWorkspaceMembers.mockResolvedValue([]);
    const answers: Array<{ path: string; answer: (v: unknown) => void }> = [];
    fakeBackend({ "GET /audit-logs": ({ path }: { path: string }) => new Promise((answer) => answers.push({ path, answer })) });
    const { user } = renderWithProviders(<ActivityLogPage />);
    await act(async () => answers[0].answer({ logs: [row("a", "Everyone Always")], nextCursor: null }));
    expect(await screen.findByText(/Everyone Always/)).toBeInTheDocument();

    for (const name of ["Today", "Yesterday"]) {
      await user.click(screen.getByRole("button", { name: /^Period: / }));
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name }));
    }
    expect(answers).toHaveLength(3);
    await act(async () => answers[2].answer({ logs: [row("c", "Of Yesterday")], nextCursor: null }));
    await act(async () => answers[1].answer({ logs: [row("b", "Of Today")], nextCursor: null }));
    expect(await screen.findByText(/Of Yesterday/)).toBeInTheDocument();
    expect(screen.queryByText(/Of Today/)).not.toBeInTheDocument();
  });

  // 22:30 on the 19th and 00:30 on the 20th in New York; one day in Cairo.
  it.each([
    ["America/New_York", 2, "10:30 PM"],
    ["Africa/Cairo", 1, "05:30 AM"],
  ])("cuts the days and tells the time by the store's clock (%s)", async (zone, days, first) => {
    setStoreZone(zone);
    api.listWorkspaceMembers.mockResolvedValue([]);
    const logs = [
      { ...row("late", "Late One"), createdAt: "2026-12-20T05:30:00.000Z" },
      { ...row("early", "Early One"), createdAt: "2026-12-20T03:30:00.000Z" },
    ];
    fakeBackend({ "GET /audit-logs": { logs, nextCursor: null } });
    const { container } = renderWithProviders(<ActivityLogPage />);
    await screen.findByText(/Early One/);
    expect(container.querySelectorAll('[data-slot="activity-day"]')).toHaveLength(days);
    expect(screen.getByText(first)).toBeInTheDocument();
  });
});
