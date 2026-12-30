import { afterEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import type { LiveCount } from "@store-builder/api-client";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LIVE_EVERY_MS, LiveHead } from "./LiveHead";

function serve(...answers: Array<number | LiveCount | Error>) {
  let turn = 0;
  api.request.mockImplementation((async (path: string) => {
    if (!String(path).endsWith("/analytics/live/count")) throw new Error("404");
    const answer = answers[Math.min(turn++, answers.length - 1)];
    if (answer instanceof Error) throw answer;
    return typeof answer === "number" ? { activeVisitors: answer, places: [] } : answer;
  }) as never);
}

afterEach(() => vi.useRealTimers());

describe("LiveHead", () => {
  it("says how many are on the store now, and opens the realtime page", async () => {
    serve(3);
    const { container } = renderWithProviders(<LiveHead>the period</LiveHead>);
    expect(await screen.findByRole("link", { name: "Live visitors 3" })).toHaveAttribute("href", "/analytics/realtime");
    expect(container.querySelector("[data-live]")).not.toBeNull();
    expect(screen.getByText("the period")).toBeInTheDocument();
  });

  it("keeps the count on the line of what it stands beside", async () => {
    serve(3);
    renderWithProviders(<LiveHead beside={<a href="/analytics">All reports</a>}>the period</LiveHead>);
    const count = await screen.findByRole("link", { name: "Live visitors 3" });
    expect(count.previousElementSibling).toBe(screen.getByRole("link", { name: "All reports" }));
  });

  it("is quiet with nobody there", async () => {
    serve(0);
    const { container } = renderWithProviders(<LiveHead />, { locale: "ar" });
    expect(await screen.findByRole("link", { name: "الزوار الآن 0" })).toBeInTheDocument();
    expect(container.querySelector("[data-live]")).toBeNull();
  });

  it("names the fullest places on the globe, and leaves out one it cannot place", async () => {
    serve({
      activeVisitors: 9,
      places: [
        { country: "EG", governorate: "giza", visitors: 4 },
        { country: "ZZ", governorate: null, visitors: 2 },
        { country: "SA", governorate: null, visitors: 1 },
      ],
    });
    const { container } = renderWithProviders(<LiveHead />);
    await screen.findByRole("link", { name: "Live visitors 9" });
    const globe = container.querySelector("[data-slot=live-globe]")!;
    expect(globe).toHaveAttribute("aria-hidden", "true");
    expect([...globe.querySelectorAll("bdi")].map((el) => el.textContent)).toEqual(["Giza", "Saudi Arabia"]);
  });

  it("reads again on its own, and shows no old number once it cannot", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve(1, 4, new Error("down"));
    renderWithProviders(<LiveHead />);
    await screen.findByRole("link", { name: "Live visitors 1" });
    await act(() => vi.advanceTimersByTimeAsync(LIVE_EVERY_MS));
    await screen.findByRole("link", { name: "Live visitors 4" });
    await act(() => vi.advanceTimersByTimeAsync(LIVE_EVERY_MS));
    await waitFor(() => expect(screen.queryByRole("link")).not.toBeInTheDocument());
  });

  it("is the period alone on a server from before it", async () => {
    serve(new Error("404"));
    const { container } = renderWithProviders(<LiveHead beside={<b>the reports</b>}>the period</LiveHead>);
    await waitFor(() => expect(container.querySelector("[data-slot=live-head]")).toBeNull());
    expect(screen.getByText("the period")).toBeInTheDocument();
    expect(screen.getByText("the reports")).toBeInTheDocument();
  });
});
