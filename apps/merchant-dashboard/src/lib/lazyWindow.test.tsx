import { Suspense, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { lazyWindow } from "./lazyWindow";

// A window whose file does not come costs that window alone, not the page behind it.

const Hello = ({ open }: { open: boolean; onClose: () => void }) => (open ? <p>hello</p> : null);

function page(Window: ReturnType<typeof lazyWindow<{ open: boolean; onClose: () => void }>>) {
  return function Page() {
    const [open, setOpen] = useState(false);
    const [asked, setAsked] = useState(false);
    return (
      <>
        <input aria-label="Note" />
        <button
          onClick={() => {
            setAsked(true);
            setOpen(true);
          }}
        >
          Open
        </button>
        <Suspense fallback={null}>{asked && <Window open={open} onClose={() => setOpen(false)} />}</Suspense>
      </>
    );
  };
}

afterEach(() => vi.restoreAllMocks());

describe("a window fetched when it is asked for", () => {
  it("says it could not be opened, keeps the page as it was, and tries again the next time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined); // React reports what the boundary caught
    const load = vi.fn<() => Promise<typeof Hello>>().mockRejectedValueOnce(new Error("gone")).mockResolvedValue(Hello);
    const Page = page(lazyWindow(load));
    const { user } = renderWithProviders(<Page />);
    await user.type(screen.getByLabelText("Note"), "half written");
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText(/This couldn't be opened/)).toBeInTheDocument();
    expect(screen.getByLabelText("Note")).toHaveValue("half written");

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText(/This couldn't be opened/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText("hello")).toBeInTheDocument();
  });
});
