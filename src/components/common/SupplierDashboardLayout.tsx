"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Calendar, BookOpen, BarChart3, User, LogOut, DollarSign, Receipt, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/supplier/dashboard", label: "ראשי", icon: LayoutDashboard, mobile: true },
  { href: "/supplier/bookings", label: "פגישות", icon: BookOpen, mobile: true },
  { href: "/supplier/calendar", label: "לוח זמנים", icon: Calendar, mobile: true },
  // Analytics is reachable from the dashboard teaser; keep the mobile bar at 5 tabs.
  { href: "/supplier/analytics", label: "אנליטיקה", icon: BarChart3, mobile: false },
  { href: "/supplier/finances", label: "כספים", icon: DollarSign, mobile: true },
  { href: "/supplier/deals", label: "עסקאות", icon: Receipt, mobile: false },
  { href: "/supplier/profile", label: "פרופיל", icon: User, mobile: true },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((i) => i.mobile);

interface SupplierDashboardLayoutProps {
  children: React.ReactNode;
}

export default function SupplierDashboardLayout({
  children,
}: SupplierDashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [supplierInitial, setSupplierInitial] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auth/me").then((r) => setIsAdmin(r.ok)).catch(() => {});
    fetch("/api/supplier/auth/me")
      .then((r) => r.json())
      .then((json) => {
        const name: string | undefined = json?.supplier?.name;
        if (name) setSupplierInitial(name.trim().charAt(0));
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/supplier/auth/logout", { method: "POST" });
    router.push("/supplier/login");
  };

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="hidden sm:block w-56 shrink-0">
            <div className="sticky top-24 rounded-2xl border border-border bg-white p-3">
              <div className="mb-3 border-b border-border px-2 pb-4 pt-1">
                <div className="font-display mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-wash text-xl font-bold text-primary-strong">
                  {supplierInitial || "ס"}
                </div>
                <h2 className="text-lg font-bold leading-tight text-text-main">פאנל הספקים</h2>
                <p className="text-xs text-text-muted">ניהול העסק שלכם</p>
                {isAdmin && (
                  <Link href="/admin" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary-strong underline">
                    <Shield className="h-3.5 w-3.5" /> פאנל ניהול
                  </Link>
                )}
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "pressable flex h-11 items-center gap-3 rounded-xl px-3 text-sm",
                        isActive
                          ? "bg-primary-wash font-bold text-primary-dark"
                          : "font-medium text-text-muted hover:bg-surface hover:text-text-main"
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={isActive ? 2.25 : 1.75} />
                      {label}
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-text-muted hover:bg-danger-light hover:text-danger"
                >
                  <LogOut className="h-4 w-4" />
                  התנתקות
                </button>
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0 pb-6 sm:pb-0">
            {children}
          </main>
        </div>
      </div>
      <nav aria-label="ניווט ספקים" className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/70 bg-white/92 backdrop-blur-md">
        <div className="grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
          {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href === "/supplier/dashboard" && pathname === "/supplier/analytics");
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "pressable relative flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 px-1",
                  isActive ? "text-primary-strong" : "text-text-muted"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-0 h-0.5 w-8 rounded-full bg-primary-strong transition-opacity duration-200",
                    isActive ? "opacity-100" : "opacity-0"
                  )}
                />
                <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className={cn("max-w-full truncate text-[11px]", isActive ? "font-bold" : "font-medium")}>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
