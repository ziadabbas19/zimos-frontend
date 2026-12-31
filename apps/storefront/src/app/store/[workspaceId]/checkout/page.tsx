"use client";

import { CouponField } from "@/components/offers/CouponField";
import { DiscountRows, MinimumOrderNotice, codeToSend, useCouponPreview, useStoredCoupon } from "@/components/offers/CouponBits";
import { codeIsOver } from "@/lib/couponRefusals";
import { lineAsAdded } from "@/lib/recoveredLines";
import { takeRecoveryPrefill } from "@/lib/recoveryPrefill";
import { clearStoredCoupon } from "@/lib/storedCoupon";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import { CheckoutProgress, type CheckoutStep } from "@/components/checkout/CheckoutProgress";
import { OrderBumpCard } from "@/components/checkout/OrderBumpCard";
import { MarketingConsentField } from "@/components/checkout/MarketingConsentField";
import { cartChoice, signupCopy, signupPlaces, subscribeCartChoice } from "@/lib/emailSignup";
import { OrderFormFields, fieldId } from "@/components/checkout/OrderFormFields";
import { PaymentMethodPicker } from "@/components/checkout/PaymentMethodPicker";
import { cartRewardsShipFree, isApiErrorCode, type CheckoutPayload } from "@store-builder/api-client";
import { FreeShippingHint, ShippingFee, TaxRow } from "@/components/checkout/ShippingFee";
import { ArrowIcon } from "@/components/Icons";
import { StickyActionBar } from "@/components/StickyActionBar";
import { StoreLink, useStoreBasePath } from "@/components/StoreRoute";
import { Bone, SkeletonStatus } from "@/components/Skeleton";
import { btnPrimary, btnPrimaryLg, btnSecondary, card, container, input } from "@/components/ui";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { useCart } from "@/lib/CartProvider";
import { orderBumpOf } from "@/lib/commerce";
import { focusField } from "@/lib/focusField";
import { GiftOptionsField, GiftWrapRow, useGiftChoice } from "@/components/gifts/GiftOptionsField";
import { HolidayNote } from "@/components/holiday/HolidayNote";
import { LimitLineNote, useLimitNotes } from "@/components/checkout/LimitLineNote";
import { purchaseLimitMessage } from "@/lib/buyInfo";
import {
  CART_REWARDS_ENABLED,
  CUSTOMER_REFERRALS_ENABLED,
  EMAIL_CAMPAIGNS_ENABLED,
  GIFT_CARDS_ENABLED,
  LOYALTY_ENABLED,
  PURCHASE_LIMITS_ENABLED,
  SHOPPER_ACCOUNTS_ENABLED,
  STORE_CREDIT_ENABLED,
  VIP_TIERS_ENABLED,
} from "@/lib/features";
import { CheckoutTenders, useCheckoutTenders } from "@/components/tenders/CheckoutTenders";
import { CheckoutPerks, useCheckoutPerks } from "@/components/rewards/CheckoutPerks";

/** Points and store credit at checkout, and the level's perks and a friend's invite under the totals: each only while switched on. */
const TENDERS_ON = SHOPPER_ACCOUNTS_ENABLED && (LOYALTY_ENABLED || STORE_CREDIT_ENABLED);
const PERKS_ON = VIP_TIERS_ENABLED || CUSTOMER_REFERRALS_ENABLED;
import { CheckoutSavedAddresses } from "@/components/account/CheckoutSavedAddresses";
import { GiftCardField, useGiftCard } from "@/components/giftCards/GiftCardField";
import { useHolidayCheckout } from "@/lib/storeHoliday";
import { useIsClient } from "@/lib/useIsClient";
import {
  FIELD_ORDER,
  formOf,
  formOptionsOf,
  toCheckoutPayload,
  validateOrderForm,
  type OrderFormErrors,
  type OrderFormField,
  type OrderFormValues,
  asksRegion,
} from "@/lib/orderForm";
import { afterOrder, isOrderBumpRefused, orderErrorMessage, placeCodOrder, serverFieldErrors } from "@/lib/placeOrder";
import type { OrderAttempt } from "@/lib/orderAttempt";
import { getUnpaidOrder, placeOnlineOrder, usePaymentMethods } from "@/lib/payments";
import { manualIdOf, placeManualOrder, useManualMethods, type ProofDraft } from "@/lib/manualPayments";
import { ProofFields, proofErrors, useManualText } from "@/components/checkout/ManualPayment";
import { variantLabel } from "@/lib/product";
import { useStore } from "@/lib/StoreContext";
import { nextOpeningText } from "@/lib/storeHours";
import { usePageRestored } from "@/lib/usePageRestored";
import { getVisitorId } from "@/lib/visitorId";
import { track } from "@/lib/track";
import { contentIdOf } from "@/lib/contentId";
import { lineProduct, useCartCatalog } from "@/lib/cartLines";
import { CrossSellStrip, ProductBumpCards } from "@/components/offers/StoreOffers";
import { useCartBumps } from "@/components/offers/CartBumps";
import { useCheckoutAutosave } from "@/lib/useCheckoutAutosave";
import type { QuoteLine } from "@/lib/useShippingQuote";
import { useQuotedShippingChoice } from "@/lib/shippingChoice";
import { ShippingOptionPicker } from "@/components/ShippingOptionPicker";
import { useShipTo } from "@/lib/shipTo";
import { useFreshCheckoutSettings, useOrderFormFields } from "@/lib/useOrderFormFields";
import { emptyOrderFormFor, useStoreCountry } from "@/lib/storeCountry";
import { LineCustomizations } from "@/components/LineCustomizations";
import { LineOptions } from "@/components/LineOptions";
import { PolicyLinks } from "@/components/PolicyLinks";
import { XsPageStrip } from "@/components/xs/XsPageStrip";
import { storePageAttrs, stripHoldsTitle } from "@/lib/xsStorePages";
import { ComboLineFullTotal, ComboLineInfo } from "@/components/combos/ComboLine";
import { EmptyCart } from "@/components/cart/EmptyCart";
import { comboText } from "@/components/combos/comboText";
import { CartRewardsBar, appliedTogether, cartRewardsNoteText } from "@store-builder/ui/cart-rewards";
import { cartTotal, rewardsLocale } from "@/lib/cartRewards";
import { roundingOff } from "@/lib/roundTotal";
import { RewardDiscountRow, RoundingRow, SavedBanner } from "@/components/cart/RewardRows";
import { cartProductIds, cartQuoteLines, isComboLine, isUnavailableLine } from "@/lib/combos";

const FORM_PREFIX = "checkout";

/** Which fields make up each step of the progress indicator. */
const CONTACT_FIELDS: OrderFormField[] = ["fullName", "phone", "altPhone", "email"];
const ADDRESS_FIELDS: OrderFormField[] = FIELD_ORDER.filter((f) => !CONTACT_FIELDS.includes(f) && f !== "notes");

export default function CheckoutPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const basePath = useStoreBasePath();
  const { cart, isLoading, clearCart, removeItem, refreshCart } = useCart();
  const { t, money, store, locale } = useStore();
  // On a store that wears a template, its shop's title strip (lib/xsStorePages).
  const xsPages = store?.xsPages ?? null;
  const [client] = useState(() => createStorefrontApiClient());
  const { fields, reveal } = useOrderFormFields(useFreshCheckoutSettings(client, workspaceId));
  const { byVariant } = useCartCatalog(workspaceId, cart?.items);
  // Store features, each inert while its switch is off (lib/features): a store on holiday,
  // what a product's purchase limits refused, and the gift wrap and message.
  const holiday = useHolidayCheckout({ client, workspaceId });
  const limitNotes = useLimitNotes(cart);
  const gift = useGiftChoice({ client, workspaceId });
  // Back from the payment page: the cart became an order, which still waits to be paid.
  const isClient = useIsClient();
  const unpaidOrder = isClient ? getUnpaidOrder(workspaceId) : null;

  // The form starts on the store's country (dashboard → General → Country).
  const storeCountry = useStoreCountry();
  const [values, setValues] = useState<OrderFormValues>(() => emptyOrderFormFor(storeCountry));
  // "Email me offers" (EMAIL_CAMPAIGNS_ENABLED): the places the merchant switched on (lib/emailSignup).
  // The box starts as the merchant set it — or as the shopper left the cart's box — and what it
  // shows when the order is placed is what is sent.
  const signup = signupPlaces(store?.emailSignup);
  const signupStoreId = store?.id;
  const cartBoxOn = Boolean(signup?.cart);
  // The cart's box as the shopper left it (this tab), read after hydration only; null if never shown.
  const carriedConsent = useSyncExternalStore(subscribeCartChoice, () => (cartBoxOn && signupStoreId ? cartChoice(signupStoreId) : null), () => null);
  // What the shopper did with this page's box; until then it shows the cart's choice, or the merchant's setting.
  const [ownConsent, setOwnConsent] = useState<boolean | null>(null);
  const marketingOptIn = ownConsent ?? carriedConsent ?? signup?.checkout?.preTicked === true;
  const consentTouched = ownConsent !== null;
  // Arriving from a recovery link (/r/:token): what the shopper had typed comes back, once.
  useEffect(() => {
    const prefill = takeRecoveryPrefill(workspaceId);
    if (prefill) setValues((prev) => ({ ...prev, ...prefill }));
  }, [workspaceId]);
  // The governorate chosen in the cart opens the form (once, and only into an
  // empty field); choosing one here is remembered for the cart in turn.
  const [shipTo, setShipTo] = useShipTo(workspaceId);
  const [adoptedShipTo, setAdoptedShipTo] = useState(false);
  if (!adoptedShipTo && shipTo) {
    setAdoptedShipTo(true);
    // Settings → purchase form: "pre-select the shipping region" can be switched off.
    // It is one of Egypt's: a store selling elsewhere asks for the region itself.
    if (storeCountry === "EG" && !values.governorate && formOptionsOf(store?.checkout).auto_select_region) {
      setValues((prev) => ({ ...prev, governorate: shipTo }));
    }
  }
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Kept from a try whose answer never came to the next one (lib/orderAttempt).
  const attempt = useRef<OrderAttempt | null>(null);
  // A discount code: typed here, or from the link (?coupon=CODE); "" once removed. None in a store that takes no codes.
  const formOptions = formOptionsOf(fields);
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const linkCoupon = useStoredCoupon(workspaceId);
  const couponCode = formOptions.allow_discount_codes ? (typedCode ?? linkCoupon) : "";
  const [bumpOn, setBumpOn] = useState(false);
  // Refused by the server since this page loaded (sold out, withdrawn): hidden.
  const [bumpGone, setBumpGone] = useState(false);
  const storeMethods = usePaymentMethods(client, workspaceId);
  const payment = storeMethods;
  const [methodId, setMethodId] = useState<string | null>(null);
  const method = payment.methods.find((m) => m.id === methodId) ?? payment.methods[0];
  // The store's own InstaPay / wallet methods; a chosen one wins over `method`.
  const manualMethods = useManualMethods(client, workspaceId);
  const manualId = methodId ? manualIdOf(methodId) : null;
  const manualChosen = manualId ? manualMethods.find((m) => m.id === manualId) ?? null : null;
  const manualText = useManualText();
  const [proof, setProof] = useState<ProofDraft>({ payerNumber: "", file: null });
  const [proofErrs, setProofErrs] = useState<{ payerNumber?: string; file?: string }>({});
  const [redirecting, setRedirecting] = useState(false);
  usePageRestored(() => {
    setRedirecting(false);
    setSubmitting(false);
  });

  // --- the phone's sticky confirm bar ---------------------------------------
  // The total and the confirm button stay at hand on a phone, where the
  // summary sits below the whole form. The bar shows only while the real
  // button is still below the screen: once it is in view, or scrolled past
  // (the footer), the bar steps aside and covers nothing.
  const submitRef = useRef<HTMLButtonElement>(null);
  const [submitAhead, setSubmitAhead] = useState(true);
  useEffect(() => {
    const el = submitRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setSubmitAhead(!entry.isIntersecting && entry.boundingClientRect.top > 0),
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const currency = cart?.currency ?? "EGP";
  const items = useMemo(() => cart?.items ?? [], [cart]);
  // A line the server can no longer sell (lib/combos) counts nothing and would fail the order: removed first.
  const blockedByLine = items.some(isUnavailableLine);
  const blockedText = items.some((line) => isUnavailableLine(line) && !isComboLine(line)) ? t.cart.checkoutBlocked : comboText(locale, store?.currencyFormat).checkoutBlocked;
  const [removingId, setRemovingId] = useState<string | null>(null);
  const autosave = useCheckoutAutosave({ client, workspaceId, values, lines: items.map(lineAsAdded) });

  // InitiateCheckout once per visit to this page, the first time the cart is
  // known to hold something (the cart loads after mount, so not on render 1).
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !cart || cart.items.length === 0) return;
    checkoutTracked.current = true;
    track("InitiateCheckout", {
      contentIds: cart.items.map((line) => contentIdOf(line.variant) ?? line.variantId),
      valueMinor: cart.subtotal,
      currency: cart.currency,
      numItems: cart.items.reduce((sum, line) => sum + line.quantity, 0),
    });
  }, [cart]);

  // The merchant's bump — not offered when that product is already in the cart.
  const bump = useMemo(() => {
    if (bumpGone) return null;
    return orderBumpOf(store?.orderBump, cartProductIds(items, byVariant));
  }, [bumpGone, items, byVariant, store?.orderBump]);

  // The cart products' own add-ons (Offers → Order bumps), the store-wide one left to `bump` (CartBumps.tsx).
  const cartBumps = useCartBumps(client, workspaceId, cartProductIds(items, byVariant), store?.orderBump?.offerId);
  // A ticked bump is not a cart line: the server adds it to the order.
  const bumpInTotals = (bumpOn && bump ? bump.priceAmount : 0) + cartBumps.selected.reduce((sum, b) => sum + b.priceAmount, 0);
  const subtotal = cart?.subtotal ?? 0;
  // The bump counts toward the parcel's weight as soon as it's ticked.
  // A combo line is quoted as its combo, not its first product (lib/combos).
  const quoteLines: QuoteLine[] = cartQuoteLines(items);
  if (bumpOn && bump) quoteLines.push({ variantId: bump.variantId, offerId: bump.offerId, quantity: 1 });
  for (const b of cartBumps.selected) quoteLines.push({ variantId: b.variantId, offerId: b.offerId, quantity: 1 });
  // The gift wrap is a product the server adds: its weight counts toward the parcel too.
  if (gift.quoteLine) quoteLines.push(gift.quoteLine);
  // What the code takes off, or why it does not apply, from the server (as the product page's form says it).
  const coupon = useCouponPreview(client, workspaceId, couponCode, quoteLines);
  // The shopper's shipping option, when the store offers more than one (shippingChoice.ts).
  // The quote also hears the code and the delivery chosen here: the tax is charged on them, and a
  // cart reward is weighed against them, as the order's will be (lib/useShippingQuote).
  const shippingChoice = useQuotedShippingChoice({
    client,
    workspaceId,
    governorate: values.governorate,
    country: values.country,
    regionAsked: asksRegion(store?.checkout),
    lines: quoteLines,
    choices: {
      discountCode: coupon?.valid ? coupon.code : null,
      deliveryMethod: values.deliveryMethod === "pickup" ? "pickup" : null,
      deliveryZoneId: values.deliveryZoneId || null,
    },
  });
  // The reward and the code as the server weighed them: a code the reward replaced takes nothing off.
  const weighed = CART_REWARDS_ENABLED && coupon?.valid ? (shippingChoice.state.rewards?.coupon ?? null) : null;
  const weighedCode = weighed && !weighed.automatic && !weighed.refused ? weighed : null;
  const codeReplaced = Boolean(weighedCode && !weighedCode.applied);
  const codeShipsFree = Boolean(coupon?.valid && coupon.type === "free_shipping" && !codeReplaced);
  // A reward or a code that ships the order free makes a delivery zone's fee free too, as the server charges it.
  const shipsFree = codeShipsFree || (CART_REWARDS_ENABLED && cartRewardsShipFree(shippingChoice.state.rewards));
  // Pickup from the store (when offered): no delivery fee; the server charges none either.
  const storePickup = store?.delivery?.pickup ?? null;
  const pickingUp = Boolean(storePickup) && values.deliveryMethod === "pickup";
  // Delivery zones (when the store prices by them): the chosen area's fee, unless the store's free-shipping
  // threshold is reached. Display only — the server prices the order from the zone itself.
  const storeZones = store?.delivery?.zones ?? null;
  const zoneChosen = !pickingUp && storeZones ? (storeZones.find((z) => z.id === values.deliveryZoneId) ?? null) : null;
  const zoneFee = zoneChosen ? (shippingChoice.state.freeShipping?.qualified || shipsFree ? 0 : zoneChosen.feeAmount) : 0;
  const shipping = pickingUp
    ? { ...shippingChoice.state, amount: 0, line: { kind: "free" as const } }
    : zoneChosen
      ? { ...shippingChoice.state, amount: zoneFee, line: zoneFee > 0 ? { kind: "amount" as const, amount: zoneFee } : { kind: "free" as const } }
      : codeShipsFree && shippingChoice.state.line.kind === "amount"
        ? { ...shippingChoice.state, amount: 0, line: { kind: "free" as const } }
        : shippingChoice.state;
  // What the code takes off, or the store's automatic discount when no code goes with the order. A code not
  // answered for yet takes nothing off here: the note beside it says it comes off with the order.
  const couponOff = weighedCode?.applied ? weighedCode.amount : coupon?.valid && !codeReplaced ? coupon.amount : 0;
  const codePending = Boolean(couponCode) && !coupon;
  const codeSent = codePending || Boolean(coupon?.valid);
  const discountOff = codeSent ? (codeShipsFree ? 0 : couponOff) : (shipping.extras.automaticDiscount?.amount ?? 0);
  const shownCoupon = coupon?.valid ? { ...coupon, amount: discountOff } : coupon;
  // The same sum the cart drawer and the cart page make (lib/cartRewards); the reward's part only while it is on.
  const rewards = CART_REWARDS_ENABLED ? shipping.rewards : null;
  const exact = cartTotal({ subtotal, extras: bumpInTotals + gift.wrapAmount, shipping: shipping.amount, automaticOff: discountOff, tax: shipping.tax?.amount, rewards });
  const rounding = roundingOff(exact, store);
  const total = exact - rounding;
  // A gift card pays part of a cash-on-delivery order (lib/features; inert while off: no method, so no card).
  const giftCard = useGiftCard({ client, workspaceId, method: GIFT_CARDS_ENABLED && !manualChosen ? method : undefined, total, currency });
  // A signed-in shopper's points and store credit pay part of a cash-on-delivery order (inert while off: no method, nothing read).
  const tenders = useCheckoutTenders({ method: TENDERS_ON && !manualChosen ? method : undefined, total, currency, giftCard });
  // The signed-in shopper's VIP level and a friend's invite, which the API takes off when the order is placed.
  const perks = useCheckoutPerks({ enabled: PERKS_ON });
  // Sent with the order only when one of these is in play, so every other order goes out as it always did.
  const shopperToken = TENDERS_ON || PERKS_ON ? (tenders.shopperToken ?? perks.shopperToken ?? undefined) : undefined;

  // --- progress ------------------------------------------------------------
  // Contact → Address → Confirm above the form, from the same validation the
  // submit runs (with this store's field settings): a step is done once none
  // of its fields has an error. Display only; the form is still one page.
  const liveErrors = validateOrderForm(values, t, fields, { showAltPhone: true, requireZone: Boolean(storeZones && storeZones.length > 0) });
  const contactDone = CONTACT_FIELDS.every((f) => !liveErrors[f]);
  const addressDone = ADDRESS_FIELDS.every((f) => !liveErrors[f]);
  const progressDone: CheckoutStep[] = [
    ...(contactDone ? (["contact"] as const) : []),
    ...(addressDone ? (["address"] as const) : []),
  ];
  const progressCurrent: CheckoutStep = !contactDone ? "contact" : !addressDone ? "address" : "confirm";

  function onFieldChange(field: OrderFormField, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (field === "governorate") setShipTo(value);
  }

  // The box shows where the merchant has it on and the form asks for an email. Without it, a
  // ticked cart box still travels here; its source says where the shopper ticked it.
  const consentBoxShown = Boolean(signup?.checkout) && formOf(fields, { showAltPhone: true }).some((f) => f.key === "email");
  const consentTicked = consentBoxShown ? marketingOptIn : carriedConsent === true;
  const consentSource: "checkout" | "cart" = consentBoxShown && (carriedConsent === null || consentTouched) ? "checkout" : "cart";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const found = validateOrderForm(values, t, fields, { showAltPhone: true, requireZone: Boolean(storeZones && storeZones.length > 0) });
    setErrors(found);
    const invalid = FIELD_ORDER.filter((k) => found[k]);
    if (invalid.length > 0) {
      setFormError(t.form.errors.summary(invalid.length));
      focusField(fieldId(FORM_PREFIX, invalid[0]));
      return;
    }
    if (!cart || items.length === 0) {
      setFormError(t.form.errors.emptyCart);
      return;
    }
    // A line that can no longer be bought: the note above the button already asks to remove it.
    if (blockedByLine) return;

    // A proof filled in at checkout must be valid; an empty one is sent later from the thank-you page.
    if (manualChosen) {
      const found = proofErrors(proof, manualText, { required: false });
      setProofErrs(found);
      if (found.payerNumber || found.file) {
        focusField(`${FORM_PREFIX}-proof-${found.payerNumber ? "payer" : "shot"}`);
        return;
      }
    }

    // Points typed under the minimum or over the balance: said beside the field (which takes focus), before anything is sent.
    const pointsProblem = TENDERS_ON ? tenders.check() : null;
    if (pointsProblem) {
      setFormError(pointsProblem);
      return;
    }

    const systemNotes: string[] = [];

    // Not in the body: another quantity is another order.
    const cartLines = items.map((line) => [line.id, line.quantity]);
    setSubmitting(true);
    setFormError(null);
    const checkoutSessionId = await autosave.stop();
    try {
      const payload = {
        ...toCheckoutPayload(values, fields, { ...codeToSend(coupon, typedCode ? couponCode : null), systemNotes, showAltPhone: true }),
        ...(pickingUp || storeZones ? {} : shippingChoice.payload),
        ...(bumpOn && bump ? { orderBump: { offerId: bump.offerId } } : {}),
        ...(cartBumps.selected.length > 0 ? { orderBumps: cartBumps.selected.map((b) => ({ offerId: b.offerId })) } : {}),
        ...(checkoutSessionId ? { checkoutSessionId } : {}),
        ...gift.payload,
        ...giftCard.payload,
        ...(TENDERS_ON ? tenders.payload : {}),
        ...(PERKS_ON ? perks.payload : {}),
        ...(EMAIL_CAMPAIGNS_ENABLED && consentTicked && values.email.trim()
          ? { marketingConsent: true, ...(consentSource === "checkout" ? {} : { marketingConsentSource: consentSource }) }
          : {}),
      };
      if (manualChosen) {
        const { order } = await placeManualOrder({
          attempt,
          client,
          workspaceId,
          payload: payload as CheckoutPayload,
          manualPaymentMethodId: manualChosen.id,
          proof,
          cartToken: cart.guestToken,
          cart: cartLines,
          visitorId: getVisitorId(workspaceId),
          shopperToken,
        });
        if (PERKS_ON) perks.onPlaced();
        clearCart();
        router.push(afterOrder({ workspaceId, basePath, order, phone: payload.contact.phone }));
        return;
      }
      if (method.method !== "cod") {
        const { next, external } = await placeOnlineOrder({
          attempt,
          client,
          workspaceId,
          basePath,
          payload,
          method,
          cartToken: cart.guestToken,
          cart: cartLines,
          visitorId: getVisitorId(workspaceId),
          shopperToken,
        });
        if (PERKS_ON) perks.onPlaced();
        clearCart();
        if (external) {
          setRedirecting(true);
          window.location.assign(next);
        } else {
          router.push(next);
        }
        return;
      }
      const order = await placeCodOrder({
        attempt,
        client,
        workspaceId,
        payload: payload as CheckoutPayload,
        cartToken: cart.guestToken,
        cart: cartLines,
        visitorId: getVisitorId(workspaceId),
        shopperToken,
      });
      if (PERKS_ON) perks.onPlaced();
      clearCart();
      router.push(afterOrder({ workspaceId, basePath, order, phone: payload.contact.phone }));
    } catch (err) {
      if (isOrderBumpRefused(err)) {
        // The totals drop the add-on with it; the shopper confirms again.
        setBumpOn(false);
        setBumpGone(true);
        cartBumps.reset();
      }
      // A code that is over goes with its refusal: the next press places the order without it.
      if (codeIsOver(err)) setTypedCode("");
      // The cart as the server has it now names the line that can no longer be bought.
      if (isApiErrorCode(err, "CART_ITEM_UNAVAILABLE")) void refreshCart().catch(() => {});
      const fromServer = serverFieldErrors(err, t.form.errors);
      const invalid = FIELD_ORDER.filter((k) => fromServer[k]);
      if (invalid.length > 0) {
        // Commit first: a field the server named may be one this form was
        // hiding, and it has to exist before it can take focus.
        flushSync(() => {
          reveal(fromServer);
          setErrors(fromServer);
          setFormError(t.form.errors.summary(invalid.length));
          setSubmitting(false);
        });
        focusField(fieldId(FORM_PREFIX, invalid[0]));
      } else {
        // A store that went on holiday, a product over its purchase limit, a gift option the store
        // dropped: said in the shopper's words. Each is null while its feature is off.
        if (PURCHASE_LIMITS_ENABLED) limitNotes.capture(err);
        const featureRefusal =
          holiday.onError(err) ??
          (PURCHASE_LIMITS_ENABLED ? purchaseLimitMessage(err, locale) : null) ??
          gift.onError(err) ??
          giftCard.onError(err) ??
          (TENDERS_ON ? tenders.onError(err) : null) ??
          (PERKS_ON ? perks.onError(err) : null);
        // A code the store refused says why (lib/couponRefusals).
        setFormError(featureRefusal ?? orderErrorMessage(err, t.form.errors, { locale, money: (n) => money(n, currency), format: store?.currencyFormat }));
        setSubmitting(false);
      }
      autosave.resume();
    }
  }

  /** The way out of a line that can no longer be bought. */
  const removeLine = (id: string) => (
    <button
      type="button"
      disabled={removingId === id}
      onClick={() => {
        setRemovingId(id);
        removeItem(id)
          .catch(() => setFormError(t.cart.removeFailed))
          .finally(() => setRemovingId(null));
      }}
      className="mt-1 inline-flex min-h-11 cursor-pointer items-center text-xs font-medium text-danger hover:underline disabled:opacity-50"
    >
      {t.cart.remove}
    </button>
  );

  const submitLabel = holiday.pausedLabel
    ? holiday.pausedLabel
    : redirecting
    ? t.payment.redirecting
    : submitting
      ? t.checkout.placing
      : method.method === "cod" || manualChosen
        ? t.checkout.place
        : t.payment.payNow;
  // Opening hours: while the store is closed the order cannot be placed (the server refuses it too).
  const storeClosed = store?.delivery?.hours ? !store.delivery.hours.openNow : false;
  // Closed by the weekly hours: when it opens next (lib/storeHours).
  const nextOpen = storeClosed ? (store?.delivery?.hours?.nextOpen ?? null) : null;
  const submitDisabled = submitting || items.length === 0 || storeClosed || holiday.paused || blockedByLine;
  // The estimated delivery time: the chosen zone's, else the store's.
  const etaMinutes = pickingUp ? null : (zoneChosen?.etaMinutes ?? store?.delivery?.etaMinutes ?? null);

  const strip = xsPages && (
    <XsPageStrip
      pages={xsPages}
      title={stripHoldsTitle(xsPages) ? (xsPages.titles.checkout ?? t.checkout.title) : undefined}
      label={t.catalog.breadcrumbs}
      crumbs={[{ label: t.common.home, href: "/" }, { label: xsPages.titles.cart ?? t.cart.title, href: "/cart" }, { label: xsPages.titles.checkout ?? t.checkout.title }]}
    />
  );

  // Nothing to buy: no form to fill in. An order just placed empties the cart too, and is on its way to its own page.
  if (!isLoading && items.length === 0 && !submitting && !redirecting) {
    return (
      <main className="flex-1" {...storePageAttrs("checkout", xsPages)}>
        {strip}
        <div className={`${container} py-8 sm:py-10`}>
          {!stripHoldsTitle(xsPages) && <h1 className="zt-page-title font-display text-2xl font-bold text-ink sm:text-3xl">{t.checkout.title}</h1>}
          <EmptyCart unpaidOrder={unpaidOrder} />
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1" {...storePageAttrs("checkout", xsPages)}>
      {strip}
      <div className={`${container} py-8 sm:py-10`}>
      {!xsPages && (
        <StoreLink
          href="/cart"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-medium text-ink-soft hover:text-primary"
        >
          <ArrowIcon size={16} className="rotate-180 rtl:rotate-0" />
          {t.checkout.backToCart}
        </StoreLink>
      )}
      {!stripHoldsTitle(xsPages) && <h1 className="zt-page-title mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">{t.checkout.title}</h1>}

      <div className="mt-6 max-w-xl">
        <CheckoutProgress done={progressDone} current={progressCurrent} />
      </div>
      {/* A store on holiday: when the order ships, or that orders are paused. */}
      <HolidayNote view={holiday} className="mt-3 max-w-xl" />

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={submitting}
        // minmax(0, …): long text or a wide row must not widen the column past the screen.
        className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]"
      >
        <div className="space-y-6">
          {storeClosed && (
            <div role="status" className={`${card} p-5`}>
              <p className="font-semibold text-ink">{t.checkout.closedTitle}</p>
              <p className="mt-1 text-sm text-ink-soft">{store?.delivery?.hours?.message || t.checkout.closedText}</p>
              {nextOpen && <p className="mt-1 text-sm font-medium text-ink">{nextOpeningText(nextOpen, t, locale)}</p>}
            </div>
          )}
          {etaMinutes ? <p className="text-sm text-ink-soft">{t.checkout.eta(etaMinutes)}</p> : null}
          <section className={`${card} p-5 sm:p-6`} aria-labelledby="shipping-title">
            <h2 id="shipping-title" className="text-lg font-semibold text-ink">
              {t.checkout.shipping}
            </h2>
            <div className="mt-4">
              {/* A signed-in shopper's contact and saved addresses, or one line to sign in (nothing on a store without accounts). */}
              {SHOPPER_ACCOUNTS_ENABLED && !pickingUp && <CheckoutSavedAddresses values={values} onChange={onFieldChange} />}
              <OrderFormFields
                idPrefix={FORM_PREFIX}
                values={values}
                errors={errors}
                onChange={onFieldChange}
                fields={fields}
                showAltPhone
                pickup={storePickup}
                zones={storeZones}
              />
              {EMAIL_CAMPAIGNS_ENABLED && consentBoxShown && (
                <MarketingConsentField
                  checked={marketingOptIn}
                  onChange={setOwnConsent}
                  storeName={store?.name ?? ""}
                  locale={locale}
                  {...signupCopy(signup, locale)}
                />
              )}
              {!pickingUp && !storeZones && <ShippingOptionPicker choice={shippingChoice} idPrefix={FORM_PREFIX} />}
            </div>
          </section>

          {/* "Is this a gift?": wrap, message, hidden prices, when the store offers them. */}
          <GiftOptionsField state={gift} idPrefix={FORM_PREFIX} />

          <section className={`${card} p-5 sm:p-6`} aria-labelledby="payment-title">
            <h2 id="payment-title" className="text-lg font-semibold text-ink">
              {t.checkout.payment}
            </h2>
            <PaymentMethodPicker
              methods={payment.methods}
              value={manualChosen ? (methodId as string) : method.id}
              onChange={setMethodId}
              idPrefix={FORM_PREFIX}
              manualMethods={manualMethods}
            >
              <ProofFields value={proof} onChange={setProof} errors={proofErrs} idPrefix={`${FORM_PREFIX}-proof`} />
              <p className="text-xs text-ink-soft">{manualText.laterHint}</p>
            </PaymentMethodPicker>
          </section>
        </div>

        <aside className="zt-checkout-summary space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className={`${card} p-5`} aria-labelledby="summary-title">
            <h2 id="summary-title" className="text-base font-semibold text-ink">
              {t.checkout.summary}
            </h2>
            {isLoading && !cart ? (
              // The cart is on its way: a line's own shape, not "your cart is empty".
              <SkeletonStatus label={t.cart.loading} className="mt-4 flex justify-between gap-3">
                <Bone className="h-4 w-1/2" />
                <Bone className="h-4 w-16" />
              </SkeletonStatus>
            ) : items.length === 0 ? (
              <div className="mt-3 text-sm text-ink-soft">
                <p>{t.cart.empty}</p>
                <StoreLink href="/products" className={`${btnSecondary} mt-3`}>
                  {t.common.continueShopping}
                </StoreLink>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {items.map((line) => {
                  const product = lineProduct(line, byVariant);
                  const options = variantLabel(line.variant);
                  // A whole combo (lib/combos): its name and products; one that can no longer be bought is removed here.
                  if (isComboLine(line)) {
                    return (
                      <li key={line.id} className="flex justify-between gap-3 text-sm">
                        <span className="min-w-0 text-ink-soft">
                          <ComboLineInfo line={line} />
                          {line.unavailable ? removeLine(line.id) : <span className="text-xs"> × {line.quantity}</span>}
                        </span>
                        {!line.unavailable && (
                          <span className="flex shrink-0 flex-col items-end">
                            <span className="font-medium text-ink">{money(line.lineTotal, currency)}</span>
                            <ComboLineFullTotal line={line} currency={currency} />
                          </span>
                        )}
                      </li>
                    );
                  }
                  return (
                    <li key={line.id} className="flex justify-between gap-3 text-sm">
                      <span className="min-w-0 text-ink-soft">
                        <span className="line-clamp-2 text-ink">{product?.name ?? (options || t.cart.item)}</span>
                        {product && options && <span className="block text-xs">{options}</span>}
                        <LineOptions options={line.options} />
                          <LineCustomizations customizations={line.customizations} />
                        {line.unavailable ? (
                          <>
                            <span className="mt-1 block text-xs font-medium text-danger">{t.cart.lineUnavailable}</span>
                            {removeLine(line.id)}
                          </>
                        ) : (
                          <span className="text-xs"> × {line.quantity}</span>
                        )}
                        <LimitLineNote notes={limitNotes} productId={product?.id} />
                      </span>
                      {!line.unavailable && <span className="shrink-0 font-medium text-ink">{money(line.lineTotal, currency)}</span>}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Discount code: what it takes off, or why it does not apply, is said in the rows below. */}
            {formOptions.allow_discount_codes && (
            <div className="mt-5 border-t border-line pt-4">
              <CouponField
                id="discount-code"
                code={couponCode}
                note={codeReplaced ? (cartRewardsNoteText("reward_over_coupon", rewardsLocale(locale)) ?? couponCode) : codePending ? t.checkout.discountPending(couponCode) : couponCode}
                onApply={setTypedCode}
                onRemove={() => {
                  setTypedCode("");
                  clearStoredCoupon(workspaceId);
                }}
              />
            </div>
            )}

            {/* Cart rewards: where this order stands, and why it got the reward it did (the server's answer). */}
            {rewards && (
              <CartRewardsBar
                className="mt-5"
                tiers={rewards.tiers}
                // What the thresholds look at: the lines with the ticked add-ons and the gift wrap, as quoted.
                subtotal={Number(subtotal) + bumpInTotals + gift.wrapAmount}
                applied={appliedTogether(rewards.applied, rewards.appliedShipping)}
                notes={rewards.notes}
                locale={rewardsLocale(locale)}
                formatMoney={(n) => money(n, currency)}
              />
            )}
            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">{t.checkout.subtotal}</dt>
                <dd className="text-ink">{cart ? money(subtotal, currency) : "—"}</dd>
              </div>
              {bumpOn && bump && (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">{bump.name}</dt>
                  <dd className="text-ink">{money(bump.priceAmount, currency)}</dd>
                </div>
              )}
              {cartBumps.selected.map((b) => (
                <div key={b.offerId} className="flex justify-between gap-3">
                  <dt className="text-ink-soft">{b.name}</dt>
                  <dd className="text-ink">{money(b.priceAmount, currency)}</dd>
                </div>
              ))}
              <GiftWrapRow state={gift} currency={currency} />
              {rewards && <RewardDiscountRow rewards={rewards} currency={currency} />}
              {!codePending && !codeReplaced && <DiscountRows extras={shipping.extras} coupon={shownCoupon} currency={currency} />}
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">{t.checkout.shippingFee}</dt>
                <dd className="text-ink">
                  <ShippingFee line={shipping.line} currency={currency} />
                </dd>
              </div>
              <TaxRow tax={shipping.tax} currency={currency} />
              <RoundingRow amount={rounding} currency={currency} />
              <div className="flex justify-between gap-3 border-t border-line pt-3 text-base font-bold text-ink">
                <dt>{t.checkout.totalEstimate}</dt>
                <dd>{cart ? money(total, currency) : "—"}</dd>
              </div>
            </dl>
            {/* "Have a gift card?": its code, what it takes off, and what the courier collects. */}
            {GIFT_CARDS_ENABLED && <GiftCardField state={giftCard} remainder={!TENDERS_ON} />}
            {/* "Use your store credit", "Use your points", and what is left for the courier once any of them pays part. */}
            {TENDERS_ON && <CheckoutTenders state={tenders} />}
            {/* The VIP level's perks and a friend's invite, as they will come off the order. */}
            {PERKS_ON && <CheckoutPerks state={perks} />}
            {rewards && <SavedBanner rewards={rewards} currency={currency} className="mt-3" />}
            <MinimumOrderNotice extras={shipping.extras} currency={currency} className="mt-3" />
            <FreeShippingHint
              progress={shipping.freeShipping}
              line={shipping.line}
              currency={currency}
              className="mt-3"
            />
            <p className="mt-2 text-xs text-ink-soft">{t.checkout.finalNote}</p>
            <PolicyLinks className="mt-2" />
          </section>

          {bump && items.length > 0 && (
            <OrderBumpCard bump={bump} checked={bumpOn} onChange={setBumpOn} idPrefix={FORM_PREFIX} />
          )}
          {items.length > 0 && <ProductBumpCards state={cartBumps} idPrefix={`${FORM_PREFIX}-pb`} />}

          {/* Why the button is off while the cart holds a line that can no longer be bought. */}
          {blockedByLine && (
            <p role="status" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {blockedText}
            </p>
          )}
          <div role="alert" aria-live="assertive" className="empty:hidden">
            {formError && <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{formError}</p>}
          </div>

          <button ref={submitRef} type="submit" disabled={submitDisabled} className={btnPrimaryLg}>
            {submitLabel}
          </button>
        </aside>

        {/* Inside the form, so its button submits the same way the one above does. */}
        <StickyActionBar hidden={!submitAhead || items.length === 0} until="lg">
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-xs text-ink-soft">{t.checkout.totalEstimate}</p>
              <p className="truncate text-base font-bold text-ink">{cart ? money(total, currency) : "—"}</p>
            </div>
            <button type="submit" disabled={submitDisabled} className={`${btnPrimary} flex-1`}>
              {submitLabel}
            </button>
          </div>
        </StickyActionBar>
      </form>

      {/* What goes with the order (Offers → Cross-sell, at checkout). */}
      {items.length > 0 && (
        <CrossSellStrip
          workspaceId={workspaceId}
          placement="checkout"
          productIds={cartProductIds(items, byVariant)}
        />
      )}
      </div>
    </main>
  );
}
