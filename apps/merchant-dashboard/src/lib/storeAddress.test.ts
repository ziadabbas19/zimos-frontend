import { describe, expect, it } from "vitest";
import { suggestSlug } from "./storeAddress";

describe("the address suggested for a store", () => {
  it("writes an Arabic name in Latin letters, as the server does", () => {
    expect(suggestSlug("متجر سارة 713")).toBe("mtgr-sara-713");
    expect(suggestSlug("بيت العسل")).toBe("byt-al3sl");
    expect(suggestSlug("متجر ٢٤")).toBe("mtgr-24");
  });

  it("keeps a Latin name as it was", () => {
    expect(suggestSlug("Nile Store")).toBe("nile-store");
    expect(suggestSlug("  Café & Co. ")).toBe("cafe-co");
  });

  it("suggests nothing for a name of symbols only", () => {
    expect(suggestSlug("★★★")).toBe("");
  });
});
