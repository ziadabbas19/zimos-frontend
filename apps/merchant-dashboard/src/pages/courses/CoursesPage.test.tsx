import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Course } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { UnsavedGuardProvider } from "@/lib/useUnsavedGuard";
import { CoursesPage } from "./CoursesPage";

// A course's lessons and settings are typed on two tabs of one page, each with its own Save.

const course = fake<Course>({ id: "c1", title: "Baking", slug: "baking", description: "", coverUrl: null, productId: null, status: "draft", version: "d1", outlineVersion: "o1", modules: [{ id: "m1", title: "Start", lessons: [] }] });

async function openCourse() {
  const calls = fakeBackend({
    "GET /courses": { courses: [course] },
    "GET /courses/c1": { course },
    "PUT /courses/c1/outline": { course: { ...course, version: "d2", outlineVersion: "o2" } },
    "PATCH /courses/c1": { course: { ...course, version: "d3" } },
    "GET /digital/files": { files: [] },
  });
  const view = renderWithProviders(
    <UnsavedGuardProvider>
      <CoursesPage />
    </UnsavedGuardProvider>
  );
  await view.user.click(await screen.findByRole("button", { name: "Open" }));
  await screen.findByLabelText(/^Chapter title/);
  return { ...view, calls };
}

describe("a course being edited", () => {
  it("asks before Back drops the lessons, and goes at once with nothing typed", async () => {
    const { user } = await openCourse();
    await user.type(screen.getByLabelText(/^Chapter title/), " here");
    await user.click(screen.getByRole("button", { name: "Courses" }));
    await user.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(screen.getByLabelText(/^Chapter title/)).toHaveValue("Start here");
    await user.click(screen.getByRole("button", { name: "Courses" }));
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    await user.click(await screen.findByRole("button", { name: "Open" }));
    await screen.findByLabelText(/^Chapter title/);
    await user.click(screen.getByRole("button", { name: "Courses" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument());
  });

  it("keeps the settings being typed while another tab is looked at", async () => {
    const { user } = await openCourse();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.type(screen.getByLabelText(/^Course title/), " bread");
    await user.click(screen.getByRole("button", { name: "Lessons" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByLabelText(/^Course title/)).toHaveValue("Baking bread");
  });

  it("saves each over the copy it was typed on, whatever the other's save read meanwhile", async () => {
    const { user, calls } = await openCourse();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.type(screen.getByLabelText(/^Course title/), " bread");
    await user.click(screen.getByRole("button", { name: "Lessons" }));
    await user.type(screen.getByLabelText(/^Chapter title/), " here");
    await user.click(screen.getByRole("button", { name: "Save lessons" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/outline")[0].body).toMatchObject({ version: "o1" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: /^Save/ }));
    await waitFor(() => expect(callsTo(calls, "PATCH", "/courses/c1")[0].body).toMatchObject({ title: "Baking bread", version: "d1" }));
  });
});
