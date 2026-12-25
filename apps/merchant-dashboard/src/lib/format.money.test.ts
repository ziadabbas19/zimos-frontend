import { describe, expect, it } from "vitest";
import { formatMinorMoney, formatMoney, majorToMinor } from "./format";

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

describe("money", () => {
  it("shows a store's amount as it was typed, whatever its currency", () => {
    expect(plain(formatMoney(majorToMinor("13.5"), "KWD", "en"))).toBe("KWD 13.500");
    expect(plain(formatMoney(majorToMinor("4500"), "JPY", "en"))).toBe("¥4,500");
    expect(plain(formatMoney(majorToMinor("510"), "EGP", "en"))).toBe("EGP 510");
  });

  it("reads what is paid to Zimos in the currency's own unit", () => {
    expect(plain(formatMinorMoney(13500, "KWD"))).toContain("13.500");
    expect(plain(formatMinorMoney(4500, "JPY"))).toContain("4,500");
    expect(plain(formatMinorMoney(79900, "EGP"))).toContain("799");
  });
});
