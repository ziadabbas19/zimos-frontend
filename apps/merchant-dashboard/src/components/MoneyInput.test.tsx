import { useState } from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { majorToMinor } from "@/lib/format";
import { MoneyInput } from "./MoneyInput";

function Price() {
  const [value, setValue] = useState("");
  return (
    <>
      <MoneyInput label="Price" value={value} onChange={setValue} />
      <output>{majorToMinor(value)}</output>
    </>
  );
}

describe("a box for money", () => {
  it.each([
    ["١٩٩٫٥", "199.5", 19950],
    ["١٬٢٠٠", "1200", 120000],
    ["۱۵", "15", 1500],
    ["12.5", "12.5", 1250],
  ])("reads %s, typed on an Arabic keyboard or a Latin one", async (typed, shown, minor) => {
    const { user } = renderWithProviders(<Price />);
    await user.type(screen.getByLabelText("Price"), typed);
    expect(screen.getByLabelText("Price")).toHaveValue(shown);
    expect(screen.getByRole("status")).toHaveTextContent(String(minor));
  });
});
