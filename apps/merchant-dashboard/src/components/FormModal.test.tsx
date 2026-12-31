import { useState } from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { FormModal } from "./FormModal";

function Page() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Edit
      </button>
      <FormModal open={open} onClose={() => setOpen(false)} title="Edit rate">
        <input aria-label="Name" />
      </FormModal>
    </>
  );
}

describe("FormModal", () => {
  it("closes at once while nothing was typed", async () => {
    const { user } = renderWithProviders(<Page />);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Edit rate" })).not.toBeInTheDocument();
  });

  it("asks before what was typed goes, and starts clean the next time", async () => {
    const { user } = renderWithProviders(<Page />);
    await user.type(screen.getByLabelText("Name"), "Cairo");
    await user.keyboard("{Escape}");
    expect(screen.getByLabelText("Name")).toHaveValue("Cairo");
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });
});
