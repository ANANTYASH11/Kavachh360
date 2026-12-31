import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type Surface = "dark" | "light";

function fieldClasses(surface: Surface) {
  return surface === "light"
    ? "w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#050a12] placeholder:text-slate-400 focus:border-[#0f2a47] focus:outline-none"
    : "w-full border border-white/20 bg-[#050a12] px-3.5 py-2.5 text-sm text-white placeholder:text-white/45 focus:border-[#E0A526] focus:outline-none";
}

export function Label({
  surface = "dark",
  className = "",
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { surface?: Surface }) {
  return (
    <label
      className={`block text-xs font-semibold uppercase tracking-wide mb-1.5 ${
        surface === "light" ? "text-slate-700" : "text-white/80"
      } ${className}`}
      {...props}
    >
      {children}
    </label>
  );
}

export function Input({
  surface = "dark",
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { surface?: Surface }) {
  return <input className={`${fieldClasses(surface)} ${className}`} {...props} />;
}

export function Select({
  surface = "dark",
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { surface?: Surface }) {
  return <select className={`${fieldClasses(surface)} ${className}`} {...props} />;
}

export function Textarea({
  surface = "dark",
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { surface?: Surface }) {
  return (
    <textarea className={`${fieldClasses(surface)} ${className}`} {...props} />
  );
}
