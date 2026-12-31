"use client";

import { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  serviceId: string;
  slug: string;
  name: string;
  category: string;
  baseMonthlyRate: number;
  setupFee: number;
  depositAmount?: number;
  durationMonths?: number;
  durationDiscountPct?: number;
  unitLabel: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  startDate: string;
  endDate: string;
  location: string;
  couponCode: string;
  couponDiscount: number;
}

interface CartContextValue extends CartState {
  isOpen: boolean;
  lastAddedMessage: string | null;
  dismissToast: () => void;
  totalItems: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    item: Omit<CartItem, "quantity">,
    qty?: number,
    dates?: { startDate: string; endDate: string }
  ) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  setDates: (startDate: string, endDate: string) => void;
  setLocation: (location: string) => void;
  setCoupon: (code: string, discountAmount: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "kavachh360_cart_v1";

function defaultDates() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const nextMonth = new Date(tomorrow.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    startDate: tomorrow.toISOString().slice(0, 10),
    endDate: nextMonth.toISOString().slice(0, 10),
  };
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const defaults = defaultDates();
  const [state, setState] = useState<CartState>({
    items: [],
    startDate: defaults.startDate,
    endDate: defaults.endDate,
    location: "",
    couponCode: "",
    couponDiscount: 0,
  });
  const [isOpen, setIsOpen] = useState(false);
  const [lastAddedMessage, setLastAddedMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CartState>;
        setState((prev) => ({
          ...prev,
          items: Array.isArray(parsed.items) ? parsed.items : [],
          startDate: parsed.startDate || prev.startDate,
          endDate: parsed.endDate || prev.endDate,
          location: parsed.location || "",
          couponCode: parsed.couponCode || "",
          couponDiscount: typeof parsed.couponDiscount === "number" ? parsed.couponDiscount : 0,
        }));
      }
    } catch {
      // ignore invalid storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota
    }
  }, [state, hydrated]);

  function addItem(
    item: Omit<CartItem, "quantity">,
    qty = 1,
    dates?: { startDate: string; endDate: string }
  ) {
    setState((prev) => {
      const existing = prev.items.find((i) => i.slug === item.slug);
      const items = existing
        ? prev.items.map((i) =>
            i.slug === item.slug
              ? { ...i, ...item, quantity: i.quantity + qty }
              : i
          )
        : [...prev.items, { ...item, quantity: qty }];
      return {
        ...prev,
        items,
        ...(dates ? { startDate: dates.startDate, endDate: dates.endDate } : {}),
      };
    });
    setLastAddedMessage(`Added ${qty}× ${item.name} to rental cart`);
    window.setTimeout(() => {
      setLastAddedMessage((curr) =>
        curr === `Added ${qty}× ${item.name} to rental cart` ? null : curr
      );
    }, 3500);
  }

  function updateQuantity(slug: string, quantity: number) {
    if (quantity <= 0) {
      removeItem(slug);
      return;
    }
    setState((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.slug === slug ? { ...i, quantity } : i)),
    }));
  }

  function removeItem(slug: string) {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.slug !== slug),
    }));
  }

  function setDates(startDate: string, endDate: string) {
    setState((prev) => ({ ...prev, startDate, endDate }));
  }

  function setLocation(location: string) {
    setState((prev) => ({ ...prev, location }));
  }

  function setCoupon(couponCode: string, couponDiscount: number) {
    setState((prev) => ({ ...prev, couponCode, couponDiscount }));
  }

  function clearCart() {
    const d = defaultDates();
    setState({
      items: [],
      startDate: d.startDate,
      endDate: d.endDate,
      location: "",
      couponCode: "",
      couponDiscount: 0,
    });
  }

  const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        ...state,
        isOpen,
        lastAddedMessage,
        dismissToast: () => setLastAddedMessage(null),
        totalItems,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        setDates,
        setLocation,
        setCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
