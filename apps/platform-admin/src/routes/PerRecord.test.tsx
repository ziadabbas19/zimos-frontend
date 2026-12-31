import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import * as adminApi from "@/lib/adminApi";

/** The console's own routes: opening another record from an open one starts its page empty. */

vi.mock("@/context/AuthContext", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ can: () => true, user: { id: "me" }, status: "authenticated" }),
}));
vi.mock("@/routes/ProtectedRoute", async () => {
  const { Outlet } = await import("react-router-dom");
  return { ProtectedRoute: () => <Outlet /> };
});
// The frame's own requests are not what is tested; its page slot is.
vi.mock("@/components/AdminLayout", async () => {
  const { Suspense } = await import("react");
  const { Link, Outlet } = await import("react-router-dom");
  return {
    AdminLayout: () => (
      <Suspense fallback={null}>
        <Link to="/payment-proofs/b">proof b</Link>
        <Link to="/tickets/b">ticket b</Link>
        <Outlet />
      </Suspense>
    ),
  };
});
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  getPaymentProof: vi.fn(),
  getTicket: vi.fn(),
}));

const api = vi.mocked(adminApi);

beforeEach(() => {
  api.getPaymentProof.mockImplementation(
    async (id) =>
      ({
        proof: {
          id,
          status: "pending",
          purpose: "topup",
          method: { code: "instapay" },
          workspace: { id: "w", name: `Store ${id}` },
          requestedAmount: 50000,
          currency: "EGP",
          receivingNumber: "1",
          senderPhone: "2",
          createdAt: "2026-12-01T00:00:00Z",
        },
        invoice: null,
        wallet: null,
        image: { url: "x", expiresAt: "2026-12-01T00:00:00Z" },
        approvalBlockers: [],
      }) as never
  );
  api.getTicket.mockImplementation(
    async (id) =>
      ({
        ticket: { id, subject: `Subject ${id}`, status: "open", priority: "normal", category: "billing", workspaceId: "w", createdAt: "2026-12-01T00:00:00Z", lastMessageAt: "2026-12-01T00:00:00Z" },
        messages: [],
      }) as never
  );
});

describe("a page about one record", () => {
  it("does not carry the amount typed for one transfer proof to the next", async () => {
    window.history.pushState({}, "", "/payment-proofs/a");
    render(<App />);
    await screen.findByText("Store a", undefined, { timeout: 20000 });
    fireEvent.change(screen.getByLabelText(/Amount received/), { target: { value: "500" } });
    fireEvent.click(screen.getByText("proof b"));
    await screen.findByText("Store b");
    expect((screen.getByLabelText(/Amount received/) as HTMLInputElement).value).toBe("");
  });

  it("does not carry a reply written on one ticket to the next", async () => {
    window.history.pushState({}, "", "/tickets/a");
    render(<App />);
    await screen.findByRole("heading", { name: /Subject a/ }, { timeout: 20000 });
    fireEvent.change(screen.getByLabelText(/Message/), { target: { value: "For store A only" } });
    fireEvent.click(screen.getByText("ticket b"));
    await waitFor(() => expect(screen.getByRole("heading", { name: /Subject b/ })).toBeTruthy());
    expect((screen.getByLabelText(/Message/) as HTMLTextAreaElement).value).toBe("");
  });
});
