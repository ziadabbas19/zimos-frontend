// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

const asked = vi.hoisted(() => ({ token: null as string | null }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(asked.token ? { "x-zimos-view": asked.token } : {}),
  cookies: async () => ({ get: () => ({ value: "ar" }) }),
}));

import { editorSettings, getEditorView, isViewToken, postedLocale, previewTokenOf, withEditorLook } from "./editorView";
import { putPreview, type PreviewOptions } from "./previewStore";
import { getStoreLocale } from "./storeLocale";

const options = (shell: PreviewOptions["shell"]): PreviewOptions => ({ editable: true, parentOrigin: "http://localhost:5173", theme: null, shell, storePath: "/cart" });

describe("editorView: the store's own pages in the editor's unsaved look", () => {
  it("lays the unsaved header, footer, Template look and shop pages over the saved settings", () => {
    const saved = { xsLook: "05", header: { menu: [] }, footer: { text: "old" }, storeWords: { ar: { "cart.title": "قديم" } }, primaryColor: "#111111" };
    const next = withEditorLook(saved, options({ header: { menu: [1] }, footer: null, tokens: { display: "cookie" }, storePages: { strip: "title" }, storeWords: { ar: { "cart.title": "شنطتك" } } }));
    expect(next).toEqual({ xsLook: "05", header: { menu: [1] }, xsTokens: { display: "cookie" }, storePages: { strip: "title" }, storeWords: { ar: { "cart.title": "شنطتك" } }, primaryColor: "#111111" });
    // The saved settings themselves are left as they were.
    expect(saved.footer).toEqual({ text: "old" });
  });

  it("lays the unsaved bar of a phone over the saved one, and takes it off", () => {
    const saved = { mobileToolbar: true, toolbar: { style: "floating" } };
    const shell = { header: null, footer: null };
    expect(withEditorLook({}, options({ ...shell, phoneBar: { mobileToolbar: true, toolbar: { style: "floating" } } }))).toEqual(saved);
    expect(withEditorLook(saved, options({ ...shell, phoneBar: { mobileToolbar: false, toolbar: null } }))).toEqual({ mobileToolbar: false });
    expect(withEditorLook(saved, options(shell))).toEqual(saved);
  });

  it("keeps what the editor did not send", () => {
    const saved = { xsLook: "05", storePages: { thumbs: "below" } };
    expect(withEditorLook(saved, options({ header: { menu: [] }, footer: null }))).toEqual({ xsLook: "05", header: { menu: [] }, storePages: { thumbs: "below" } });
    expect(withEditorLook(saved, options(null))).toEqual(saved);
  });

  it("takes only a token-shaped value", () => {
    expect(isViewToken("8a890c19-3e54-4ed1-8dca-74e98b638f9b")).toBe(true);
    expect(isViewToken("../../etc")).toBe(false);
    expect(isViewToken(null)).toBe(false);
  });
});

describe("editorView: the page being edited, in a look with another template than the live store", () => {
  const live = { xsLook: "05", header: { menu: ["live"] } };
  const shell = (xsLook?: string | null) => ({ header: { menu: ["draft"] }, footer: null, ...(xsLook === undefined ? {} : { xsLook }) });
  const post = (token: string, given: PreviewOptions["shell"], parentOrigin: string | null = "http://localhost:5173") => {
    putPreview(token, "store_1", { version: 1, sections: [] }, { editable: true, parentOrigin, theme: null, shell: given });
    asked.token = token;
  };

  it("is drawn by the server in that template, or in none", async () => {
    post("8a890c19-3e54-4ed1-8dca-74e98b638f01", shell("12"));
    expect(await editorSettings("store_1", live)).toEqual({ xsLook: "12", header: { menu: ["draft"] } });
    // It is not one of the store's own pages: the preview page brings its own bridge.
    expect(await getEditorView("store_1")).toBeNull();
    post("8a890c19-3e54-4ed1-8dca-74e98b638f02", shell(null));
    expect(await editorSettings("store_1", live)).toEqual({ header: { menu: ["draft"] } });
  });

  it("is left to the bridge in the same template, and from an editor that names none", async () => {
    post("8a890c19-3e54-4ed1-8dca-74e98b638f03", shell("05"));
    expect(await editorSettings("store_1", live)).toBe(live);
    post("8a890c19-3e54-4ed1-8dca-74e98b638f04", shell());
    expect(await editorSettings("store_1", live)).toBe(live);
  });

  it("never touches another store, a frame outside an editor, or a shopper", async () => {
    post("8a890c19-3e54-4ed1-8dca-74e98b638f05", shell("12"));
    expect(await editorSettings("store_2", live)).toBe(live);
    post("8a890c19-3e54-4ed1-8dca-74e98b638f06", shell("12"), null);
    expect(await editorSettings("store_1", live)).toBe(live);
    asked.token = null;
    expect(await editorSettings("store_1", live)).toBe(live);
  });

  it("finds the token in a preview's own address alone", () => {
    expect(previewTokenOf("/store/shop/preview/8a890c19-3e54-4ed1-8dca-74e98b638f9b")).toBe("8a890c19-3e54-4ed1-8dca-74e98b638f9b");
    expect(previewTokenOf("/store/shop/products/preview")).toBeNull();
    expect(previewTokenOf("/preview/8a890c19-3e54-4ed1-8dca-74e98b638f9b")).toBeNull();
  });
});

describe("editorView: the language the dashboard asks for", () => {
  const english = { themeSettings: { shopperDisplay: { locale: "en" } } };

  it("wins over the language this browser last chose as a shopper", async () => {
    putPreview("8a890c19-3e54-4ed1-8dca-74e98b638f21", "store_1", { version: 1, sections: [] }, { editable: false, parentOrigin: null, theme: null, locale: "en" });
    asked.token = "8a890c19-3e54-4ed1-8dca-74e98b638f21";
    expect(await postedLocale()).toBe("en");
    expect(await getStoreLocale(null)).toBe("en");
  });

  it("is not there for a shopper, nor when none was asked for", async () => {
    asked.token = null;
    expect(await getStoreLocale(english)).toBe("ar");
    putPreview("8a890c19-3e54-4ed1-8dca-74e98b638f22", "store_1", { version: 1, sections: [] }, options(null));
    asked.token = "8a890c19-3e54-4ed1-8dca-74e98b638f22";
    expect(await getStoreLocale(english)).toBe("ar");
  });
});
