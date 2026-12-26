import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MCP_ENABLED: true }));

describe("Settings with AI assistants on", () => {
  it("says the developers row is where Claude and ChatGPT are connected, and is found by their names", async () => {
    const { SETTINGS_SECTIONS, SETTINGS_SECTION_STRINGS } = await import("./settingsSections");
    expect(SETTINGS_SECTION_STRINGS.en.d_developers).toMatch(/Claude, ChatGPT/);
    expect(SETTINGS_SECTION_STRINGS.ar.d_developers).toMatch(/Claude أو ChatGPT/);
    const words: readonly string[] = SETTINGS_SECTIONS.find((s) => s.id === "developers")!.words;
    expect(words).toEqual(expect.arrayContaining(["claude", "chatgpt", "كلود"]));
  });
});
