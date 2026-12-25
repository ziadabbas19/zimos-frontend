import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import type { Workspace } from "@store-builder/api-client";
import { HELP_QUESTIONS } from "@/components/help/helpTopics";
import { HELP_REPLIES } from "@/components/help/helpReplies";
import { findNavItem, NAV_GROUPS, navFamily, sidebarRow } from "@/lib/navigation";
import { MarketingPage } from "@/pages/marketing/MarketingPage";
import { SHOWN_PAYMENT_SECTIONS } from "@/pages/payments/paymentSections";
import { isSettingsSectionShown, SETTINGS_SECTIONS } from "@/pages/settings/settingsSections";
import { SettingsPage } from "@/pages/settings/SettingsPage";
import { SHOWN_SHIPPING_TABS } from "@/pages/shipping/ShippingTabs";
import { ShippingTaxPage } from "@/pages/shipping/ShippingTaxPage";
import { PaymentsPage } from "@/pages/payments/PaymentsPage";
import { fakeBackend } from "@/test/fakeBackend";
import { fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";

vi.mock("@/lib/features", async (original) => ({ ...(await original<object>()), APPS_ENABLED: true, BLOG_ENABLED: true, MCP_ENABLED: true }));

/** What became an app is set up in the library alone: its old places are gone, and their addresses lead there. */

beforeEach(() => {
  fakeBackend({});
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner", permissions: SYSTEM_ROLE_PERMISSIONS.owner });
  workspaceMock.workspaces = [workspaceMock.currentWorkspace];
});

function Here() {
  const { pathname, search } = useLocation();
  return <p data-testid="here">{pathname + search}</p>;
}

function landing(route: string) {
  renderWithProviders(
    <Routes>
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/shipping" element={<ShippingTaxPage />} />
      <Route path="/payments" element={<PaymentsPage />} />
      <Route path="*" element={<Here />} />
    </Routes>,
    { route }
  );
  return screen.findByTestId("here").then((at) => at.textContent);
}

describe("the places apps left", () => {
  it("has no row in the menu but Apps for a feature that is an app", () => {
    const rows = NAV_GROUPS.flatMap((group) => group.items).filter((item) => !item.under).map((item) => item.to);
    for (const page of ["/blog", "/reviews", "/automations", "/loyalty", "/gift-cards", "/offers"]) expect(rows, page).not.toContain(page);
    expect(rows).toEqual(expect.arrayContaining(["/apps", "/discounts", "/marketing", "/orders", "/catalog"]));
    expect(sidebarRow(findNavItem("/blog")!, () => true)?.to).toBe("/apps");
    expect(sidebarRow(findNavItem("/offers/bundles")!, () => true)?.to).toBe("/apps");
    expect(navFamily(findNavItem("/discounts")!).map((item) => item.to)).toEqual(["/discounts", "/offers/order-rules"]);
  });

  it("leaves the settings, shipping and payments only what is theirs", () => {
    const settings = SETTINGS_SECTIONS.filter(isSettingsSectionShown).map((section) => section.id);
    for (const id of ["whatsapp", "order-emails", "developers"]) expect(settings).not.toContain(id);
    expect(settings).toContain("identity");
    expect(SHOWN_SHIPPING_TABS).toEqual(["rates", "options", "taxes"]);
    expect(SHOWN_PAYMENT_SECTIONS.map((section) => section.id)).toEqual(["methods"]);
  });

  it.each([
    ["/settings?tab=whatsapp", "/apps/whatsapp"],
    ["/settings#whatsapp", "/apps/whatsapp"],
    ["/settings#order-emails", "/apps/order-emails"],
    ["/settings?tab=developers", "/apps?type=connect"],
    ["/shipping?tab=carriers", "/apps?type=shipping"],
    ["/payments?tab=gateways", "/apps?type=payments"],
    ["/payments?tab=manual", "/apps?type=payments"],
  ])("takes the old address %s to %s", async (from, to) => {
    expect(await landing(from)).toBe(to);
  });

  it.each([
    ["/settings", <SettingsPage />],
    ["/shipping", <ShippingTaxPage />],
    ["/payments", <PaymentsPage />],
    ["/marketing", <MarketingPage />],
  ])("leaves no line on %s that only points at the library: the menu has it", async (route, page) => {
    const { container } = renderWithProviders(page, { route });
    await screen.findAllByRole("heading");
    expect(container.querySelector('a[href^="/apps"]')).toBeNull();
  });

  it("tells the way to them as it is now", () => {
    const guide = (id: string) => HELP_QUESTIONS.find((question) => question.id === id)!;
    expect(guide("pixels").steps.en).toEqual([
      "Open «Apps», then «Pixels & tracking».",
      "Choose Meta, TikTok, or the platform you advertise on, and add its pixel.",
      "Paste the pixel's ID from the ads account, and save: visits and orders reach your ads.",
    ]);
    for (const question of HELP_QUESTIONS) {
      expect(question.steps.en, question.id).toHaveLength(question.steps.ar.length);
      expect(question.steps.en.join(" "), question.id).not.toContain("«Offers & discounts»");
    }
    for (const reply of HELP_REPLIES) expect(reply.answer.en, reply.id).not.toMatch(/«Offers»|«Couriers»|«API keys and webhooks»/);
  });
});
