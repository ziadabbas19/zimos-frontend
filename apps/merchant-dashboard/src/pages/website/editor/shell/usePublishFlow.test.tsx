import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { usePublishFlow } from "./usePublishFlow";
import type { EditorDocument } from "./useEditorDocument";

vi.mock("@/components/Toast", () => ({ useToast: () => ({ notify: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

function setup(over: Partial<EditorDocument>) {
  const calls: string[] = [];
  const doc = {
    lookDirty: true,
    flush: vi.fn().mockResolvedValue(true),
    saveLook: vi.fn(async () => {
      calls.push("look");
      return true;
    }),
    publish: vi.fn(async () => {
      calls.push("publish");
      return { ok: true, revision: { revisionNumber: 3 } };
    }),
    ...over,
  } as unknown as EditorDocument;
  const { result } = renderHook(() => usePublishFlow(doc, "shop"), { wrapper: LocaleProvider });
  return { doc, calls, result };
}

describe("publishing from the editor", () => {
  it("puts the look live after the pages, so a refused publish changes nothing", async () => {
    const { calls, result } = setup({});
    await act(() => result.current.publishNow());
    expect(calls).toEqual(["publish", "look"]);
    const refused = setup({ publish: vi.fn().mockResolvedValue({ ok: false, reason: "refused", problems: [], error: "No" }) });
    await act(() => refused.result.current.publishNow());
    expect(refused.doc.saveLook).not.toHaveBeenCalled();
  });

  it("says so when the pages went live and the look did not", async () => {
    const { doc, result } = setup({ saveLook: vi.fn().mockResolvedValue(false) });
    await act(() => result.current.publishNow());
    expect(doc.publish).toHaveBeenCalledTimes(1);
    expect(result.current.error).toMatch(/look changes aren't yet/);
  });

  it("publishes nothing when the look is too large to be saved", async () => {
    const { calls, result } = setup({ settingsUsage: 1.2 });
    await act(() => result.current.publishNow());
    expect(calls).toEqual([]);
    expect(result.current.error).toBeTruthy();
  });

  it("does not touch a look that has not changed", async () => {
    const { doc, result } = setup({ lookDirty: false });
    await act(() => result.current.publishNow());
    expect(doc.saveLook).not.toHaveBeenCalled();
    expect(doc.publish).toHaveBeenCalledTimes(1);
  });
});
