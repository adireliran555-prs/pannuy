"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Heart, User, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/plan", label: "התוכנית שלי", icon: ClipboardList },
  { href: "/dashboard/meetings", label: "פגישות", icon: Calendar },
  { href: "/dashboard/saved", label: "שמורים", icon: Heart },
  { href: "/dashboard/profile", label: "הפרופיל שלי", icon: User },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex gap-8">
          {/* Sidebar — desktop only */}
          <aside className="hidden sm:block w-56 flex-shrink-0">
            <div className="sticky top-24">
              <div className="mb-5 border-b border-border-strong/70 pb-4">
                <h2 className="text-xl font-bold text-text-main">האזור שלי</h2>
                <p className="mt-0.5 text-sm text-text-muted">נהלו את האירוע שלכם</p>
              </div>
              <nav aria-label="האזור שלי" className="space-y-1">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "pressable flex min-h-11 items-center gap-3 rounded-full px-4 text-sm",
                        isActive
                          ? "bg-ink font-bold text-white"
                          : "font-medium text-text-muted hover:bg-primary-wash hover:text-text-main"
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={isActive ? 2.25 : 1.75} />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <main className="min-w-0 flex-1 pb-24 sm:pb-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
