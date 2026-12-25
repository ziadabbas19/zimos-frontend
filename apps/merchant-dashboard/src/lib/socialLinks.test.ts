import { describe, expect, it } from "vitest";
import { socialLink } from "./socialLinks";

describe("socialLink", () => {
  it.each([
    ["facebook", "https://facebook.com/nile", "https://facebook.com/nile"],
    ["facebook", " facebook.com/nile ", "https://facebook.com/nile"],
    ["instagram", "@nile.store", "https://www.instagram.com/nile.store"],
    ["instagram", "nile_store", "https://www.instagram.com/nile_store"],
    ["tiktok", "@nile", "https://www.tiktok.com/@nile"],
    ["whatsapp", "010 1234 5678", "https://wa.me/201012345678"],
    ["whatsapp", "+966 50 123 4567", "https://wa.me/966501234567"],
    ["whatsapp", "wa.me/201012345678", "https://wa.me/201012345678"],
    ["x", "", ""],
  ] as const)("%s: %s", (key, written, link) => {
    expect(socialLink(key, written)).toBe(link);
  });

  it.each([
    ["facebook", "my page on facebook"],
    ["instagram", "https://"],
    ["whatsapp", "0501234567"],
    ["whatsapp", "ask us"],
  ] as const)("refuses %s: %s", (key, written) => {
    expect(socialLink(key, written)).toBeNull();
  });
});
