import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HelpChat } from "./HelpChat";
import "./HelpPanel"; // Loaded ahead, so opening it in a test does not wait for the file.

describe("HelpChat", () => {
  it("opens from its button with the questions about this page first, and answers one with its steps, picture and page", async () => {
    const { user } = renderWithProviders(<HelpChat />, { route: "/shipping", locale: "en" });
    await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
    await screen.findByRole("dialog");
    const chat = screen.getByRole("dialog", { name: "Zimos assistant" });
    expect(within(chat).getByText("Questions about this page")).toBeInTheDocument();

    await user.click(within(chat).getByRole("button", { name: "How do I set the shipping price for each governorate?" }));
    const answer = within(chat).getByText((_, el) => el?.getAttribute("data-slot") === "help-answer");
    expect(within(answer).getByText("Open «Shipping & Tax», then «Shipping prices».")).toBeInTheDocument();
    expect(within(answer).getByRole("img", { name: "Where it is on the page" })).toHaveAttribute("src", "/help/en/shipping.webp");

    await user.click(within(answer).getByRole("button", { name: "Open the page" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/shipping");
  });

  it("answers a typed question, in Arabic with the Arabic picture", async () => {
    const { user } = renderWithProviders(<HelpChat />, { route: "/", locale: "ar" });
    await user.click(screen.getByRole("button", { name: "مساعد زيموس" }));
    await screen.findByRole("dialog");
    await user.type(screen.getByRole("textbox", { name: "اكتب سؤالك…" }), "ازاي اعمل كود خصم{Enter}");
    const answer = screen.getByText((_, el) => el?.getAttribute("data-slot") === "help-answer");
    expect(within(answer).getByText("اضغط «كود جديد».")).toBeInTheDocument();
    expect(within(answer).getByRole("img")).toHaveAttribute("src", "/help/ar/discounts.webp");
  });

  it("lists a topic's questions, and sends what it cannot answer to support", async () => {
    const { user } = renderWithProviders(<HelpChat />, { route: "/", locale: "en" });
    await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Orders" }));
    expect(screen.getByRole("button", { name: "How do I confirm orders?" })).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Write your question…" }), "qwerty zzz{Enter}");
    await user.click(screen.getByRole("button", { name: "Contact support" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/support");
  });

  it("closes with Escape, and stays out of the editors", async () => {
    const { user, unmount } = renderWithProviders(<HelpChat />, { route: "/orders", locale: "en" });
    await user.click(screen.getByRole("button", { name: "Zimos assistant" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    unmount();

    renderWithProviders(<HelpChat />, { route: "/website/abc/edit", locale: "en" });
    expect(screen.queryByRole("button", { name: "Zimos assistant" })).not.toBeInTheDocument();
  });
});
