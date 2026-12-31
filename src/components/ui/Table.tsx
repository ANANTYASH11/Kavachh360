import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

type Surface = "dark" | "light";

export function Table({
  surface = "dark",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLTableElement> & { surface?: Surface }) {
  return (
    <div
      className={`w-full overflow-x-auto border ${
        surface === "light"
          ? "border-slate-200 bg-white"
          : "border-white/15 bg-[#0b1626]"
      }`}
    >
      <table
        className={`w-full text-left text-sm border-collapse ${
          surface === "light" ? "text-[#050a12]" : "text-white"
        } ${className}`}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

export function Th({
  surface = "dark",
  className = "",
  children,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { surface?: Surface }) {
  return (
    <th
      className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide border-b ${
        surface === "light"
          ? "bg-[#050a12] text-[#E0A526] border-slate-200"
          : "bg-[#0f2a47] text-[#E0A526] border-white/15"
      } ${className}`}
      {...props}
    >
      {children}
    </th>
  );
}

export function Td({
  surface = "dark",
  className = "",
  children,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & { surface?: Surface }) {
  return (
    <td
      className={`px-4 py-3 border-b ${
        surface === "light" ? "border-slate-200" : "border-white/10"
      } ${className}`}
      {...props}
    >
      {children}
    </td>
  );
}
