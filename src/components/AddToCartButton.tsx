"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart, type CartItem } from "@/context/CartContext";

export function AddToCartButton({
  item,
  className = "",
}: {
  item: Omit<CartItem, "quantity">;
  className?: string;
}) {
  const { items, addItem, updateQuantity } = useCart();
  const inCartQty = items.find((i) => i.slug === item.slug)?.quantity ?? 0;

  if (inCartQty > 0) {
    return (
      <div
        className={`inline-flex items-center justify-between border border-[#E0A526] bg-[#E0A526] text-[#050a12] text-xs font-bold ${className}`}
      >
        <button
          type="button"
          aria-label={`Decrease ${item.name} quantity`}
          onClick={() => updateQuantity(item.slug, inCartQty - 1)}
          className="px-3 py-2 hover:bg-black/10 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono px-2">{inCartQty} added</span>
        <button
          type="button"
          aria-label={`Add 1 more ${item.name}`}
          onClick={() => addItem(item, 1)}
          className="inline-flex items-center justify-center px-3 py-2 hover:bg-black/10 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => addItem(item, 1)}
      className={`inline-flex items-center justify-center gap-1.5 bg-[#E0A526] px-4 py-2 text-xs font-bold text-[#050a12] hover:brightness-95 cursor-pointer ${className}`}
    >
      <ShoppingCart className="h-3.5 w-3.5" />
      Add to Cart
    </button>
  );
}
