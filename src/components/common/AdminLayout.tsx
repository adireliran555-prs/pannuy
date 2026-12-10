"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";
import {
  Receipt,
  LayoutDashboard,
  Users,
  Briefcase,
  CalendarCheck,
  Activity,
  Star,
  LogOut,
  Shield,
  Globe,
  Store,
  ExternalLink,
  Wallet,
  Target, Handshake, FileSearch } from "lucide-react";
import { cn } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/branding";

const NAV = [
  { href: "/admin", label: "סקירה כללית", icon: LayoutDashboard, exact: true },
  { href: "/admin/suppliers", label: "ספקים", icon: Briefcase },
  { href: "/admin/customers", label: "לקוחות", icon: Users },
  { href: "/admin/meetings", label: "פגישות", icon: CalendarCheck },
  { href: "/admin/referrals", label: "הפניות", icon: Target },
  { href: "/admin/agents", label: "סוכנים", icon: Handshake },
  { href: "/admin/deals", label: "עסקאות", icon: Receipt },
  { href: "/admin/reviews", label: "ביקורות", icon: Star },
  { href: "/admin/payouts", label: "משיכות", icon: Wallet },
  { href: "/admin/activity", label: "פעילות", icon: Activity },
  { href: "/admin/evidence", label: "ראיות", icon: FileSearch },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-e border-border bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-border px-5 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-primary">
            <Shield className="h-[18px] w-[18px]" />
          </span>
          <div className="leading-tight">
            <div className="font-display text-lg font-bold text-text-main">פאנל ניהול</div>
            <div className="text-xs text-text-muted" dir="ltr">{BRAND_NAME}</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="ניווט ניהול">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pressable flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold",
                  active
                    ? "bg-primary-wash text-primary-dark"
                    : "text-text-muted hover:bg-surface hover:text-text-main"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            );
          })}

          <div className="mt-4 border-t border-border pt-4">
            <p className="mb-1 px-3 text-xs font-semibold text-text-muted">פלטפורמות</p>
            <Link
              href="/"
              target="_blank"
              className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 text-sm font-semibold text-text-muted hover:bg-surface hover:text-text-main"
            >
              <span className="flex items-center gap-3">
                <Globe className="h-4 w-4" strokeWidth={1.75} />
                אתר ראשי (לקוחות)
              </span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </Link>
            <Link
              href="/supplier/login"
              target="_blank"
              className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 text-sm font-semibold text-text-muted hover:bg-surface hover:text-text-main"
            >
              <span className="flex items-center gap-3">
                <Store className="h-4 w-4" strokeWidth={1.75} />
                פאנל ספקים
              </span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </Link>
            <p className="px-3 pt-2 text-xs leading-relaxed text-text-muted">
              לכניסה כלקוח/ספק ספציפי, לחצו על &quot;צפו כ…&quot; בטבלאות.
            </p>
          </div>
        </nav>
        <button
          onClick={logout}
          className="mx-3 mb-4 flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-text-muted hover:bg-danger-light hover:text-danger"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          יציאה
        </button>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 border-b border-border bg-white/95 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-primary">
              <Shield className="h-3.5 w-3.5" />
            </span>
            <span className="font-display text-base font-bold">פאנל ניהול</span>
          </div>
          <button
            onClick={logout}
            className="-me-2 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-text-muted hover:text-danger"
          >
            <LogOut className="h-4 w-4" />
            יציאה
          </button>
        </div>
        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2.5" aria-label="ניווט ניהול">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pressable flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold",
                  active
                    ? "bg-ink text-white"
                    : "border border-border bg-white text-text-muted hover:text-text-main"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Content */}
      <main className="min-w-0 flex-1 px-4 pb-16 pt-32 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
