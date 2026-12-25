import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { daysOfPeriod, isPicked, pickedPeriod, rangeWindows, type AnalyticsPeriod } from "@/lib/analytics";
import { dayString } from "@/lib/reportRange";
import { unitOfWindow, webDaysWindow } from "@/lib/webAnalytics";
import { renderWithProviders } from "@/test/renderWithProviders";
import { DateFilterField } from "./DateFilterField";
import { ListPeriodPicker, PeriodPicker, type ListPeriod } from "./PeriodPicker";

const NOW = new Date(2026, 11, 25, 12);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const changed = vi.fn();
function Report({ start = "30d" }: { start?: AnalyticsPeriod }) {
  const [period, setPeriod] = useState(start);
  return (
    <PeriodPicker
      value={period}
      onChange={(next) => {
        changed(next);
        setPeriod(next);
      }}
    />
  );
}

const trigger = () => screen.getByRole("button", { name: /^Date range: / });
const open = () => {
  fireEvent.click(trigger());
  return within(screen.getByRole("dialog", { name: "Date range" }));
};
const day = (value: string) => document.querySelector<HTMLElement>(`[data-day="${value}"]`)!;

beforeEach(() => changed.mockReset());

describe("DateRangePicker", () => {
  it("names the period in effect, and takes a ready one at once", () => {
    renderWithProviders(<Report />);
    expect(trigger()).toHaveAccessibleName("Date range: Last 30 days");
    const panel = open();
    expect(panel.getByRole("button", { name: "Last 30 days" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(panel.getByRole("button", { name: "Last 7 days" }));
    expect(changed).toHaveBeenCalledExactlyOnceWith("7d");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger()).toHaveAccessibleName("Date range: Last 7 days");
    expect(trigger()).toHaveFocus();
  });

  it("changes nothing for picked days before Apply, whichever is pressed first", () => {
    renderWithProviders(<Report />);
    const panel = open();
    fireEvent.click(day("2026-12-14"));
    fireEvent.click(day("2026-12-05"));
    expect(changed).not.toHaveBeenCalled();
    expect(panel.getByLabelText("From")).toHaveValue("2026-12-05");
    fireEvent.click(panel.getByRole("button", { name: "Apply" }));
    expect(changed).toHaveBeenCalledExactlyOnceWith("2026-12-05..2026-12-14");
    expect(trigger()).toHaveAccessibleName(/Dec 5\D+14, 2026/);
  });

  it("leaves the page as it was on Cancel", () => {
    renderWithProviders(<Report />);
    const panel = open();
    fireEvent.click(day("2026-12-14"));
    fireEvent.click(panel.getByRole("button", { name: "Cancel" }));
    expect(changed).not.toHaveBeenCalled();
    expect(trigger()).toHaveAccessibleName("Date range: Last 30 days");
  });

  it("does not apply more days than the report answers for, nor a start after its end", () => {
    renderWithProviders(<Report />);
    const panel = open();
    fireEvent.change(panel.getByLabelText("From"), { target: { value: "2024-01-01" } });
    expect(panel.getByRole("button", { name: "Apply" })).toBeDisabled();
    expect(panel.getByText("Up to 366 days at a time.")).toBeInTheDocument();
    fireEvent.change(panel.getByLabelText("From"), { target: { value: "2026-12-24" } });
    fireEvent.change(panel.getByLabelText("To"), { target: { value: "2026-12-01" } });
    expect(panel.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("offers no day that has not come yet", () => {
    renderWithProviders(<Report />);
    open();
    expect(day("2026-12-25")).toBeEnabled();
    expect(day("2026-12-26")).toBeDisabled();
  });

  it("walks the days with the arrows, over the edge of the month", () => {
    renderWithProviders(<Report start={pickedPeriod({ fromDay: "2026-11-02", toDay: "2026-11-02" })} />);
    open();
    day("2026-11-02").focus();
    fireEvent.keyDown(day("2026-11-02"), { key: "ArrowUp" });
    expect(day("2026-10-26")).toHaveFocus();
  });

  it("reads in Arabic", () => {
    renderWithProviders(<Report />, { locale: "ar" });
    fireEvent.click(screen.getByRole("button", { name: "الفترة: آخر 30 يومًا" }));
    expect(screen.getByRole("button", { name: "الشهر الماضي" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تطبيق" })).toBeInTheDocument();
  });

  it("lets a list be read with no period", () => {
    function List() {
      const [period, setPeriod] = useState<ListPeriod>("7d");
      return <ListPeriodPicker value={period} onChange={setPeriod} />;
    }
    renderWithProviders(<List />);
    fireEvent.click(open().getByRole("button", { name: "Any time" }));
    expect(trigger()).toHaveAccessibleName("Date range: Any time");
  });
});

describe("DateFilterField", () => {
  it("keeps the two dates of a filter, names a ready period from them, and clears both", () => {
    const seen = vi.fn();
    function Sheet() {
      const [value, setValue] = useState({ from: "2026-12-19", to: "2026-12-25" });
      return (
        <DateFilterField
          clearable
          value={value}
          onChange={(next) => {
            seen(next);
            setValue(next);
          }}
        />
      );
    }
    renderWithProviders(<Sheet />);
    expect(trigger()).toHaveAccessibleName("Date range: Last 7 days");
    fireEvent.click(open().getByRole("button", { name: "Yesterday" }));
    expect(seen).toHaveBeenLastCalledWith({ from: "2026-12-24", to: "2026-12-24" });
    fireEvent.click(open().getByRole("button", { name: "Any time" }));
    expect(seen).toHaveBeenLastCalledWith({ from: "", to: "" });
  });
});

describe("the windows behind a period", () => {
  const span = ({ from, to }: { from: string; to: string }) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

  it("reads picked days whole, against as many days before them", () => {
    const period = pickedPeriod({ fromDay: "2026-12-05", toDay: "2026-12-14" });
    expect(isPicked(period)).toBe(true);
    expect(daysOfPeriod(period)).toEqual({ fromDay: "2026-12-05", toDay: "2026-12-14" });
    const { current, previous } = rangeWindows(period);
    expect(current.from).toBe(new Date(2026, 11, 5).toISOString());
    expect(span(current)).toBeCloseTo(10, 1);
    expect(previous.to).toBe(current.from);
    expect(span(previous)).toBeCloseTo(span(current), 1);
  });

  it("starts this month on its first day, and ends last month on its last", () => {
    expect(daysOfPeriod("month")).toEqual({ fromDay: "2026-12-01", toDay: "2026-12-25" });
    expect(daysOfPeriod("lastMonth")).toEqual({ fromDay: "2026-11-01", toDay: "2026-11-30" });
    expect(daysOfPeriod("year").fromDay).toBe("2026-01-01");
  });

  it("reads the visits of picked days up to now, by the hour, the day or the month", () => {
    const today = dayString(NOW);
    const window = webDaysWindow(today, today, NOW.getTime())!;
    expect(window.from).toBe(new Date(2026, 11, 25).toISOString());
    expect(span(window)).toBeLessThan(1);
    expect(unitOfWindow(window)).toBe("hour");
    expect(unitOfWindow(webDaysWindow("2026-12-01", "2026-12-20", NOW.getTime())!)).toBe("day");
    expect(unitOfWindow(webDaysWindow("2026-02-01", "2026-12-20", NOW.getTime())!)).toBe("month");
    expect(webDaysWindow("2026-12-20", "2026-12-01")).toBeNull();
    expect(webDaysWindow("", "")).toBeNull();
  });
});
