import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const switches = vi.hoisted(() => ({ on: true }));
vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  get MERCHANT_REFERRALS_ENABLED() {
    return switches.on;
  },
}));

import { forgetReferral, recallReferral, referralLink, rememberReferral } from "./referralInvite";

beforeEach(() => {
  switches.on = true;
});
afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe("the code of an invite link", () => {
  it("is kept from the sign-up page until the store is made", () => {
    expect(rememberReferral(" nile-ab2c ")).toBe("NILE-AB2C");
    expect(recallReferral()).toBe("NILE-AB2C");
    forgetReferral();
    expect(recallReferral()).toBeNull();
  });

  it("stays when the page is opened again without it, and gives way to a newer link", () => {
    rememberReferral("NILE-AB2C");
    expect(rememberReferral(null)).toBe("NILE-AB2C");
    expect(rememberReferral("DELTA-XY34")).toBe("DELTA-XY34");
    expect(recallReferral()).toBe("DELTA-XY34");
  });

  it("is not kept when it can't be a code, nor read back from something else's entry", () => {
    expect(rememberReferral("<script>")).toBeNull();
    localStorage.setItem("zimos.referralInvite", "not json");
    expect(recallReferral()).toBeNull();
  });

  it("is let go after thirty days", () => {
    vi.useFakeTimers();
    rememberReferral("NILE-AB2C");
    vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000);
    expect(recallReferral()).toBeNull();
  });

  it("is ignored while the feature is off", () => {
    rememberReferral("NILE-AB2C");
    switches.on = false;
    expect(rememberReferral("DELTA-XY34")).toBeNull();
    expect(recallReferral()).toBeNull();
  });

  it("goes in the link the sign-up page reads", () => {
    const link = new URL(referralLink("NILE-AB2C"));
    expect(link.pathname).toBe("/register");
    expect(link.searchParams.get("ref")).toBe("NILE-AB2C");
  });
});
