import { describe, expect, it } from "vitest";
import { ApiError } from "@store-builder/api-client";
import { errorMessageIn } from "@/lib/errorMessages";
import { serverErrorAr } from "@/lib/serverErrorsAr";

describe("server refusals in Arabic", () => {
  it("says a known refusal in Arabic, and in the server's own words in English", () => {
    const refusal = new ApiError("This courier is switched off", 409, "COURIER_INACTIVE");
    expect(errorMessageIn("ar", refusal)).toBe("هذا المندوب متوقف.");
    expect(errorMessageIn("en", refusal)).toBe("This courier is switched off");
  });

  it("takes a limit from the server's sentence", () => {
    expect(serverErrorAr("TOO_MANY_ORDERS", "At most 100 orders can be printed at once")).toBe("يمكن طباعة 100 طلب بحد أقصى في المرة الواحدة.");
    expect(serverErrorAr("FILE_TOO_LARGE", "The file exceeds the 10MB limit")).toBe("حجم الملف أكبر من الحد المسموح (10 ميجابايت).");
    expect(serverErrorAr("FILE_TOO_LARGE", "A file can be at most 10 GB")).toBe("حجم الملف أكبر من الحد المسموح (10 جيجابايت).");
  });

  it("says the server is away, not a status number, when the proxy answers for it", () => {
    expect(errorMessageIn("ar", new ApiError("Request failed with status 502", 502))).toBe("الخادم لا يستجيب الآن. حاول مرة أخرى بعد لحظات.");
    expect(errorMessageIn("en", new ApiError("The courier did not answer", 502, "CARRIER_ERROR"))).toBe("The courier did not answer");
  });

  it("falls back to the server's words rather than a sentence with a hole in it", () => {
    expect(errorMessageIn("ar", new ApiError("Too big", 413, "FILE_TOO_LARGE"))).toBe("Too big");
    expect(errorMessageIn("ar", new ApiError("Something new", 409, "NOT_KNOWN_HERE"))).toBe("Something new");
  });
});
