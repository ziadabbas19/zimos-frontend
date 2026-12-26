import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closeGoLive, openGoLive } from "@/lib/goLive";
import { closeEmailConfirm, openEmailConfirm } from "@/lib/emailConfirm";
import { ConfirmEmailDialogHost, GoLiveDialogHost } from "./HeldDialogs";

const loaded = vi.hoisted(() => ({ goLive: 0, confirm: 0 }));

vi.mock("@/components/GoLiveDialog", () => {
  loaded.goLive += 1;
  return { GoLiveDialog: () => <div role="dialog">subscribe</div> };
});
vi.mock("@/components/ConfirmEmailDialog", () => {
  loaded.confirm += 1;
  return { ConfirmEmailDialog: () => <div role="dialog">confirm email</div> };
});

afterEach(() => {
  act(() => {
    closeGoLive(false);
    closeEmailConfirm(false);
  });
});

describe("the dialogs fetched when they open", () => {
  it("fetches neither dialog while both are closed", () => {
    const { container } = render(
      <>
        <GoLiveDialogHost />
        <ConfirmEmailDialogHost />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(loaded).toEqual({ goLive: 0, confirm: 0 });
  });

  it("shows the subscribe dialog once something opens it", async () => {
    render(<GoLiveDialogHost />);
    act(() => openGoLive());
    expect(await screen.findByRole("dialog")).toHaveTextContent("subscribe");
    expect(loaded.goLive).toBe(1);
  });

  it("shows the email code dialog once something opens it", async () => {
    render(<ConfirmEmailDialogHost />);
    act(() => openEmailConfirm());
    expect(await screen.findByRole("dialog")).toHaveTextContent("confirm email");
    expect(loaded.confirm).toBe(1);
  });
});
