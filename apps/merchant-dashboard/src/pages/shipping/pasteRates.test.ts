import { describe, expect, it } from "vitest";
import { parseRates } from "./pasteRates";

const places = [
  { code: "EG-C", en: "Cairo", ar: "القاهرة" },
  { code: "EG-GZ", en: "Giza", ar: "الجيزة" },
  { code: "EG-ASN", en: "Aswan", ar: "أسوان" },
  { code: "EG-KFS", en: "Kafr El Sheikh", ar: "كفر الشيخ" },
];

describe("parseRates", () => {
  it("reads names in both languages, spelled the ways people spell them", () => {
    const { rates, unread } = parseRates("المحافظة\tالسعر\nالقاهره\t٧٠\nمحافظة الجيزة: 70 جنيه\nاسوان، 85.5\nKafr El Sheikh 65 EGP\n", places);
    expect(rates).toEqual({ "EG-C": "70", "EG-GZ": "70", "EG-ASN": "85.5", "EG-KFS": "65" });
    expect(unread).toEqual([]);
  });

  it("gives back the lines it could not read", () => {
    expect(parseRates("Paris 90\nالقاهرة\nCairo 60", places)).toEqual({ rates: { "EG-C": "60" }, unread: ["Paris 90", "القاهرة"] });
  });
});
