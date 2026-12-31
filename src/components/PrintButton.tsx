"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-[#0F2A47] px-4 py-2 text-xs font-bold text-white hover:brightness-95 cursor-pointer"
    >
      Print / Save PDF
    </button>
  );
}
