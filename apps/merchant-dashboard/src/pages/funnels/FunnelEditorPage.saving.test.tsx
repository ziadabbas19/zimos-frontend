import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { ApiError, type FunnelDetailDto, type FunnelEdgeDto, type FunnelStepDto } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { FunnelEditorPage } from "./FunnelEditorPage";
import { toUiFunnel } from "./funnelAdapter";
import { stepPageTree } from "./funnelPages";

/**
 * Nothing typed is lost to a save: not what is typed while it (or a publish)
 * is on its way, not when it stops half way, and not to another tab that has
 * the same funnel open. "Saved" is said only when it is.
 */

type Call = { path: string; method: string; body: Record<string, unknown> };

/** A small funnels API: it keeps what it is sent, and `before` can hold or fail a call. */
function server(steps: FunnelStepDto[], edges: FunnelEdgeDto[] = []) {
  const root = "/workspaces/ws_1/funnels/f1";
  const state = {
    funnel: { id: "f1", name: "Headphones", subdomain: "headphones", status: "published", publishedRevisionId: "rev_1", createdAt: "", updatedAt: "" },
    revision: 1,
    steps,
    edges,
    draft: null as { ui: unknown } | null,
    draftVersion: "none",
  };
  const calls: Call[] = [];
  const hooks: { before?: (call: Call) => Promise<void> | void; after?: (call: Call) => void } = {};
  let made = 0;
  const versionOf = (step: FunnelStepDto) => `v:${JSON.stringify(step.builderData).length}:${JSON.stringify(step.builderData).slice(-60)}`;
  const answer = (step: FunnelStepDto) => ({ ...step, draftVersion: versionOf(step) });
  api.listProducts.mockResolvedValue(fake({ products: [], nextCursor: null }));
  api.request.mockImplementation((async (path: string, init?: { method?: string; body?: Record<string, unknown> }) => {
    const call = { path: path.replace(root, ""), method: init?.method ?? "GET", body: structuredClone(init?.body ?? {}) };
    if (!path.startsWith(root)) return new Promise(() => undefined);
    if (call.method !== "GET") calls.push(call);
    await hooks.before?.(call);
    const done = <T,>(value: T): T => {
      hooks.after?.(call);
      return structuredClone(value);
    };
    const [, kind, id] = call.path.split("/");
    if (call.path === "") {
      if (call.method === "PATCH") Object.assign(state.funnel, call.body);
      if (call.method !== "GET") return done({ funnel: state.funnel });
      return done({ funnel: state.funnel, steps: state.steps.map(answer), edges: state.edges, publishedRevision: { id: `rev_${state.revision}`, revisionNumber: state.revision, note: null, createdAt: "" } } as unknown as FunnelDetailDto);
    }
    if (kind === "revisions") {
      if (call.method === "GET") return done({ revisions: [2, 1].map((n) => ({ id: `rev_${n}`, revisionNumber: n, note: null, createdAt: "2026-12-01T10:00:00.000Z", stepCount: 2 })) });
      state.revision = Number(id.replace("rev_", ""));
      state.funnel.publishedRevisionId = id;
      return done({ funnel: state.funnel, rolledBackTo: { id, revisionNumber: state.revision } });
    }
    if (kind === "publish") {
      state.revision += 1;
      for (const step of state.steps) {
        const text = JSON.stringify(step.builderData).replace('"endsInHours":5}', '"endsInHours":5,"endsAt":"2026-12-31T00:00:00.000Z"}');
        step.builderData = JSON.parse(text);
      }
      return done({ funnel: state.funnel, revision: { id: `rev_${state.revision}`, revisionNumber: state.revision } });
    }
    if (kind === "steps") {
      if (call.method === "GET") return done({ steps: state.steps.map(answer) });
      if (call.method === "POST") {
        if (state.steps.some((s) => s.key === call.body.key)) throw new ApiError("taken", 409, "FUNNEL_STEP_KEY_TAKEN");
        const step = fake<FunnelStepDto>({ offerId: null, abTestExperimentId: null, ...call.body, id: `new_${++made}` });
        state.steps.push(step);
        return done({ step: answer(step) });
      }
      const step = state.steps.find((s) => s.id === id);
      if (!step) throw new ApiError("gone", 404, "NOT_FOUND");
      const { draftVersion, ...change } = call.body;
      if (draftVersion && draftVersion !== versionOf(step)) throw new ApiError("changed", 409, "PAGE_CHANGED");
      Object.assign(step, change);
      return done({ step: answer(step) });
    }
    if (kind === "edges") {
      if (call.method === "GET") return done({ edges: state.edges });
      if (call.method === "POST") {
        const edge = fake<FunnelEdgeDto>({ ...call.body, id: `edge_${++made}` });
        state.edges.push(edge);
        return done({ edge });
      }
      const edge = state.edges.find((e) => e.id === id);
      if (!edge) throw new ApiError("gone", 404, "NOT_FOUND");
      if (call.method === "PATCH") return done({ edge: Object.assign(edge, call.body) });
      state.edges = state.edges.filter((e) => e.id !== id);
      return done({ deleted: true });
    }
    if (kind === "draft") {
      if (call.method === "PUT") {
        if (call.body.draftVersion && call.body.draftVersion !== state.draftVersion) throw new ApiError("changed", 409, "FUNNEL_CHANGED");
        state.draft = call.body.draft as { ui: unknown };
        state.draftVersion = `d${++made}`;
      }
      if (call.method === "DELETE") {
        state.draft = null;
        state.draftVersion = "none";
      }
      return done({ draft: state.draft, draftUpdatedAt: state.draft ? "2026-12-30T10:00:00.000Z" : null, draftVersion: state.draftVersion });
    }
    return new Promise(() => undefined);
  }) as never);
  /** The funnel as the editor would have it now, for a draft kept from before. */
  const ui = () => toUiFunnel(structuredClone({ funnel: state.funnel, steps: state.steps.map(answer), edges: state.edges, publishedRevision: { id: `rev_${state.revision}`, revisionNumber: state.revision, note: null, createdAt: "" } }) as unknown as FunnelDetailDto);
  return { state, calls, hooks, ui };
}

const step = (key: string, stepType: FunnelStepDto["stepType"], name: string, i: number, builderData: unknown = stepPageTree(stepType, "en")) =>
  fake<FunnelStepDto>({ id: `step_${key}`, key, stepType, name, builderData, offerId: null, abTestExperimentId: null, seo: { zimosCanvas: { x: 40 + i * 280, y: 64, order: i } } });

const twoSteps = () => server([step("product", "landing", "Product page", 0), step("thank-you", "thank_you", "Thank you", 1)], [fake<FunnelEdgeDto>({ id: "e1", fromStepKey: "product", toStepKey: "thank-you", condition: { type: "always" }, priority: 0 })]);

/** Holds the first call `pick` takes until it is let go. */
function hold(hooks: ReturnType<typeof server>["hooks"], pick: (call: Call) => boolean) {
  let letGo: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => (letGo = resolve));
  const reached = new Promise<void>((resolve) => {
    let once = false;
    hooks.before = async (call) => {
      if (once || !pick(call)) return;
      once = true;
      resolve();
      await gate;
    };
  });
  return { reached, letGo: () => act(async () => letGo()) };
}

const renderEditor = () =>
  renderWithProviders(<FunnelEditorPage />, { route: "/funnels/f1", path: "/funnels/:funnelId", workspace: { currentWorkspace: { ...testWorkspace, slug: "nile" } } });

const words = () => screen.getAllByRole("status")[0].textContent;
const nameBox = () => screen.getByLabelText("Name") as HTMLInputElement;
const typeName = (value: string) => fireEvent.change(nameBox(), { target: { value } });
// The bar behind an open step is hidden from the screen reader's tree, not from Ctrl+S or this.
const barButton = (name: RegExp | string) => screen.getByRole("button", { name, hidden: true });
const pressSave = () => fireEvent.click(barButton(/^Save$/));

async function openStep(name: RegExp) {
  await screen.findByText(/Live · rev #/);
  fireEvent.click(screen.getAllByRole("button", { name })[0]);
  await screen.findByLabelText("Name");
}

/** Adds a page between two others from the path. */
async function addBetween(a: string, b: string, type: RegExp) {
  fireEvent.click(await screen.findByRole("button", { name: `Add a step between ${a} and ${b}` }));
  fireEvent.click(await screen.findByRole("button", { name: type }));
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("typing while a save is on its way", () => {
  it("keeps what is typed, says it is not saved yet, and saves it next", async () => {
    const { state, hooks } = twoSteps();
    renderEditor();
    await openStep(/Product page/);
    typeName("Product page 2");
    const save = hold(hooks, (call) => call.method === "PATCH");
    fireEvent.keyDown(window, { key: "s", ctrlKey: true });
    await save.reached;
    typeName("Product page 2 for winter");
    await save.letGo();

    expect(await screen.findByText(/Saved, except what you changed while it was saving/)).toBeInTheDocument();
    expect(nameBox()).toHaveValue("Product page 2 for winter");
    expect(words()).toBe("Unsaved changes");
    expect(state.steps[0].name).toBe("Product page 2");

    pressSave();
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(words()).toBe("Saved");
    expect(state.steps[0].name).toBe("Product page 2 for winter");
  });

  it("keeps what is typed while the saved funnel is being read back", async () => {
    const { hooks } = twoSteps();
    renderEditor();
    await openStep(/Product page/);
    typeName("Sale");
    let saved = false;
    const read = hold(hooks, (call) => {
      if (call.method === "PATCH") saved = true;
      return saved && call.method === "GET" && call.path === "";
    });
    pressSave();
    await read.reached;
    typeName("Sale today");
    await read.letGo();
    await screen.findByText(/Saved, except/);
    expect(nameBox()).toHaveValue("Sale today");
    expect(words()).toBe("Unsaved changes");
  });

  it("keeps what is typed while a publish runs, over the date the publish gave a countdown", async () => {
    const countdown = {
      version: 1,
      sections: [{ id: "s1", type: "section", settings: {}, rows: [{ id: "r1", type: "row", settings: {}, columns: [{ id: "c1", type: "column", span: 12, settings: {}, elements: [{ id: "e1", type: "countdown", props: { endsInHours: 5 } }] }] }] }],
    };
    const { state, hooks } = server(
      [step("product", "landing", "Product page", 0, countdown), step("thank-you", "thank_you", "Thank you", 1, countdown)],
      [fake<FunnelEdgeDto>({ id: "e1", fromStepKey: "product", toStepKey: "thank-you", condition: { type: "always" }, priority: 0 })]
    );
    renderEditor();
    await openStep(/Product page/);
    const publish = hold(hooks, (call) => call.path === "/publish");
    fireEvent.click(barButton(/^Publish changes$/));
    const anyway = screen.queryByRole("button", { name: "Publish anyway" });
    if (anyway) fireEvent.click(anyway);
    await publish.reached;
    typeName("Typed during the publish");
    await publish.letGo();

    expect(await screen.findByText("Funnel published.")).toBeInTheDocument();
    expect(screen.getByText("Live · rev #2")).toBeInTheDocument();
    expect(nameBox()).toHaveValue("Typed during the publish");
    expect(words()).toBe("Unsaved changes");

    pressSave();
    await screen.findByText("Funnel saved.");
    expect(state.steps[0].name).toBe("Typed during the publish");
    expect(JSON.stringify(state.steps[0].builderData)).toContain("endsAt");
  });
});

describe("a save that stops half way", () => {
  it("goes on from there when Save is pressed again", async () => {
    const { state, calls, hooks } = twoSteps();
    renderEditor();
    await screen.findByText("Live · rev #1");
    await addBetween("Product page", "Thank you", /Sales page/);
    await addBetween("Sales page", "Thank you", /Checkout/);
    // The second page never gets to the server.
    hooks.before = (call) => {
      if (call.method === "POST" && state.steps.length === 3) throw new TypeError("Failed to fetch");
    };
    pressSave();
    expect(await screen.findByText(/Save stopped/)).toBeInTheDocument();
    expect(words()).toBe("Unsaved changes");

    hooks.before = undefined;
    calls.length = 0;
    pressSave();
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(words()).toBe("Saved");
    expect(calls.filter((c) => c.method === "POST" && c.path === "/steps")).toHaveLength(1);
    expect(state.steps).toHaveLength(4);
    expect(state.edges.map((e) => `${e.fromStepKey}>${e.toStepKey}`).sort()).toEqual(["checkout>thank-you", "product>sales", "sales>checkout"]);
  });

  it("finds the page and the path whose answer never came, instead of making them twice", async () => {
    const { state, hooks } = twoSteps();
    renderEditor();
    await screen.findByText("Live · rev #1");
    await addBetween("Product page", "Thank you", /Sales page/);
    for (const kind of ["/steps", "/edges"]) {
      hooks.after = (call) => {
        if (call.method === "POST" && call.path === kind) throw new TypeError("Failed to fetch");
      };
      pressSave();
      await waitFor(() => expect(screen.getByText(/Save stopped/)).toBeInTheDocument());
      await waitFor(() => expect(barButton(/^Save$/)).toBeEnabled());
    }
    hooks.after = undefined;
    pressSave();
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(state.steps.map((s) => s.key).sort()).toEqual(["product", "sales", "thank-you"]);
    expect(state.edges.map((e) => `${e.fromStepKey}>${e.toStepKey}`).sort()).toEqual(["product>sales", "sales>thank-you"]);
  });
});

describe("a page whose save was stored and never answered", () => {
  it("is saved when Save is pressed again, not taken for another tab's change", async () => {
    const page = (text: string) => ({ version: 1, sections: [{ id: "s1", type: "section", settings: {}, rows: [{ id: "r1", type: "row", settings: {}, columns: [{ id: "c1", type: "column", span: 12, settings: {}, elements: [{ id: "e1", type: "text", props: { text } }] }] }] }] });
    const { state, hooks, ui } = server([step("product", "landing", "Product page", 0, page("first")), step("thank-you", "thank_you", "Thank you", 1, page("thanks"))]);
    const mine = ui();
    mine.steps[0].tree = page("mine") as never;
    state.draft = { ui: mine };
    const { user } = renderEditor();
    await user.click(await screen.findByRole("button", { name: "Load draft" }));
    hooks.after = (call) => {
      if (call.method === "PATCH") throw new TypeError("Failed to fetch");
    };
    pressSave();
    expect(await screen.findByText(/Save stopped/)).toBeInTheDocument();
    expect(JSON.stringify(state.steps[0].builderData)).toContain("mine");

    hooks.after = undefined;
    await waitFor(() => expect(barButton(/^Save$/)).toBeEnabled());
    pressSave();
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(screen.queryByText(/changed somewhere else/)).not.toBeInTheDocument();
    expect(words()).toBe("Saved");
  });
});

describe("restoring an older version", () => {
  it("changes what is live and leaves what is unsaved on screen", async () => {
    const { state } = twoSteps();
    state.revision = 2;
    state.funnel.publishedRevisionId = "rev_2";
    const { user } = renderEditor();
    await openStep(/Product page/);
    typeName("Not saved yet");
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: /^More/ }));
    await user.click(await screen.findByRole("menuitem", { name: "History" }));
    await user.click(await screen.findByRole("button", { name: "Restore" }));
    await user.click(screen.getAllByRole("button", { name: "Restore" }).at(-1)!);

    expect(await screen.findByText("Live · rev #1")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Not saved yet/ }).length).toBeGreaterThan(0);
    expect(words()).toBe("Unsaved changes");
  });
});

describe("the same funnel open in another tab", () => {
  const page = (text: string) => ({ version: 1, sections: [{ id: "s1", type: "section", settings: {}, rows: [{ id: "r1", type: "row", settings: {}, columns: [{ id: "c1", type: "column", span: 12, settings: {}, elements: [{ id: "e1", type: "text", props: { text } }] }] }] }] });

  /** This tab's page says "mine", made over the first version; the other tab has saved "theirs" since. */
  async function openBehind() {
    const made = server([step("product", "landing", "Product page", 0, page("first")), step("thank-you", "thank_you", "Thank you", 1, page("thanks"))]);
    const mine = made.ui();
    mine.steps[0].tree = page("mine") as never;
    made.state.draft = { ui: mine };
    made.state.steps[0].builderData = page("theirs");
    const { user } = renderEditor();
    await user.click(await screen.findByRole("button", { name: "Load draft" }));
    pressSave();
    expect(await screen.findByText(/The page of “Product page” was changed somewhere else/)).toBeInTheDocument();
    expect(JSON.stringify(made.state.steps[0].builderData)).toContain("theirs");
    return { ...made, user };
  }

  it("does not write over a page saved there, and keeps mine when asked to", async () => {
    const { state, user } = await openBehind();
    await user.click(screen.getByRole("button", { name: "Keep mine" }));
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(JSON.stringify(state.steps[0].builderData)).toContain("mine");
    expect(words()).toBe("Saved");
    expect(screen.queryByText(/changed somewhere else/)).not.toBeInTheDocument();
  });

  it("shows the newer page when asked to, with the way back to mine", async () => {
    const { state, user } = await openBehind();
    await user.click(screen.getByRole("button", { name: "Show the newer version" }));
    expect(await screen.findByText("This is the newer version.")).toBeInTheDocument();
    expect(words()).toBe("Saved");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(words()).toBe("Unsaved changes");
    pressSave();
    expect(await screen.findByText("Funnel saved.")).toBeInTheDocument();
    expect(JSON.stringify(state.steps[0].builderData)).toContain("mine");
  });

  it("does not write over unfinished work kept there", async () => {
    const { state, calls, ui } = twoSteps();
    const { user } = renderEditor();
    await openStep(/Product page/);
    await waitFor(() => expect(api.request.mock.calls.some(([path]) => String(path).endsWith("/draft"))).toBe(true));
    const theirs = ui();
    theirs.steps[0].name = "Typed in the other tab";
    state.draft = { ui: theirs };
    state.draftVersion = "another";

    typeName("Typed here");
    expect(await screen.findByText(/This funnel was changed somewhere else/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(state.draft.ui).toEqual(theirs);
    pressSave();
    expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Show the newer version" }));
    await screen.findByText("This is the newer version.");
    expect(nameBox()).toHaveValue("Typed in the other tab");
    await user.click(barButton("Undo"));
    expect(nameBox()).toHaveValue("Typed here");
  }, 20_000);
});
