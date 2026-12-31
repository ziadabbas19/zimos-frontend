import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { withCheckoutOtp } from "@/lib/checkoutOtp";
import { StoreContextProvider } from "@/lib/StoreContext";

// The code a checkout asks for, typed on an Arabic or a Persian keypad.

const verify = vi.hoisted(() => vi.fn(async () => "proof"));
vi.mock("@store-builder/api-client", async (original) => ({ ...(await original<object>()), protectionVerifyCheckoutOtp: verify }));
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => ({}) }));

import { OtpGate } from "./OtpGate";

afterEach(() => {
  cleanup();
  verify.mockClear();
});

const refused = () => new ApiError("code", 428, "OTP_REQUIRED", { error: { code: "OTP_REQUIRED", details: { channel: "whatsapp", codeLength: 4, phoneHint: "•••5678" } } });

describe("the phone code at checkout", () => {
  it.each(["١٢٣٤", "۱۲۳۴", "1234", "١٢ ٣٤"])("takes %s and places the order", async (typed) => {
    render(
      <StoreContextProvider locale="ar" store={null}>
        <OtpGate />
      </StoreContextProvider>
    );
    const submit = vi.fn(async (extra: { otpToken?: string }) => {
      if (!extra.otpToken) throw refused();
      return extra.otpToken;
    });
    let placed: Promise<string>;
    act(() => {
      placed = withCheckoutOtp("ws1", "01012345678", submit);
    });
    fireEvent.change(await screen.findByLabelText("كود التحقق"), { target: { value: typed } });
    const confirm = screen.getByRole("button", { name: "تأكيد وإتمام الطلب" });
    expect(confirm).toHaveProperty("disabled", false);
    fireEvent.click(confirm);
    await waitFor(() => expect(verify).toHaveBeenCalledWith({}, "ws1", { phone: "01012345678", code: "1234" }));
    await expect(placed!).resolves.toBe("proof");
  });
});
