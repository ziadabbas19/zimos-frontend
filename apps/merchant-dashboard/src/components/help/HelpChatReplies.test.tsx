import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HelpChat } from "./HelpChat";
import "./HelpPanel"; // Loaded ahead, so opening it in a test does not wait for the file.

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), ASSISTANT_ENABLED: true }));

const box = () => screen.getByRole("textbox", { name: "Write your question…" });

describe("HelpChat's written short answers", () => {
  it("answers what a word means at once, without asking the API, with its page", async () => {
    const calls = fakeBackend({});
    const { user } = renderWithProviders(<HelpChat />, { route: "/orders", locale: "en" });
    await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
    await screen.findByRole("dialog");
    await user.type(box(), "how is the delivery rate calculated{Enter}");

    const reply = await waitFor(() => screen.getByText((_, el) => el?.getAttribute("data-slot") === "help-reply"));
    expect(within(reply).getByText(/delivered ÷ \(delivered \+ returned\)/)).toBeInTheDocument();
    expect(callsTo(calls, "POST", "/assistant")).toHaveLength(0);
    await user.click(within(reply).getByRole("button", { name: "Open the page" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/analytics");
  });

  it("says thanks back, and still sends a question about the store to the API", async () => {
    const calls = fakeBackend({ "POST /assistant": () => ({ answer: { text: "Twelve.", guide: null, links: [], next: [], support: false } }) });
    const { user } = renderWithProviders(<HelpChat />, { route: "/orders", locale: "en" });
    await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
    await screen.findByRole("dialog");
    await user.type(box(), "thanks{Enter}");
    expect(await screen.findByText(/You're welcome/)).toBeInTheDocument();
    await user.type(box(), "how many orders came today{Enter}");
    expect(await screen.findByText("Twelve.")).toBeInTheDocument();
    expect(callsTo(calls, "POST", "/assistant")).toHaveLength(1);
  });
});
