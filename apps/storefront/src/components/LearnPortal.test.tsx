import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { ApiError } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { LearnCourse, LearnHome } from "./LearnPortal";

const api = vi.hoisted(() => ({ answer: (() => ({})) as (path: string, method: string) => unknown }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/learn",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  useSelectedLayoutSegment: () => null,
}));
vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () => ({ request: async (path: string, opts: { method?: string } = {}) => api.answer(path, opts.method ?? "GET") }),
}));

const TOKEN = "zimos.student.ws1";
const down = () => {
  throw new ApiError("Internal error", 500);
};
const COURSE = { slug: "sewing", title: "Sewing", coverUrl: null, lessonsCount: 1, completedLessons: 0, enrolledAt: "2026-10-01T10:00:00Z" };
const row = (completed: boolean) => ({ id: "l1", moduleId: "m1", title: "Threads", kind: "text", durationSeconds: null, isFreePreview: false, dripDays: 0, position: 0, open: true, lockedReason: null, availableAt: null, completed });
const outline = (enrolled = true, completed = false) => ({
  course: { title: "Sewing", slug: "sewing", description: null, coverUrl: null },
  enrolled,
  product: null,
  modules: [{ id: "m1", title: "Start", position: 0, lessons: [row(completed)] }],
});
const LESSON = { lesson: { id: "l1", title: "Threads", kind: "text", durationSeconds: null, videoUrl: null, body: "Pick a thread.", fileName: null } };

const show = (page: ReactNode) =>
  render(
    <StoreRouteProvider basePath="/store/ws1">
      <StoreContextProvider locale="en" store={{ workspaceId: "ws1", id: "ws1", name: "Shop", currency: "EGP" } as unknown as StoreInfo}>
        {page}
      </StoreContextProvider>
    </StoreRouteProvider>
  );

beforeEach(() => localStorage.setItem(TOKEN, "student-token"));
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("my courses", () => {
  it("keeps the student signed in when they did not load, and asks again", async () => {
    api.answer = down;
    show(<LearnHome workspaceId="ws1" />);
    const again = await screen.findByRole("button", { name: "Try again" });
    expect(localStorage.getItem(TOKEN)).toBe("student-token");
    api.answer = () => ({ courses: [COURSE] });
    fireEvent.click(again);
    expect(await screen.findByRole("heading", { name: "Sewing" })).toBeTruthy();
  });

  it("asks to sign in again when the sign-in is over", async () => {
    api.answer = () => {
      throw new ApiError("Sign in", 401);
    };
    show(<LearnHome workspaceId="ws1" />);
    expect(await screen.findByLabelText("Phone number")).toBeTruthy();
    expect(localStorage.getItem(TOKEN)).toBeNull();
  });
});

describe("a course", () => {
  it("that did not load says so, and asks again", async () => {
    api.answer = down;
    show(<LearnCourse workspaceId="ws1" slug="sewing" />);
    const again = await screen.findByRole("button", { name: "Try again" });
    api.answer = () => outline();
    fireEvent.click(again);
    expect(await screen.findByRole("heading", { name: "Sewing" })).toBeTruthy();
  });

  it("says so when a lesson did not load, and asks again", async () => {
    api.answer = (path) => (path.includes("/lessons/") ? down() : outline());
    show(<LearnCourse workspaceId="ws1" slug="sewing" />);
    fireEvent.click(await screen.findByRole("button", { name: /Threads/ }));
    const again = await screen.findByRole("button", { name: "Try again" });
    api.answer = (path) => (path.includes("/lessons/") ? LESSON : outline());
    fireEvent.click(again);
    expect(await screen.findByText("Pick a thread.")).toBeTruthy();
  });

  it("marks a lesson done only once it is saved", async () => {
    let saved = false;
    let works = false;
    api.answer = (path, method) => {
      if (method === "POST") {
        if (!works) down();
        saved = true;
        return {};
      }
      return path.includes("/lessons/") ? LESSON : outline(true, saved);
    };
    show(<LearnCourse workspaceId="ws1" slug="sewing" />);
    fireEvent.click(await screen.findByRole("button", { name: /Threads/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Mark as done" }));
    expect((await screen.findByText(/wasn't saved/)).getAttribute("role")).toBe("alert");
    expect(screen.queryByRole("button", { name: "Done. Undo" })).toBeNull();
    works = true;
    fireEvent.click(await screen.findByRole("button", { name: "Mark as done" }));
    expect(await screen.findByRole("button", { name: "Done. Undo" })).toBeTruthy();
    expect(screen.queryByText(/wasn't saved/)).toBeNull();
  });

  it("opens the sign-in for a student whose old one is over", async () => {
    api.answer = () => outline(false);
    show(<LearnCourse workspaceId="ws1" slug="sewing" />);
    fireEvent.click(await screen.findByRole("button", { name: "Already bought it? Sign in" }));
    await waitFor(() => expect(screen.getByLabelText("Phone number")).toBeTruthy());
  });
});
