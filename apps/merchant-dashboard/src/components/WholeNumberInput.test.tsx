import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WholeNumberInput } from "./WholeNumberInput";

function Row() {
  const [value, setValue] = useState(2000);
  return (
    <>
      <WholeNumberInput aria-label="Visits" value={value} min={50} max={5000} onChange={setValue} />
      <output>{value}</output>
    </>
  );
}

describe("a whole number between two limits", () => {
  it("can be cleared and typed over, digit by digit", async () => {
    render(<Row />);
    const field = screen.getByRole("spinbutton", { name: "Visits" });
    await userEvent.clear(field);
    expect(field).toHaveValue(null);
    await userEvent.type(field, "3");
    expect(field).toHaveValue(3);
    await userEvent.type(field, "00");
    expect(field).toHaveValue(300);
    expect(screen.getByRole("status")).toHaveTextContent("300");
  });

  it("hands over nothing outside them, and shows what it settled on once left", async () => {
    render(<Row />);
    const field = screen.getByRole("spinbutton", { name: "Visits" });
    await userEvent.clear(field);
    await userEvent.type(field, "7");
    expect(screen.getByRole("status")).toHaveTextContent("50");
    await userEvent.tab();
    expect(field).toHaveValue(50);
    await userEvent.clear(field);
    await userEvent.tab();
    expect(field).toHaveValue(50);
  });
});
