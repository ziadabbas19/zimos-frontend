import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { usePageRestored } from "./usePageRestored";

afterEach(cleanup);

/** The browser showing a page again: `persisted` when it kept it as it was left. */
const pageshow = (persisted: boolean) => fireEvent(window, Object.assign(new Event("pageshow"), { persisted }));

function Form() {
  const [sending, setSending] = useState(false);
  usePageRestored(() => setSending(false));
  return (
    <button type="button" disabled={sending} onClick={() => setSending(true)}>
      Pay
    </button>
  );
}

it("a page the browser kept as it was left answers again when the shopper comes back to it", () => {
  render(<Form />);
  const button = screen.getByRole("button") as HTMLButtonElement;
  fireEvent.click(button);
  // Every first load says pageshow too.
  pageshow(false);
  expect(button.disabled).toBe(true);
  pageshow(true);
  expect(button.disabled).toBe(false);
});
