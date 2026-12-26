import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HelpHome } from "../HelpHome";
import "../HelpPanel"; // Loaded ahead, so a test does not wait for the file.
import { ZimoGame } from "./ZimoGame";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), HELP_GAME_ENABLED: true }));
// The drawing has no canvas here: the rules, the keys and the screens around it are what is tested.
vi.mock("./scene", async (original) => ({ ...(await original<typeof import("./scene")>()), draw: vi.fn() }));

let paint: FrameRequestCallback = () => {};
let now = 0;

/** Lets the game run, a frame at a time. */
const run = (seconds: number) =>
  act(() => {
    for (let left = seconds; left > 0; left -= 0.05) paint((now += 50));
  });
const space = (target: Element | Window = window) => fireEvent.keyDown(target, { code: "Space", key: " " });

beforeEach(() => {
  localStorage.clear();
  now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => ((paint = next), 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ setTransform: vi.fn() } as unknown as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ZimoGame", () => {
  it("starts, ends and starts again with the space bar, and keeps the best score", () => {
    renderWithProviders(<ZimoGame onClose={() => {}} />, { locale: "en" });
    expect(screen.getByText("Press Space to start")).toBeInTheDocument();
    space();
    expect(screen.queryByText("Press Space to start")).toBeNull();
    run(8);
    expect(screen.getByText("A new best! 🎉")).toBeInTheDocument();
    const best = Number(localStorage.getItem("zimos.game.best"));
    expect(best).toBeGreaterThan(5);

    // The press that came too late for the jump is not the one that starts again.
    act(() => paint((now += 50)));
    now -= 50;
    run(0.6);
    space();
    expect(screen.queryByText("Press Space to play again")).toBeNull();
    localStorage.setItem("zimos.game.best", "9000");
    run(8);
    expect(screen.getByText("Game over")).toBeInTheDocument();
    expect(localStorage.getItem("zimos.game.best")).toBe("9000");
  });

  it("does not start again on a press right after the crash", () => {
    renderWithProviders(<ZimoGame onClose={() => {}} />, { locale: "en" });
    space();
    for (let i = 0; i < 200 && !screen.queryByText("Press Space to play again"); i++) run(0.05);
    space();
    expect(screen.getByText("Press Space to play again")).toBeInTheDocument();
  });

  it("stops while the page is left, and goes on from there", () => {
    renderWithProviders(<ZimoGame onClose={() => {}} />, { locale: "ar" });
    space();
    run(0.5);
    fireEvent.blur(window);
    expect(screen.getByText("توقّف مؤقت")).toBeInTheDocument();
    run(20);
    expect(screen.getByText("توقّف مؤقت")).toBeInTheDocument();
    space();
    expect(screen.queryByText("توقّف مؤقت")).toBeNull();
  });

  it("starts with a touch, and keeps the sound as it was left", async () => {
    const { user } = renderWithProviders(<ZimoGame onClose={() => {}} />, { locale: "en" });
    await user.click(screen.getByRole("button", { name: "Sound off" }));
    expect(screen.getByRole("button", { name: "Sound on" })).toBeInTheDocument();
    expect(localStorage.getItem("zimos.game.muted")).toBe("1");
    expect(screen.getByText("Press Space to start")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole("application"), { button: 0 });
    expect(screen.queryByText("Press Space to start")).toBeNull();
  });

  it("closes with a press beside its window, but never in the middle of a run", () => {
    const onClose = vi.fn();
    renderWithProviders(<ZimoGame onClose={onClose} />, { locale: "en" });
    const beside = document.querySelector("[data-slot=zimo-game-backdrop]")!;
    space();
    fireEvent.pointerDown(beside);
    expect(onClose).not.toHaveBeenCalled();
    run(8);
    fireEvent.pointerDown(beside);
    expect(onClose).toHaveBeenCalledWith(expect.any(Number));
  });
});

describe("the assistant and his game", () => {
  it("offers it to who is bored, and has a word about the score after", async () => {
    const { user } = renderWithProviders(<HelpHome />, { locale: "ar" });
    await user.type(await screen.findByRole("textbox"), "زهقان{Enter}");
    await user.click(screen.getByRole("button", { name: /اجري يا زيمو/ }));
    await screen.findByText("اضغط المسطرة للبدء");
    space();
    run(8);
    const best = localStorage.getItem("zimos.game.best");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("application")).toBeNull();
    expect(screen.getByText(new RegExp(`${best} نقطة، أعلى رقم ليك`))).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /اجري يا زيمو/ }).at(-1)).toHaveFocus();
  });
});
