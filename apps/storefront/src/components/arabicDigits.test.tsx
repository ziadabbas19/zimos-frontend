import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { validPayerNumber, type ProofDraft } from "@/lib/manualPayments";

// Numbers typed on an Arabic keypad: the API keeps 0-9 only, so every form
// sends them that way.

const sent = vi.hoisted(() => ({ calls: [] as Array<{ path: string; body?: Record<string, unknown> }> }));
vi.mock("next/navigation", () => ({ useParams: () => ({ workspaceId: "ws1" }), usePathname: () => "/", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn(), useTrackOnce: () => undefined }));
vi.mock("@/lib/botGuard", async (original) => ({ ...(await original<object>()), botGuardAutosaveFields: async () => ({}) }));
vi.mock("@/lib/apiClient", () => {
  const client = {
    request: async (path: string, opts: { body?: Record<string, unknown> } = {}) => {
      sent.calls.push({ path, body: opts.body });
      return path.endsWith("/newsletter") ? { newsletter: { enabled: true, placement: "footer", footer: true } } : { token: "student", result: null, order: null };
    },
    trackOrder: async (_ws: string, phone: string, number: string) => {
      sent.calls.push({ path: "/track", body: { phone, number } });
      return null;
    },
  };
  return { createStorefrontApiClient: () => client };
});

import { FunnelOptIn } from "./funnel/FunnelOptIn";
import { LearnHome } from "./LearnPortal";
import { NewsletterSignup } from "./offers/Engagement";
import { PageForm } from "./page-renderer/PageForm";
import { XsContactForm } from "./page-renderer/xs/XsContactForm";
import { ReviewForm } from "./reviews/ReviewForm";
import { ProofFields } from "./checkout/ManualPayment";
import { TrackOrder } from "./TrackOrder";

const TYPED = "٠١٠ ١٢٣٤ ٥٦٧٨";
const PHONE = "01012345678";
const show = (node: ReactNode) =>
  render(
    <StoreContextProvider locale="en" store={{ workspaceId: "ws1", id: "ws1", name: "Shop", currency: "EGP", checkout: {} } as unknown as StoreInfo}>
      {node}
    </StoreContextProvider>
  );
const type = (selector: string, value: string) => fireEvent.change(document.querySelector(selector)!, { target: { value } });
const submit = () => fireEvent.submit(document.querySelector("form")!);
const last = () => sent.calls[sent.calls.length - 1]?.body;

beforeEach(() => {
  sent.calls = [];
  localStorage.clear();
});
afterEach(cleanup);

describe("a phone typed in Arabic digits", () => {
  it("signs up on a funnel's opt-in", async () => {
    show(<FunnelOptIn anchorId="a" workspaceId="ws1" funnelId="f1" sessionId="s1" stepName="Opt in" pending={false} advanceError={null} onSignedUp={() => {}} />);
    type("#opt-in-name", "سلمى");
    type("#opt-in-phone", TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
  });

  it("is sent by a page's form and by the contact line", async () => {
    const labels = { needContact: "", sent: "", error: "", invalidPhone: "", consent: "" } as never;
    show(<PageForm workspaceId="ws1" elementId="e1" title="" submitLabel="Send" successMessage="" askConsent={false} labels={labels} />);
    type('input[type="tel"]', TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
    cleanup();
    sent.calls = [];
    show(<XsContactForm workspaceId="ws1" elementId="e1" heading="" contactPlaceholder="Phone or email" messagePlaceholder="" buttonLabel="Send" disabled={false} copy={{} as never} />);
    type("form input", TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
  });

  it("goes with a review", async () => {
    show(<ReviewForm workspaceId="ws1" productId="p1" />);
    fireEvent.click(document.querySelectorAll('input[type="radio"]')[4]);
    type('input[type="tel"]', TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
  });

  it("joins the store's list", async () => {
    show(<NewsletterSignup workspaceId="ws1" />);
    await waitFor(() => expect(document.querySelector('input[type="tel"]')).toBeTruthy());
    type('input[type="tel"]', TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
  });

  it("signs a student in, the code too", async () => {
    show(<LearnHome workspaceId="ws1" />);
    await waitFor(() => expect(document.querySelector("#student-phone")).toBeTruthy());
    type("#student-phone", TYPED);
    submit();
    await waitFor(() => expect(last()?.phone).toBe(PHONE));
    await waitFor(() => expect(document.querySelector("#student-code")).toBeTruthy());
    type("#student-code", "١٢٣٤٥٦");
    submit();
    await waitFor(() => expect(last()).toMatchObject({ phone: PHONE, code: "123456" }));
  });
});

describe("other numbers typed in Arabic digits", () => {
  it("names the wallet a transfer was paid from", () => {
    function Proof() {
      const [draft, setDraft] = useState<ProofDraft>({ payerNumber: "", file: null });
      return (
        <>
          <ProofFields value={draft} onChange={setDraft} errors={{}} idPrefix="p" />
          <output>{draft.payerNumber}</output>
        </>
      );
    }
    show(<Proof />);
    type('input[dir="ltr"]', "٠١٠١٢٣٤٥٦٧٨");
    expect(document.querySelector("output")!.textContent).toBe(PHONE);
    expect(validPayerNumber(document.querySelector("output")!.textContent!)).toBe(true);
  });

  it("finds an order by its number", async () => {
    show(<TrackOrder />);
    type("#track-phone", TYPED);
    type("#track-number", "#ORD-١٠٠١");
    submit();
    await waitFor(() => expect(last()).toEqual({ phone: PHONE, number: "ORD-1001" }));
    expect(screen.getAllByText(/./).length).toBeGreaterThan(0);
  });
});
