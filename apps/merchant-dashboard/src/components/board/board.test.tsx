import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BoardCard, Change, CohortTable, PeakCard, RankBars, StatCard, StepsChart, TrendChart, type PeakMetric } from ".";
import { labelIndexes, niceTicks, signedTicks, smoothPath } from "./plot";

const money = (v: number) => `EGP ${v}`;
const points = [
  { label: "1 Dec", value: 10, previous: 4, previousLabel: "1 Nov" },
  { label: "2 Dec", value: 40, previous: 8, previousLabel: "2 Nov" },
  { label: "3 Dec", value: 0, previous: 12, previousLabel: "3 Nov" },
];
const lines = { currentLabel: "This period", previousLabel: "Before" };

describe("the arithmetic", () => {
  it("rounds the axis to numbers a person would pick", () => {
    expect(niceTicks(0)).toEqual([0]);
    expect(niceTicks(40)).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(437)).toEqual([0, 200, 400, 600]);
    for (const max of [0.3, 1, 7, 99, 101, 12345, 999999]) expect(niceTicks(max).at(-1)).toBeGreaterThanOrEqual(max);
  });

  it("goes under zero for a loss, with zero among its lines", () => {
    expect(signedTicks(0, 40)).toEqual(niceTicks(40));
    expect(signedTicks(-15, 40)).toEqual([-20, -10, 0, 10, 20, 30, 40]);
    expect(signedTicks(-40, 0)).toEqual([-40, -30, -20, -10, 0]);
  });

  it("never lets the curve leave the range of the points it joins", () => {
    const path = smoothPath([[0, 100], [10, 100], [20, 0], [30, 100], [40, 100]]);
    const ys = [...path.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
    expect(smoothPath([])).toBe("");
  });

  it("keeps the last label and as many before it as fit, evenly apart", () => {
    expect(labelIndexes(7, 700)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(labelIndexes(1, 300)).toEqual([0]);
    expect(labelIndexes(0, 300)).toEqual([]);
    for (const [count, width] of [[30, 300], [21, 613], [24, 280], [365, 290]]) {
      const shown = labelIndexes(count, width);
      expect(shown.at(-1)).toBe(count - 1);
      expect(shown.length).toBeGreaterThan(1);
      expect(((shown[1] - shown[0]) / (count - 1)) * width).toBeGreaterThanOrEqual(72);
    }
  });
});

describe("Change", () => {
  it("says the direction in words and flips the colour, not the arrow, for a figure that should fall", () => {
    renderWithProviders(
      <>
        <Change percent={12.5} />
        <Change percent={12.5} inverted />
        <Change percent={-3} inverted />
        <Change percent={null} />
      </>
    );
    const [good, bad] = screen.getAllByText("up").map((el) => el.parentElement!);
    expect(good).toHaveAttribute("data-tone", "good");
    expect(good).toHaveTextContent("12.5%");
    expect(bad).toHaveAttribute("data-tone", "bad");
    expect(screen.getByText("down").parentElement).toHaveAttribute("data-tone", "good");
    expect(screen.getByText("nothing to compare with")).toBeInTheDocument();
  });
});

describe("the line charts", () => {
  it("passes over a day with no figure, and says so in the table", () => {
    const gap = [points[0], { ...points[0], label: "Gap", value: null, previous: null }, { ...points[0], label: "After" }];
    renderWithProviders(<TrendChart points={gap} format={money} summary="Delivery rate" {...lines} />);
    expect(within(screen.getByRole("row", { name: /^Gap/ })).getAllByText("—")).toHaveLength(2);
    expect(document.querySelector("[data-slot=current]")!.getAttribute("d")).not.toMatch(/NaN/);
  });

  it("reads any point with the arrow keys, and holds every figure in a table", () => {
    renderWithProviders(<TrendChart points={points} format={money} summary="Orders over time" {...lines} />);
    const plot = screen.getByRole("img", { name: "Orders over time" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("2 DecEGP 402 NovEGP 8");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(screen.queryByRole("status")).toBeNull();
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(rows[3]).toHaveTextContent("3 DecEGP 0EGP 12");
  });

  it("dots the day that is not over, and keeps it out of the line", () => {
    const { container } = renderWithProviders(<TrendChart points={points.map((p, i) => ({ ...p, partial: i === 2 }))} format={money} summary="Orders" {...lines} />);
    expect(container.querySelector('[data-slot="running"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="current"]')!.getAttribute("d")!.match(/C/g)).toHaveLength(1);
  });

  it("draws no second line and names none without a comparison", () => {
    const { container } = renderWithProviders(<TrendChart points={points.map((p) => ({ ...p, previous: null }))} format={money} summary="Orders" {...lines} />);
    expect(container.querySelector('[data-slot="previous"]')).toBeNull();
    expect(screen.queryByText("Before")).toBeNull();
  });

  it("survives a day alone, a flat period and no points at all", () => {
    for (const rows of [points.slice(0, 1), points.map((p) => ({ ...p, value: 0, previous: 0 })), []]) {
      const { container, unmount } = renderWithProviders(<TrendChart points={rows} format={money} summary="Orders" {...lines} />);
      fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowRight" });
      expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
      unmount();
    }
  });
});

describe("PeakCard", () => {
  const metrics: PeakMetric[] = [
    { key: "sales", label: "Total sales", value: 50, change: 10, format: money, points },
    { key: "orders", label: "Orders", value: 7, change: -5, format: String, points },
  ];

  it("puts the picked metric on the chart", () => {
    renderWithProviders(<PeakCard metrics={metrics} {...lines} />);
    expect(screen.getByRole("heading")).toHaveTextContent("Total sales");
    fireEvent.change(screen.getByRole("combobox", { name: "What the chart shows" }), { target: { value: "orders" } });
    expect(screen.getByRole("heading")).toHaveTextContent("Orders");
    expect(screen.getByRole("img", { name: "Orders" })).toBeInTheDocument();
  });

  it("shows every metric as a tab, and draws the one pressed", () => {
    renderWithProviders(<PeakCard tabs metrics={metrics} {...lines} />);
    const orders = screen.getByRole("button", { name: /^Orders/ });
    expect(orders).toHaveTextContent("7");
    expect(orders).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(orders);
    expect(orders).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: "Orders" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("lands on the exact number of the next period even if no frame is ever drawn", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("requestAnimationFrame", () => 0);
    try {
      const Periods = () => {
        const [value, setValue] = useState(50);
        return (
          <>
            <button onClick={() => setValue(91)}>next</button>
            <PeakCard metrics={[{ ...metrics[0], value }]} {...lines} />
          </>
        );
      };
      renderWithProviders(<Periods />);
      fireEvent.click(screen.getByRole("button", { name: "next" }));
      expect(screen.getAllByText("EGP 91")).toHaveLength(1); // the one read out
      act(() => vi.advanceTimersByTime(2000));
      expect(screen.getAllByText("EGP 91")).toHaveLength(2);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("has no menu for one metric, and draws nothing for none", () => {
    const { unmount } = renderWithProviders(<PeakCard metrics={metrics.slice(0, 1)} {...lines} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    unmount();
    const { container } = renderWithProviders(<PeakCard metrics={[]} {...lines} />);
    expect(container.querySelector('[data-slot="peak-card"]')).toBeNull();
  });
});

describe("the other cards", () => {
  it("scales the bars to the largest of both periods, and says so when there is nothing", () => {
    const rows = [
      { key: "a", label: "Store", value: 50, previous: 100, display: "50", displayPrevious: "100", change: -50 },
      { key: "b", label: "Manual", value: 0, previous: 0, display: "0", displayPrevious: "0", change: null },
    ];
    const { container, rerender } = renderWithProviders(<RankBars rows={rows} empty="No sales" {...lines} />);
    const widths = [...container.querySelectorAll<HTMLElement>('[data-slot="rank-bar"]')].map((el) => el.style.width);
    expect(widths).toEqual(["50%", "100%", "0%", "0%"]);
    rerender(<RankBars rows={[]} empty="No sales" {...lines} />);
    expect(screen.getByText("No sales")).toBeInTheDocument();
  });

  it("opens the report from the title and from a number", () => {
    renderWithProviders(
      <>
        <BoardCard title="Sales by product" to="/analytics?tab=products" value="EGP 5" change={3} />
        <StatCard label="Orders" value="12" change={-4} spark={[1, 2, 3]} to="/orders" />
      </>
    );
    expect(screen.getByRole("link", { name: "Sales by product" })).toHaveAttribute("href", "/analytics?tab=products");
    expect(screen.getByRole("link", { name: /Orders/ })).toHaveAttribute("href", "/orders");
  });

  it("keeps a long figure whole beside its shape: the shape gives way to it", () => {
    const { container } = renderWithProviders(<StatCard label="Gross sales" value="EGP 108,360" spark={[1, 2, 3]} />);
    const figure = screen.getByText("EGP 108,360").closest("div");
    expect(figure).toHaveClass("max-w-full");
    expect(figure).not.toHaveClass("min-w-0");
    expect(figure?.parentElement).toHaveClass("flex-wrap");
    expect(figure?.parentElement).toContainElement(container.querySelector<HTMLElement>("[data-slot=spark]"));
  });

  it("draws the steps of a store nobody visited, and leaves blank only the cohort months still ahead", () => {
    const { container } = renderWithProviders(
      <>
        <StepsChart
          steps={[
            { key: "s", label: "Sessions", sessions: 0, rate: null },
            { key: "o", label: "Ordered", sessions: 0, rate: null },
          ]}
          formatCount={String}
          formatRate={(v) => (v === null ? "—" : `${v}%`)}
        />
        <CohortTable
          rows={[
            { cohort: "2026-10", label: "Oct", size: 10, retention: [20, 0] },
            { cohort: "2026-11", label: "Nov", size: 5, retention: [40] },
          ]}
          labels={{ caption: "Cohorts", cohort: "First order", customers: "Customers", month: "Month", all: "All", empty: "None" }}
          describe={(row, month, rate) => `${row} ${month} ${rate}`}
          formatCount={String}
          formatRate={(v) => `${v}%`}
        />
      </>
    );
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(screen.getByTitle("Oct 2 0%")).toBeInTheDocument();
    expect(screen.queryByTitle(/^Nov 2/)).toBeNull();
  });
});
