import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ApiError, type BlogCategory, type BlogPost, type BlogPostListItem, type Workspace } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BlogPostEditorPage } from "./BlogPostEditorPage";
import { BlogPostsPage } from "./BlogPostsPage";
import { BlogCategoriesPage } from "./BlogCategoriesPage";

const store = { currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner" }) };

const post = fake<BlogPostListItem>({
  id: "post_1",
  title: "Five tips for winter skin",
  slug: "winter-skin",
  excerpt: "What to change when it gets cold.",
  coverImageUrl: null,
  category: null,
  tags: [],
  authorName: null,
  publishedAt: "2026-10-01T10:00:00.000Z",
  readingMinutes: 3,
  state: "published",
  updatedAt: "2026-10-02T10:00:00.000Z",
});

const tips = fake<BlogCategory>({ id: "cat_1", name: "Tips", slug: "tips", description: null, position: 0, postsCount: 4 });

describe("BlogPostsPage", () => {
  it("lists the store's posts", async () => {
    const calls = fakeBackend({
      "GET /blog/posts": { posts: [post], total: 1, page: 1, limit: 20 },
      "GET /blog/categories": { categories: [tips] },
    });
    renderWithProviders(<BlogPostsPage />, { workspace: store });
    expect((await screen.findAllByText("Five tips for winter skin")).length).toBeGreaterThan(0);
    expect(callsTo(calls, "GET", "/workspaces/ws_1/blog/posts").length).toBeGreaterThan(0);
  });

  it("invites a first post when the blog is empty", async () => {
    fakeBackend({ "GET /blog/posts": { posts: [], total: 0, page: 1, limit: 20 }, "GET /blog/categories": { categories: [] } });
    renderWithProviders(<BlogPostsPage />, { workspace: store });
    expect(await screen.findByText("Write your first post")).toBeInTheDocument();
  });

  it("reads in formal Arabic", async () => {
    fakeBackend({ "GET /blog/posts": { posts: [], total: 0, page: 1, limit: 20 }, "GET /blog/categories": { categories: [] } });
    renderWithProviders(<BlogPostsPage />, { workspace: store, locale: "ar" });
    expect(await screen.findByText("تظهر المقالات في صفحة المدونة في متجرك، حيث يجدها جوجل.")).toBeInTheDocument();
  });
});

describe("BlogCategoriesPage", () => {
  it("lists the categories with how many posts each has", async () => {
    fakeBackend({ "GET /blog/categories": { categories: [tips] } });
    renderWithProviders(<BlogCategoriesPage />, { workspace: store });
    expect((await screen.findAllByText("Tips")).length).toBeGreaterThan(0);
  });

  it("adds a category by its name", async () => {
    const calls = fakeBackend({
      "GET /blog/categories": { categories: [] },
      "POST /blog/categories": { category: { id: "cat_2", name: "News", slug: "news", description: null, position: 0 } },
    });
    const { user } = renderWithProviders(<BlogCategoriesPage />, { workspace: store });
    expect(await screen.findByText("No categories yet")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "New category" })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Name/), "News");
    await user.click(within(dialog).getByRole("button", { name: /Add category/ }));

    await waitFor(() => expect(callsTo(calls, "POST", "/workspaces/ws_1/blog/categories")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/blog/categories")[0].body).toMatchObject({ name: "News" });
    expect(await screen.findByText("Category added")).toBeInTheDocument();
  });
});

describe("BlogPostEditorPage", () => {
  it("counts another time for a scheduled post as a change to save", async () => {
    const waiting = fake<BlogPost>({ ...post, state: "scheduled", publishedAt: "2027-03-01T10:00:00.000Z", blocks: [], seo: {} });
    fakeBackend({ "GET /blog/posts/post_1": { post: waiting }, "GET /blog/categories": { categories: [tips] } });
    const { container } = renderWithProviders(<BlogPostEditorPage />, { workspace: store, route: "/blog/post_1", path: "/blog/:postId" });
    const bar = () => screen.queryByRole("region", { name: /unsaved changes/i });
    await screen.findByDisplayValue("Five tips for winter skin");
    expect(bar()).toBeNull();
    fireEvent.change(container.querySelector("input[type='datetime-local']")!, { target: { value: "2027-04-02T09:00" } });
    expect(bar()).toBeInTheDocument();
  });

  it("says a newer post is stored, and keeps what was typed", async () => {
    const live = fake<BlogPost>({ ...post, status: "published", blocks: [], seo: {}, version: "aaaaaaaaaaaaaaaa" });
    const calls = fakeBackend({
      "GET /blog/posts/post_1": { post: live },
      "GET /blog/categories": { categories: [tips] },
      "PATCH /blog/posts/post_1": new ApiError("changed", 409, "CHANGED_ELSEWHERE"),
    });
    const { user } = renderWithProviders(<BlogPostEditorPage />, { workspace: store, route: "/blog/post_1", path: "/blog/:postId" });
    await user.type(await screen.findByDisplayValue("Five tips for winter skin"), " and hair");
    await user.click(screen.getAllByRole("button", { name: "Save changes" })[0]);
    expect((await screen.findAllByText(/changed somewhere else after you opened it/)).length).toBeGreaterThan(0);
    expect(callsTo(calls, "PATCH", "/posts/post_1")[0].body).toMatchObject({ version: "aaaaaaaaaaaaaaaa" });
    expect(screen.getByDisplayValue("Five tips for winter skin and hair")).toBeInTheDocument();
  });
});
