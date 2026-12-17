"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Search, Heart, Calendar, User, Camera, ClipboardList, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";
import TopEventsLogo from "@/components/common/TopEventsLogo";

const MOBILE_NAV = [
  { href: "/plan", label: "התוכנית", icon: ClipboardList },
  { href: "/search", label: "גלו", icon: Search },
  { href: "/dashboard/saved", label: "שמורים", icon: Heart },
  { href: "/dashboard/meetings", label: "פגישות", icon: Calendar },
  { href: "/dashboard/profile", label: "פרופיל", icon: User },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    // Admin button only when the admin cookie belongs to the logged-in customer.
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/auth/me").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([me, admin]) => {
      const loggedIn = me?.success === true;
      setIsLoggedIn(loggedIn);
      setAuthChecked(true);
      const userPhone: string | undefined = me?.user?.phone ?? me?.data?.phone;
      setIsAdmin(loggedIn && !!admin?.admin?.phone && admin.admin.phone === userPhone);
    });
  }, []);

  const isOnboarding =
    pathname.startsWith("/start") || pathname.startsWith("/supplier/join");

  if (isOnboarding) return null;

  return (
    <>
      {/* Desktop Top Navbar */}
      <header className="hidden sm:block sticky top-0 z-40 border-b border-border/70 bg-surface/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo + nav — right side in RTL */}
          <div className="flex items-center gap-8">
            <TopEventsLogo href="/" size="md" />
            <nav className="flex items-center gap-6">
              <Link
                href="/search"
                className={cn(
                  "link-draw py-1 text-sm font-semibold",
                  pathname === "/search"
                    ? "text-primary-strong"
                    : "text-text-muted hover:text-text-main"
                )}
              >
                גלו ספקים
              </Link>
              {isLoggedIn && (
                <>
                  <Link
                    href="/plan"
                    className={cn(
                      "link-draw py-1 text-sm font-semibold",
                      pathname.startsWith("/plan")
                        ? "text-primary-strong"
                        : "text-text-muted hover:text-text-main"
                    )}
                  >
                    התוכנית שלי
                  </Link>
                  <Link
                    href="/dashboard/meetings"
                    className={cn(
                      "link-draw py-1 text-sm font-semibold",
                      pathname.startsWith("/dashboard/meetings")
                        ? "text-primary-strong"
                        : "text-text-muted hover:text-text-main"
                    )}
                  >
                    הפגישות שלי
                  </Link>
                </>
              )}
            </nav>
          </div>

          {/* Account — left side (top-left) in RTL */}
          <div className="flex items-center gap-3">
            {isAdmin && isLoggedIn && (
              <Link href="/admin">
                <Button size="sm" variant="secondary" leftIcon={<Shield className="h-4 w-4" />}>
                  ניהול
                </Button>
              </Link>
            )}
            {isLoggedIn ? (
              <Link href="/dashboard/profile">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<User className="h-4 w-4" />}
                >
                  הפרופיל שלי
                </Button>
              </Link>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => { window.location.href = "/start"; }}
                >
                  כניסה
                </Button>
                <Button
                  size="sm"
                  onClick={() => { window.location.href = "/start"; }}
                >
                  הרשמה
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile, signed out: the tab bar leads only to account pages, so it
          stays hidden; the home page gets a plain sign-in link instead. */}
      {authChecked && !isLoggedIn && pathname === "/" && (
        <Link
          href="/start"
          className="pressable absolute end-5 top-7 z-30 inline-flex h-11 items-center rounded-full border border-border-strong bg-white/80 px-5 text-sm font-semibold text-primary-strong backdrop-blur-sm sm:hidden"
        >
          כניסה
        </Link>
      )}

      {/* Mobile Bottom Navbar — signed-in customers only */}
      {isLoggedIn && (
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/70 bg-white/92 backdrop-blur-md safe-area-pb">
        <div className="flex items-center justify-around h-16">
          {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "pressable relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2",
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
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className={cn("text-[11px]", isActive ? "font-bold" : "font-medium")}>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      )}

      {/* Supplier mobile nav */}
    </>
  );
}

export function SupplierNavbar() {
  const pathname = usePathname();

  // Dashboard routes render their own chrome via SupplierDashboardLayout
  // (sidebar + mobile bottom nav), so avoid stacking a second navbar there.
  const usesDashboardLayout = [
    "/supplier/dashboard",
    "/supplier/bookings",
    "/supplier/calendar",
    "/supplier/analytics",
    "/supplier/finances",
    "/supplier/deals",
    "/supplier/profile",
  ].some((p) => pathname.startsWith(p));
  if (usesDashboardLayout) return null;

  // Sign-up and login are focused flows: no navigation chrome.
  if (pathname.startsWith("/supplier/join") || pathname.startsWith("/supplier/login")) {
    return null;
  }

  // The public landing page gets a public header, not the supplier panel nav.
  if (pathname.startsWith("/for-suppliers")) {
    return (
      <header className="sticky top-0 z-40 border-b border-border/70 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
          <TopEventsLogo href="/" size="md" />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/supplier/login"
              className="pressable inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-text-main hover:bg-primary-wash"
            >
              כניסת ספקים
            </Link>
            <Link
              href="/supplier/join"
              className="pressable inline-flex h-11 items-center rounded-full bg-primary-strong px-5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              הצטרפו
            </Link>
          </div>
        </div>
      </header>
    );
  }

  const SUPPLIER_MOBILE_NAV = [
    { href: "/supplier/dashboard", label: "ראשי", icon: Camera },
    { href: "/supplier/bookings", label: "הזמנות", icon: ClipboardList },
    { href: "/supplier/calendar", label: "יומן", icon: Calendar },
    { href: "/supplier/profile", label: "פרופיל", icon: User },
  ];

  return (
    <>
      {/* Desktop Supplier Top Navbar */}
      <header className="hidden sm:block sticky top-0 z-40 border-b border-border/70 bg-surface/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <TopEventsLogo href="/supplier/dashboard" size="md" />
            <nav className="flex items-center gap-6">
              {[
                { href: "/supplier/dashboard", label: "ראשי" },
                { href: "/supplier/bookings", label: "הזמנות" },
                { href: "/supplier/calendar", label: "יומן" },
                { href: "/supplier/analytics", label: "סטטיסטיקות" },
                { href: "/supplier/profile", label: "פרופיל" },
              ].map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "link-draw py-1 text-sm font-semibold",
                    pathname === href
                      ? "text-primary-strong"
                      : "text-text-muted hover:text-text-main"
                  )}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="text-sm font-semibold text-text-muted">
            פאנל ספקים
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navbar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/70 bg-white/92 backdrop-blur-md safe-area-pb">
        <div className="flex items-center justify-around h-16">
          {SUPPLIER_MOBILE_NAV.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "pressable relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2",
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
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className={cn("text-[11px]", isActive ? "font-bold" : "font-medium")}>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
