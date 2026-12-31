import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { Pager } from "./BlocklistPage";

/** The pages of a list, when its last page empties. */
function show(total: number, offset: number) {
  const onOffset = vi.fn();
  render(
    <LocaleProvider>
      <Pager total={total} limit={20} offset={offset} onOffset={onOffset} />
    </LocaleProvider>
  );
  return onOffset;
}

describe("Pager", () => {
  it("goes to the page that is now last when the one on screen has no rows left", () => {
    expect(show(40, 40)).toHaveBeenCalledWith(20);
    expect(show(0, 20)).toHaveBeenCalledWith(0);
  });

  it("stays on a page that has rows", () => {
    expect(show(41, 40)).not.toHaveBeenCalled();
    expect(show(0, 0)).not.toHaveBeenCalled();
  });
});
