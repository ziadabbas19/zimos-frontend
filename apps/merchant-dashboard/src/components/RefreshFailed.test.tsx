import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { RefreshFailed } from "./RefreshFailed";

describe("a list that could not be read again", () => {
  it("says its rows are the old ones, and offers to read them again", async () => {
    const refresh = vi.fn(async () => undefined);
    const { user } = renderWithProviders(<RefreshFailed list={{ data: ["row"], error: new Error("offline"), refresh }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("this is what was loaded last");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("is not there for a list that read well, nor over the page's own error of a first read", () => {
    const refresh = async () => undefined;
    renderWithProviders(
      <>
        <RefreshFailed list={{ data: [], error: null, refresh }} />
        <RefreshFailed list={{ data: null, error: new Error("offline"), refresh }} />
      </>
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
