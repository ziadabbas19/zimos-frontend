import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { ENGLISH_WHATSAPP_TEMPLATE } from "@/lib/whatsapp";
import { api, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { WhatsAppMessageSection } from "./WhatsAppMessageSection";

// Settings → WhatsApp message: written to the customer, so its language and
// direction are the message's own, whatever the dashboard speaks.

const preview = () => document.querySelector<HTMLElement>('[data-slot="whatsapp-preview"]')!;
const store = (template: string | null) =>
  fake<Workspace>({ id: "ws_1", name: "Nile Store", role: "owner", settings: { confirmation_whatsapp_template: template } });

beforeEach(() => {
  api.updateWorkspace.mockImplementation(async (_id, payload) => store((payload.settings?.confirmation_whatsapp_template as string | null) ?? null));
});

describe("WhatsAppMessageSection", () => {
  it("shows an Arabic message as an Arabic customer reads it, and offers the English one", async () => {
    workspaceMock.currentWorkspace = store(null);
    const { user } = renderWithProviders(<WhatsAppMessageSection />);
    const box = screen.getByRole("textbox", { name: "Message" });
    expect(box).toHaveAttribute("dir", "rtl");
    expect(preview()).toHaveTextContent("منى علي");
    expect(screen.getByText(/Your customer reads this message/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Write it in English" }));
    expect(box).toHaveValue(ENGLISH_WHATSAPP_TEMPLATE);
    expect(box).toHaveAttribute("dir", "ltr");
    expect(preview()).toHaveTextContent("Hello Mona Ali, this is the Nile Store team.");
    await user.click(screen.getByRole("button", { name: "Save message" }));
    await waitFor(() =>
      expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", { settings: { confirmation_whatsapp_template: ENGLISH_WHATSAPP_TEMPLATE } })
    );
  });

  it("does not offer to replace the merchant's own words", () => {
    workspaceMock.currentWorkspace = store("Hi {customerName}!");
    renderWithProviders(<WhatsAppMessageSection />);
    expect(screen.queryByRole("button", { name: /Write it in/ })).not.toBeInTheDocument();
  });
});
