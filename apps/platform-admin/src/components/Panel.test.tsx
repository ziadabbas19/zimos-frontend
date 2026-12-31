import { TableBody, TableHeader, TableRow } from "@store-builder/ui";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SortHead, Table, Td, Th } from "./Panel";

/** On a phone a row is a card, each value beside its column's name (app.css, table[data-phone="cards"]). */
function Rows({ head, rows }: { head: string; rows: string[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <Th>Store</Th>
          <SortHead label={head} sortKey="a" sort={{ key: "a", dir: "asc" }} onSort={() => {}} />
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r}>
            <Td>{r}</Td>
            <Td>{r} amount</Td>
            <Td>{r} button</Td>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
const labelOf = (text: string) => screen.getByText(text).closest("td")!.dataset.label;

describe("Table", () => {
  it("names each value by its column, except the first one and the buttons", () => {
    const { rerender } = render(<Rows head="Amount" rows={["one"]} />);
    expect(screen.getByRole("table").dataset.phone).toBe("cards");
    expect([labelOf("one"), labelOf("one amount"), labelOf("one button")]).toEqual([undefined, "Amount", undefined]);
    // Rows that arrive later, and a head in another language.
    rerender(<Rows head="المبلغ" rows={["one", "two"]} />);
    expect([labelOf("one amount"), labelOf("two amount")]).toEqual(["المبلغ", "المبلغ"]);
  });
});
