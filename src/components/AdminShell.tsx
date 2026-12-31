import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  ClipboardList,
  FileText,
  HardDrive,
  LayoutDashboard,
  PackagePlus,
  Users,
  Wrench,
} from "lucide-react";
import { Role } from "@/generated/prisma/client";
import { BrandLogo } from "@/components/BrandLogo";
import { LogoutButton } from "@/components/LogoutButton";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: ClipboardList },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/customers", label: "Customers & Sites", icon: Users },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/inventory", label: "Inventory", icon: HardDrive },
  { href: "/admin/services", label: "Services (Dynamic)", icon: PackagePlus },
  { href: "/admin/visits", label: "Tech Visits", icon: Wrench },
  { href: "/admin/invoices", label: "Invoices & Deposits", icon: FileText },
  { href: "/admin/incidents", label: "Damage & Theft", icon: AlertTriangle },
  { href: "/admin/reports", label: "Reports & CSV", icon: BarChart3 },
  { href: "/admin/audit-log", label: "Audit Log", icon: Activity },
];

export function AdminShell({
  user,
  activePath,
  children,
}: {
  user: { name: string; email: string; role: Role };
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-[#050a12] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/15 bg-[#050a12] text-white">
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo className="h-6 w-6 shrink-0" />
            <span className="font-bold tracking-tight text-sm">KAVACHH360 OPS</span>
          </Link>
          <span className="border border-[#E0A526]/40 bg-[#0b1626] px-2 py-0.5 font-mono text-[10px] text-[#E0A526]">
            {user.role}
          </span>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible p-2 lg:p-3 gap-1">
          {ADMIN_NAV.map((item) => {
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
          <p className="text-xs font-semibold text-white truncate">{user.name}</p>
          <p className="font-mono text-[11px] text-white/60 truncate">{user.email}</p>
          <div className="mt-3">
            <LogoutButton className="w-full justify-center text-xs" />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 lg:hidden">
          <span className="text-xs font-medium text-slate-600">
            {user.name} ({user.role})
          </span>
          <LogoutButton className="text-xs" />
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
