import Link from "next/link";
import {
  CalendarCheck,
  Camera,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  Receipt,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LogoutButton } from "@/components/LogoutButton";

const PORTAL_NAV = [
  { href: "/portal", label: "Overview", icon: LayoutDashboard },
  { href: "/portal/quotes", label: "Quotes", icon: FileText },
  { href: "/portal/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/portal/equipment", label: "Rented Equipment", icon: Camera },
  { href: "/portal/invoices", label: "Invoices & Deposits", icon: Receipt },
  { href: "/portal/support", label: "Support Tickets", icon: LifeBuoy },
];

export function PortalShell({
  user,
  activePath,
  children,
}: {
  user: {
    name: string;
    email: string;
    customerProfile?: { companyName: string } | null;
  };
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-[#050a12] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/15 bg-[#050a12] text-white">
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo className="h-6 w-6 shrink-0" />
            <span className="font-bold tracking-tight text-sm">CUSTOMER PORTAL</span>
          </Link>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible p-2 lg:p-3 gap-1">
          {PORTAL_NAV.map((item) => {
            const active = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 whitespace-nowrap px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#E0A526] text-[#050a12]"
                    : "text-white/80 hover:bg-[#0b1626] hover:text-[#E0A526]"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-white/15 p-4 mt-4">
          <p className="text-xs font-semibold text-white truncate">
            {user.customerProfile?.companyName ?? user.name}
          </p>
          <p className="font-mono text-[11px] text-white/60 truncate">{user.email}</p>
          <div className="mt-3">
            <LogoutButton className="w-full justify-center text-xs" />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 lg:hidden">
          <span className="text-xs font-medium text-slate-600">
            {user.customerProfile?.companyName ?? user.name}
          </span>
          <LogoutButton className="text-xs" />
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
