import { ApiError, randomKey, type ApiClient, type CheckoutPayload } from "@store-builder/api-client";
import { adMatchFields } from "./adMatch";
import { botGuardFields } from "./botGuard";
import { withCheckoutOtp } from "./checkoutOtp";
import { codeIsOver } from "./couponRefusals";
import { clearStoredCoupon, forgetStoredCoupon } from "./storedCoupon";

/**
 * One press, one order. On a weak line the order can be saved and its answer
 * lost, so the shopper presses again: the second try goes out with the first
 * one's Idempotency-Key and its very body, and the server returns the order it
 * already made. The form holds the attempt (`useRef<OrderAttempt | null>(null)`)
 * and hands it to every way of placing the order.
 *
 * The key is kept only while the order may exist. Anything the shopper changes
 * makes another attempt, and so does a refusal: that order was not made.
 */
export interface OrderAttempt {
  /** What the shopper chose, to tell the same order from a changed one. */
  chosen: string;
  key: string;
  /** The body as first sent: the server compares it with what it saved under the key. */
  body: CheckoutPayload;
  /** When its answer was first lost: from then on the order may exist. */
  lostAt?: number;
  /** The phone code's proof, so a try after a lost answer is not asked for another code. */
  otpToken?: string;
  /** The server kept answering "still being recorded" long after it should have finished. */
  stuck?: boolean;
}

export type OrderAttemptRef = { current: OrderAttempt | null };

/** No answer reached the page: the order may have been placed. Forms say so through orderErrorMessage. */
export class OrderAnswerLostError extends Error {
  constructor() {
    super("The order's answer did not arrive");
    this.name = "OrderAnswerLostError";
  }
}

const IN_PROGRESS = "IDEMPOTENCY_KEY_IN_PROGRESS";
/** No order takes this long to record: past it, the first try died on the server. */
const STUCK_AFTER_MS = 2 * 60 * 1000;
/** Answers given before the server looks the key up: they say nothing about the first try. */
const BEFORE_THE_KEY = new Set(["OTP_REQUIRED", "OTP_RATE_LIMITED", "ORDER_REJECTED"]);

/** Whether the order may exist despite this failure. */
function answerLost(err: unknown): boolean {
  return !(err instanceof ApiError) || err.status >= 500 || err.code === IN_PROGRESS;
}

function failed(ref: OrderAttemptRef, attempt: OrderAttempt, err: unknown) {
  if (answerLost(err)) {
    attempt.lostAt ??= Date.now();
    if (err instanceof ApiError && err.code === IN_PROGRESS && Date.now() - attempt.lostAt > STUCK_AFTER_MS) attempt.stuck = true;
    return;
  }
  const refusal = err as ApiError;
  if (attempt.lostAt && (refusal.status === 429 || BEFORE_THE_KEY.has(refusal.code ?? ""))) return;
  ref.current = null;
}

/** Sends the order, with everything that rides along: the bot guard's fields, the ad ids and the phone code's proof. */
export async function sendOrder<T>({
  attempt: ref,
  client,
  workspaceId,
  payload,
  cart,
  send,
}: {
  attempt: OrderAttemptRef;
  client: ApiClient;
  workspaceId: string;
  payload: CheckoutPayload;
  /** The cart the order is made from, its lines included: they are not in the body. */
  cart?: unknown;
  send: (body: CheckoutPayload, idempotencyKey: string) => Promise<T>;
}): Promise<T> {
  // The autosave's session can change between two tries of the same order.
  const chosen = JSON.stringify([{ ...payload, checkoutSessionId: undefined }, cart ?? null]);
  const start = (): OrderAttempt => ({ chosen, key: randomKey(), body: { ...payload, ...adMatchFields(workspaceId) } });
  const held = ref.current;
  ref.current = held && held.chosen === chosen && !held.stuck ? held : start();

  return withCheckoutOtp(workspaceId, payload.contact.phone, async (otp) => {
    // Asked for the code: the first try made no order, unless an earlier one lost its answer.
    const attempt = (ref.current ??= start());
    if (otp.otpToken) attempt.otpToken = otp.otpToken;
    // Fresh on every try: a challenge's token is spent once. The server leaves these out of what it compares.
    const guard = await botGuardFields(client, workspaceId);
    try {
      const result = await send({ ...attempt.body, ...guard, ...(attempt.otpToken ? { otpToken: attempt.otpToken } : {}) }, attempt.key);
      ref.current = null;
      // A link's code was for this order: the next one must not fail on it.
      if (payload.discountCode) clearStoredCoupon(workspaceId);
      return result;
    } catch (err) {
      failed(ref, attempt, err);
      if (codeIsOver(err)) forgetStoredCoupon(workspaceId);
      const code = err instanceof ApiError ? err.code : undefined;
      // A failure with no reason of its own reads as what it is: we do not know.
      if (answerLost(err) && (!code || code === "INTERNAL_SERVER_ERROR" || code === IN_PROGRESS)) throw new OrderAnswerLostError();
      throw err;
    }
  });
}
