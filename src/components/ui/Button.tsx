import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "outline" | "lightOutline" | "danger";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "border-2 border-[#E0A526] bg-[#E0A526] text-[#050a12] hover:brightness-95 font-semibold",
  secondary:
    "border-2 border-[#E0A526] bg-transparent text-[#E0A526] hover:bg-[#E0A526]/10 font-semibold",
  outline:
    "border-2 border-white/30 bg-transparent text-white hover:border-[#E0A526] hover:text-[#E0A526] font-semibold",
  lightOutline:
    "border border-slate-300 bg-white text-[#050a12] hover:border-[#050a12] font-semibold",
  danger:
    "border-2 border-red-500 bg-red-600 text-white hover:bg-red-700 font-semibold",
};

const BASE =
  "inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

export function LinkButton({
  href,
  variant = "primary",
  className = "",
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: Variant;
}) {
  return (
    <Link
      href={href}
      className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
