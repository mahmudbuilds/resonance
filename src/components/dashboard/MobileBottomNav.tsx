"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STUDIO_NAV_ITEMS } from "@/components/dashboard/DashboardSidebar";
import { cn } from "@/lib/utils";

const MOBILE_NAV_URLS = new Set([
  "/app",
  "/app/text-to-speech",
  "/app/voices",
  "/app/voice-cloning",
  "/app/settings",
]);

const MOBILE_NAV_ITEMS = STUDIO_NAV_ITEMS.filter((item) =>
  MOBILE_NAV_URLS.has(item.url),
);

export default function MobileBottomNav() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  return (
    <nav
      aria-label="Mobile studio navigation"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 pointer-events-none px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto mx-auto max-w-md floating-pill-nav rounded-2xl p-1.5">
        <ul className="grid grid-cols-5 items-center gap-0.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive =
              item.url === "/app"
                ? pathname === "/app"
                : pathname === item.url || pathname.startsWith(`${item.url}/`);
            const Icon = item.icon;

            return (
              <li key={item.url} className="min-w-0">
                <Link
                  href={item.url}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 px-1 transition-colors duration-200 select-none active:scale-[0.96]",
                    isActive
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-bottom-nav-active"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-xl bg-primary shadow-[0_6px_16px_-6px_rgba(23,26,29,0.45)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.65)]"
                    />
                  )}
                  <Icon
                    weight={isActive ? "fill" : "regular"}
                    className="relative z-10 size-[19px] shrink-0"
                  />
                  <span className="relative z-10 text-[10px] font-medium leading-none tracking-[-0.01em] truncate max-w-full">
                    {item.shortTitle}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
