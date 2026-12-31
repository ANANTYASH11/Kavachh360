import type { HTMLAttributes } from "react";

type Surface = "dark" | "light";

export function Card({
  surface = "dark",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { surface?: Surface }) {
  return (
    <div
      className={`${
        surface === "light"
          ? "border border-slate-200 bg-white text-[#050a12]"
          : "border border-white/15 bg-[#0b1626] text-white"
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  surface = "dark",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { surface?: Surface }) {
  return (
    <div
      className={`px-5 py-4 border-b ${
        surface === "light" ? "border-slate-200" : "border-white/15"
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={`font-display text-xl font-bold tracking-tight ${className}`} {...props}>
      {children}
    </h2>
  );
}
