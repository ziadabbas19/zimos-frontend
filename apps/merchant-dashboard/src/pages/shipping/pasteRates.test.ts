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

  it("does not take the number a list puts before the name for the price", () => {
    const { rates, unread } = parseRates("1- القاهرة 70\n2) الجيزة: 75\n٣. أسوان ٨٥\n4\tKafr El Sheikh\t65", places);
    expect(rates).toEqual({ "EG-C": "70", "EG-GZ": "75", "EG-ASN": "85", "EG-KFS": "65" });
    expect(unread).toEqual([]);
  });

  it("reads a comma before three digits as thousands, and before one or two as piastres", () => {
    expect(parseRates("Cairo 1,200\nGiza 1,200.50\nAswan 85,5\nالقاهرة ١٬٢٠٠", places).rates).toEqual({ "EG-C": "1200", "EG-GZ": "1200.50", "EG-ASN": "85.5" });
  });

  it("gives back a line whose price it would have to guess", () => {
    const lines = ["Cairo 70 90", "الجيزة 70-80", "2- أسوان", "Kafr El Sheikh 1.200"];
    expect(parseRates(lines.join("\n"), places)).toEqual({ rates: {}, unread: lines });
  });

  it("gives back the lines it could not read", () => {
    expect(parseRates("Paris 90\nالقاهرة\nCairo 60", places)).toEqual({ rates: { "EG-C": "60" }, unread: ["Paris 90", "القاهرة"] });
  });
});
