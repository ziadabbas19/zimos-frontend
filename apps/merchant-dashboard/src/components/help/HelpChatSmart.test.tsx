import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError, type AssistantAnswer } from "@store-builder/api-client";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HelpChat } from "./HelpChat";
import "./HelpPanel"; // Loaded ahead, so opening it in a test does not wait for the file.

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), ASSISTANT_ENABLED: true }));

const answer = (over: Partial<AssistantAnswer> = {}): { answer: AssistantAnswer } => ({
  answer: { text: "You have **12** orders.", guide: null, links: [], next: [], support: false, ...over },
});
const box = () => screen.getByRole("textbox", { name: "Write your question…" });

async function openChat(route = "/orders") {
  const { user } = renderWithProviders(<HelpChat />, { route, locale: "en" });
  await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
  await screen.findByRole("dialog");
  return user;
}

describe("HelpChat with the assistant on", () => {
  it("asks the API what was typed, shows its answer, guide and page, and sends the conversation with the next question", async () => {
    let first = true;
    const calls = fakeBackend({
      "POST /assistant": () => {
        const said = first ? answer({ guide: "add-product", links: [{ label: "Order 1024", to: "/orders/0b9f8a52-3c0e-4a55-9b1b-0d8f3a1c2e4d" }], next: ["And last month?"] }) : answer({ text: "Nine." });
        first = false;
        return said;
      },
    });
    const user = await openChat();
    await user.type(box(), "how many orders{Enter}");

    const reply = await waitFor(() => screen.getByText((_, el) => el?.getAttribute("data-slot") === "help-reply"));
    expect(within(reply).getByText("12").tagName).toBe("STRONG");
    expect(within(reply).getByRole("button", { name: "Open the page" })).toBeInTheDocument();
    expect(calls[0].body).toMatchObject({ question: "how many orders", history: [], locale: "en", page: "/orders", guides: expect.arrayContaining(["add-product"]) });

    await user.click(screen.getByRole("button", { name: "And last month?" }));
    expect(await screen.findByText("Nine.")).toBeInTheDocument();
    expect(callsTo(calls, "POST", "/assistant")[1].body).toMatchObject({
      question: "And last month?",
      history: [
        { from: "me", text: "how many orders" },
        { from: "bot", text: "You have **12** orders." },
      ],
    });

    await user.click(screen.getByRole("button", { name: "Order 1024" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/orders/0b9f8a52-3c0e-4a55-9b1b-0d8f3a1c2e4d");
  });

  it("offers questions about the store, and waits for one answer before taking the next", async () => {
    const calls = fakeBackend({});
    const user = await openChat();
    await user.click(screen.getByRole("button", { name: "What is my store still missing?" }));
    expect(screen.getByText("Looking…")).toBeInTheDocument();
    await user.type(box(), "another{Enter}");
    expect(callsTo(calls, "POST", "/assistant")).toHaveLength(1);
    // Starting again drops the question still being answered.
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(screen.queryByText("Looking…")).not.toBeInTheDocument();
  });

  it("falls back to the written answers when the API cannot answer, and says when the day's questions are used up", async () => {
    let error = new ApiError("no", 503, "ASSISTANT_UNAVAILABLE");
    fakeBackend({
      "POST /assistant": () => {
        throw error;
      },
    });
    const user = await openChat("/");
    await user.type(box(), "create a discount code{Enter}");
    expect(await screen.findByText((_, el) => el?.getAttribute("data-slot") === "help-answer")).toBeInTheDocument();

    error = new ApiError("no", 429, "ASSISTANT_LIMIT");
    await user.type(box(), "qwerty zzz{Enter}");
    expect(await screen.findByText(/Today's questions about your store are used up/)).toBeInTheDocument();
  });

  it("shows markup in an answer as text", async () => {
    fakeBackend({ "POST /assistant": answer({ text: "- <img src=x onerror=alert(1)>\n- two" }) });
    const user = await openChat();
    await user.type(box(), "show me a list{Enter}");
    expect(await screen.findByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
  });
});
