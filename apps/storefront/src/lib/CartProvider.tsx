"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useParams } from "next/navigation";
import { ApiError, parseMoney, type Cart, type ComboSelection, type CustomizationInput } from "@store-builder/api-client";
import { getVisitorId } from "@/lib/visitorId";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { track } from "@/lib/track";
import { contentIdOf } from "@/lib/contentId";
import { takeAddSource, takenAddSourceId } from "./addSource";

/**
 * Guest cart identity lives in localStorage, keyed per workspace so two store
 * tabs (or two workspaces of the same merchant) never share a token — a token
 * from one workspace resolves to nothing in another anyway.
 */
const TOKEN_KEY_PREFIX = "zimos_cart_token_";

function tokenKeyFor(workspaceId: string) {
  return `${TOKEN_KEY_PREFIX}${workspaceId}`;
}

function readStoredToken(workspaceId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(tokenKeyFor(workspaceId));
  } catch {
    return null;
  }
}

function writeStoredToken(workspaceId: string, token: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(tokenKeyFor(workspaceId), token);
  } catch {
    /* private mode / storage disabled — cart just won't survive a reload */
  }
}

function clearStoredToken(workspaceId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(tokenKeyFor(workspaceId));
  } catch {
    /* ignore */
  }
}

/** A whole combo on one cart line (lib/combos): the combo and the variant picked for each product that lets the shopper choose. */
export interface CartComboTarget {
  comboId: string;
  comboSelection: ComboSelection;
}

/** The same picks, whatever their order (the server keeps them in the combo's order). */
function sameSelection(a: ComboSelection | undefined, b: ComboSelection): boolean {
  const key = (list: ComboSelection) => list.map((s) => `${s.itemId}:${s.variantId}`).sort().join(",");
  return key(a ?? []) === key(b);
}

export interface CartContextValue {
  cart: Cart | null;
  isLoading: boolean;
  /** True while an `addItem` is on its way (the drawer starts reading the catalogue then). */
  isAdding: boolean;
  /** Sum of every line's quantity. */
  itemCount: number;
  /**
   * A variant, or a whole combo (`{ comboId, comboSelection }`, which takes no
   * offer, custom fields or menu options). `customizations` answers the
   * product's custom fields (photos by upload id).
   */
  addItem: (
    variantId: string | CartComboTarget,
    offerId?: string,
    quantity?: number,
    customizations?: CustomizationInput,
    /** Menu options picked; the server checks and prices them. */
    options?: import("@store-builder/api-client").MenuOptionsInput
  ) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  /** Drop the local cart + token, e.g. right after a successful checkout. */
  clearCart: () => void;
  /**
   * The cart sheet (components/cart/CartSheet). Its open/closed state
   * lives here — next to the one cart it shows — so "add to cart" anywhere in
   * the store can open it without a second context. Nothing about the cart's
   * contents is duplicated: the drawer reads `cart` like every other consumer.
   */
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  /**
   * What the open sheet shows (components/cart/CartSheet): the cart, or a
   * product page's quick order — that product, its totals and the quick order
   * form, which the page draws into the sheet (lib/cartSheet). openDrawer
   * shows the cart; openQuickOrder the quick order.
   */
  sheetView: "cart" | "quick";
  openQuickOrder: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart() must be used inside <CartProvider>");
  return ctx;
}

/** The cart where there is one, else null: for a part that can also be drawn outside a store page (a page rendered on its own). */
export function useOptionalCart(): CartContextValue | null {
  return useContext(CartContext);
}

export function CartProvider({ children }: { children: ReactNode }) {
  // The provider lives in the root layout, so it renders on every route. It only
  // does anything on `/store/[workspaceId]/...`, where this param is filled in.
  const params = useParams();
  const workspaceId =
    typeof params.workspaceId === "string" ? params.workspaceId : undefined;

  const [client] = useState(() => createStorefrontApiClient());
  const [cart, setCart] = useState<Cart | null>(null);
  // Loading from the first paint of a store page: until the cart answers, no page may call it empty.
  const [isLoading, setIsLoading] = useState(Boolean(workspaceId));
  const [adding, setAdding] = useState(0);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [sheetView, setSheetView] = useState<"cart" | "quick">("cart");
  const openDrawer = useCallback(() => {
    setSheetView("cart");
    setDrawerOpen(true);
  }, []);
  const openQuickOrder = useCallback(() => {
    setSheetView("quick");
    setDrawerOpen(true);
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // Every answer about the cart is the whole cart as the server had it. Two
  // changes at once (a quantity here, a removal there) may answer in the other
  // order, so each question takes a number and the cart remembers the newest
  // one it shows: `applied`.
  const asked = useRef(0);
  const applied = useRef(0);

  // Ask for the saved cart, once per workspace. A visitor without one has an
  // empty cart and nothing is asked: the first add makes it (ensureToken), so a
  // visit that buys nothing leaves no cart behind.
  // (Nothing to do off the storefront routes, where there's no workspace.)
  useEffect(() => {
    if (!workspaceId) return;

    let cancelled = false;
    const saved = readStoredToken(workspaceId);
    const turn = ++asked.current;
    const show = (next: Cart | null) => {
      if (cancelled || turn < applied.current) return;
      applied.current = turn;
      setCart(next);
    };

    async function resolveCart(id: string) {
      setIsLoading(true);
      try {
        show(saved ? await client.getCart(id, saved) : null);
      } catch (err) {
        // An ended cart (ordered, or gone) is forgotten; the next add makes a new one.
        if (err instanceof ApiError && err.status === 404 && readStoredToken(id) === saved) clearStoredToken(id);
        show(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    resolveCart(workspaceId);
    return () => {
      cancelled = true;
    };
  }, [workspaceId, client]);

  /** Guarantee a usable cart token before a mutation, creating the cart lazily: one cart, however many adds ask at once. */
  const creating = useRef<{ workspaceId: string; token: Promise<string> } | null>(null);
  const ensureToken = useCallback(async (): Promise<string> => {
    if (!workspaceId) throw new Error("No storefront workspace in scope");
    const saved = readStoredToken(workspaceId);
    if (saved) return saved;
    if (creating.current?.workspaceId === workspaceId) return creating.current.token;
    const token = client.getOrCreateCart(workspaceId).then((created) => {
      writeStoredToken(workspaceId, created.guestToken);
      return created.guestToken;
    });
    const entry = { workspaceId, token };
    creating.current = entry;
    try {
      return await token;
    } finally {
      if (creating.current === entry) creating.current = null;
    }
  }, [workspaceId, client]);

  const refreshCart = useCallback(async () => {
    if (!workspaceId) return;
    const turn = ++asked.current;
    const show = (next: Cart | null) => {
      if (turn < applied.current) return;
      applied.current = turn;
      setCart(next);
    };
    const token = readStoredToken(workspaceId);
    if (!token) {
      show(null);
      return;
    }
    try {
      show(await client.getCart(workspaceId, token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        clearStoredToken(workspaceId);
        show(null);
        return;
      }
      throw err;
    }
  }, [workspaceId, client]);

  /**
   * Show what a change answered. One that comes back after a later change's
   * answer may be missing that change, and that one missing this: the cart is
   * asked once more, and says both.
   */
  const applyChange = useCallback(
    async (change: () => Promise<Cart>): Promise<Cart> => {
      const turn = ++asked.current;
      const next = await change();
      // An add to an ended cart is answered with a new one: from here on that is the cart.
      if (workspaceId && next.guestToken && next.guestToken !== readStoredToken(workspaceId)) writeStoredToken(workspaceId, next.guestToken);
      if (turn < applied.current) {
        await refreshCart().catch(() => {});
        return next;
      }
      applied.current = turn;
      setCart(next);
      return next;
    },
    [workspaceId, refreshCart]
  );

  const addItem = useCallback(
    async (target: string | CartComboTarget, offerId?: string, quantity = 1, customizations?: CustomizationInput, options?: import("@store-builder/api-client").MenuOptionsInput) => {
      if (!workspaceId) return;
      const combo = typeof target === "string" ? null : target;
      const variantId = typeof target === "string" ? target : "";
      setAdding((n) => n + 1);
      let next: Cart;
      try {
        const token = await ensureToken();
        next = await applyChange(() =>
          client.addCartItem(
            workspaceId,
            token,
            // A combo is one line the server prices as a combo; it names no variant of its own.
            combo
              ? { comboId: combo.comboId, comboSelection: combo.comboSelection, quantity }
              : { variantId, offerId, quantity, ...(customizations ? { customizations } : {}), ...(options && options.length ? { options } : {}) },
            // The visitor owns any photo among the answers.
            { visitorId: getVisitorId(workspaceId) }
          )
        );
      } finally {
        setAdding((n) => n - 1);
      }
      // AddToCart for the store's own analytics: the line just added, valued at
      // its unit price × the quantity added (not the whole line, which may have
      // held the variant already).
      try {
        const line = combo
          ? (next.items.find((l) => l.comboId === combo.comboId && sameSelection(l.comboSelection, combo.comboSelection)) ??
            next.items.find((l) => l.comboId === combo.comboId))
          : next.items.find((l) => l.variantId === variantId && (l.offerId ?? undefined) === offerId && !l.comboId);
        const unit = line ? parseMoney(line.unitPriceSnapshot) : 0;
        track("AddToCart", {
          contentIds: [contentIdOf(line?.variant) ?? (combo ? combo.comboId : variantId)],
          valueMinor: Math.round(unit * quantity),
          currency: next.currency,
          numItems: quantity,
          source: takeAddSource(),
          sourceId: takenAddSourceId(),
        });
      } catch {
        /* tracking never breaks the cart */
      }
    },
    [workspaceId, client, ensureToken, applyChange]
  );

  const updateItem = useCallback(
    async (itemId: string, quantity: number) => {
      if (!workspaceId) return;
      const token = readStoredToken(workspaceId);
      if (!token) return;
      await applyChange(() => client.updateCartItem(workspaceId, token, itemId, quantity));
    },
    [workspaceId, client, applyChange]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!workspaceId) return;
      const token = readStoredToken(workspaceId);
      if (!token) return;
      await applyChange(() => client.removeCartItem(workspaceId, token, itemId));
    },
    [workspaceId, client, applyChange]
  );

  const clearCart = useCallback(() => {
    if (workspaceId) clearStoredToken(workspaceId);
    // Whatever is still on its way was asked before the order.
    applied.current = ++asked.current;
    setCart(null);
  }, [workspaceId]);

  const itemCount = useMemo(
    () => (cart?.items ?? []).reduce((sum, line) => sum + line.quantity, 0),
    [cart]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      isLoading,
      isAdding: adding > 0,
      itemCount,
      addItem,
      updateItem,
      removeItem,
      refreshCart,
      clearCart,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      sheetView,
      openQuickOrder,
    }),
    [cart, isLoading, adding, itemCount, addItem, updateItem, removeItem, refreshCart, clearCart, isDrawerOpen, openDrawer, closeDrawer, sheetView, openQuickOrder]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
