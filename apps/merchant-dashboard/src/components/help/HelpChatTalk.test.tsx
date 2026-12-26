import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { OrderPipeline } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { fakeBackend } from "@/test/fakeBackend";
import { api, fake } from "@/test/mocks";
import { HelpChat } from "./HelpChat";
import "./HelpPanel"; // Loaded ahead, so opening it in a test does not wait for the file.

async function open(locale: "en" | "ar" = "ar") {
  const { user } = renderWithProviders(<HelpChat />, { route: "/", locale });
  await user.click(screen.getByRole("button", { name: locale === "ar" ? "مساعد زيموس" : "Zimos assistant" }));
  await screen.findByRole("dialog");
  const box = screen.getByRole("textbox");
  return { user, type: (text: string) => user.type(box, `${text}{Enter}`) };
}

describe("HelpChat as a conversation", () => {
  it("greets back, and offers something to ask next", async () => {
    const { type } = await open();
    await type("مساء الخير");
    expect(screen.getByText(/مساء النور يا Amr/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "كم طلبًا ينتظر التأكيد؟" }).length).toBeGreaterThan(1);
  });

  it("answers the greeting and the question that came with it", async () => {
    const { type } = await open();
    await type("مساء الخير ازاي اعمل كود خصم");
    expect(screen.getByText(/مساء النور/)).toBeInTheDocument();
    expect(screen.getByText("اضغط «كود جديد».")).toBeInTheDocument();
  });

  it("reads the store's numbers without the API's assistant", async () => {
    api.getOrderPipeline.mockResolvedValue(fake<OrderPipeline>({ stages: { pending_confirmation: 7 }, total: 7 }));
    api.getConfirmationQueueCounts.mockResolvedValue(fake({ pendingDue: 7 }));
    const { user } = await open();
    await user.click(screen.getByRole("button", { name: "كم طلبًا ينتظر التأكيد؟" }));
    expect(await screen.findByText("7")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "افتح الصفحة" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/confirmation-queue");
  });

  it("says so when the numbers could not be read", async () => {
    fakeBackend({ "GET /analytics/overview": new Error("down") });
    const { type } = await open("en");
    await type("sales today");
    expect(await screen.findByText(/couldn't read your store's numbers/)).toBeInTheDocument();
  });

  it("tells another joke when asked", async () => {
    const { user, type } = await open();
    await type("قولي نكتة");
    const first = document.querySelectorAll("[data-slot=help-reply]")[0].textContent;
    await user.click(screen.getByRole("button", { name: "نكتة كمان" }));
    expect(document.querySelectorAll("[data-slot=help-reply]")[1].textContent).not.toBe(first);
  });
});
