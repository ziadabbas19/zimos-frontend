/** The code of a `?coupon=CODE` link, remembered on this device until it is used, refused for good or removed. */
const KEY = (workspaceId: string) => `zimos.coupon.${workspaceId}`;
const CODE = /^[A-Za-z0-9_-]{1,100}$/;

export function readStoredCoupon(workspaceId: string): string {
  try {
    const code = localStorage.getItem(KEY(workspaceId)) ?? "";
    return CODE.test(code) ? code : "";
  } catch {
    return "";
  }
}

export function storeCoupon(workspaceId: string, code: string) {
  if (!CODE.test(code)) return;
  try {
    localStorage.setItem(KEY(workspaceId), code);
  } catch {
    /* private mode: the shopper can still type it */
  }
}

/** Said when a link's code is over, to a form still showing it (useStoredCoupon). */
export const COUPON_FORGOTTEN = "zimos:coupon-forgotten";

/** The code is over: it goes from this device and from the open form, so the next press goes without it. */
export function forgetStoredCoupon(workspaceId: string) {
  clearStoredCoupon(workspaceId);
  window.dispatchEvent(new Event(COUPON_FORGOTTEN));
}

export function clearStoredCoupon(workspaceId: string) {
  try {
    localStorage.removeItem(KEY(workspaceId));
  } catch {
    /* nothing stored */
  }
}
