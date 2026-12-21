import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { HelpMark } from "@/components/HelpMark";
import { PageHeader } from "@/components/PageHeader";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { ApiError, getErrorMessage } from "@/lib/errors";

function show(ui: React.ReactNode, locale = "en") {
  localStorage.setItem("zimos.locale", locale);
  return render(
    <MemoryRouter>
      <LocaleProvider>{ui}</LocaleProvider>
    </MemoryRouter>
  );
}

describe("HelpMark", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the explanation out of view until it is asked for", async () => {
    show(<HelpMark>Orders placed on this day.</HelpMark>);
    const mark = screen.getByRole("button", { name: "What is this?" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mark).toHaveAccessibleDescription("Orders placed on this day.");

    await userEvent.click(mark);
    expect(await screen.findByRole("dialog", { name: "What is this?" })).toHaveTextContent("Orders placed on this day.");
  });

  it("asks in Arabic on an Arabic page", () => {
    show(<HelpMark>الطلبات التي وصلت في هذا اليوم.</HelpMark>, "ar");
    expect(screen.getByRole("button", { name: "ما هذا؟" })).toHaveAccessibleDescription("الطلبات التي وصلت في هذا اليوم.");
  });

  it("leaves a page's live line in view and only its explanation behind the mark", () => {
    show(<PageHeader title="Orders" description="Every order of the store." detail="1 – 21 December" />);
    expect(screen.getByText("1 – 21 December")).toBeVisible();
    expect(screen.getByText("Every order of the store.")).not.toBeVisible();
  });
});

describe("getErrorMessage", () => {
  it("speaks Arabic on an Arabic page and keeps the server's words in English", () => {
    const lost = new ApiError("Failed to fetch", 0);
    const english = show(null);
    expect(getErrorMessage(lost)).toMatch(/Can't reach the server/);
    english.unmount();
    show(null, "ar");
    expect(getErrorMessage(lost)).toMatch(/[\u0600-\u06ff]/);
    expect(getErrorMessage(lost)).not.toMatch(/[A-Za-z]/);
  });
});
