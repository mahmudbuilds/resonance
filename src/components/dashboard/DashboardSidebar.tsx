"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import {
  GearSixIcon,
  HeadphonesIcon,
  HouseSimpleIcon,
  type Icon,
  MicrophoneStageIcon,
  MoonIcon,
  SquaresFourIcon,
  SunIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "../../../convex/_generated/api";

export interface NavItem {
  title: string;
  shortTitle: string;
  url: string;
  icon: Icon;
}

export const STUDIO_NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    shortTitle: "Overview",
    url: "/app",
    icon: HouseSimpleIcon,
  },
  {
    title: "Text to Speech",
    shortTitle: "Speech",
    url: "/app/text-to-speech",
    icon: WaveformIcon,
  },
  {
    title: "Voice Library",
    shortTitle: "Voices",
    url: "/app/voices",
    icon: SquaresFourIcon,
  },
  {
    title: "Voice Cloning",
    shortTitle: "Cloning",
    url: "/app/voice-cloning",
    icon: MicrophoneStageIcon,
  },
  {
    title: "Settings",
    shortTitle: "Settings",
    url: "/app/settings",
    icon: GearSixIcon,
  },
  {
    title: "Support",
    shortTitle: "Support",
    url: "/app/support",
    icon: HeadphonesIcon,
  },
];

function formatCompactCount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

/** Mobile sheet sidebar content */
export function StudioSidebarContent({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user, isLoaded } = useUser();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const currentUser = useQuery(api.users.getCurrentUser);
  const generationCount = useQuery(api.voice.getNumberOfGenerations);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayName =
    user?.firstName ||
    user?.fullName ||
    currentUser?.name?.split(" ")[0] ||
    "Creator";
  const displayEmail =
    user?.primaryEmailAddress?.emailAddress || currentUser?.email || "";

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="flex h-full flex-col justify-between bg-card px-5 py-6 select-none">
      <div className="space-y-8">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-2 group"
        >
          <span className="size-8 rounded-[10px] bg-primary flex items-center justify-center shrink-0">
            <Image
              src="/logo.png"
              alt="Resonance"
              width={18}
              height={18}
              className="size-[18px] object-contain dark:invert"
            />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.03em] text-foreground">
            resonance
          </span>
        </Link>

        <nav aria-label="Studio Navigation" className="space-y-1">
          {STUDIO_NAV_ITEMS.map((item) => {
            const isActive =
              item.url === "/app"
                ? pathname === "/app"
                : pathname.startsWith(item.url);

            return (
              <Link
                key={item.url}
                href={item.url}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <item.icon
                  weight={isActive ? "fill" : "regular"}
                  className="size-[18px] shrink-0"
                />
                <span className="truncate">{item.title}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-border space-y-4">
        <div className="flex items-center gap-3 px-1">
          <div className="relative shrink-0">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-10 rounded-full ring-1 ring-border",
                },
              }}
              fallback={
                <Skeleton className="size-10 rounded-full bg-secondary" />
              }
            />
            {typeof generationCount === "number" && (
              <span
                title={`${generationCount} audio generations`}
                className="pointer-events-none absolute -top-1 -right-1.5 inline-flex min-w-5 h-4 items-center justify-center rounded-full bg-primary px-1 text-[9.5px] font-semibold tabular-nums text-primary-foreground"
              >
                {formatCompactCount(generationCount)}
              </span>
            )}
          </div>
          {!isLoaded ? (
            <div className="space-y-1.5 min-w-0 flex-1">
              <Skeleton className="h-3.5 w-20 rounded-full" />
              <Skeleton className="h-3 w-28 rounded-full" />
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-foreground truncate">
                {displayName}
              </div>
              {displayEmail && (
                <div className="text-xs text-muted-foreground truncate">
                  {displayEmail}
                </div>
              )}
            </div>
          )}
        </div>

        <fieldset
          aria-label="Theme"
          className="grid grid-cols-2 rounded-xl bg-secondary p-1 gap-1 border-0"
        >
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              mounted && !isDark
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SunIcon
              weight={!isDark ? "fill" : "regular"}
              className="size-3.5"
            />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              isDark
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MoonIcon
              weight={isDark ? "fill" : "regular"}
              className="size-3.5"
            />
            Dark
          </button>
        </fieldset>
      </div>
    </div>
  );
}

/** Desktop floating top pill navigation bar inspired by the airy editorial layout */
export default function DashboardSidebar() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const generationCount = useQuery(api.voice.getNumberOfGenerations);
  const currentUser = useQuery(api.users.getCurrentUser);

  return (
    <header className="hidden lg:flex sticky top-0 z-30 h-[76px] w-full items-center justify-between px-6 xl:px-10 bg-background/72 backdrop-blur-md">
      {/* Left: Brand Mark */}
      <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
        <span className="size-8 rounded-[10px] bg-primary flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105">
          <Image
            src="/logo.png"
            alt="Resonance"
            width={18}
            height={18}
            className="size-[18px] object-contain dark:invert"
          />
        </span>
        <span className="text-[17px] font-semibold tracking-[-0.03em] text-foreground whitespace-nowrap">
          resonance
        </span>
      </Link>

      {/* Center: Floating Pill Toolbar */}
      <nav
        aria-label="Studio Navigation"
        className="floating-pill-nav rounded-2xl p-1.5 flex items-center gap-1"
      >
        {STUDIO_NAV_ITEMS.map((item) => {
          const isActive =
            item.url === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.url);

          return (
            <Link
              key={item.url}
              href={item.url}
              className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                isActive
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="studio-top-nav-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 440, damping: 36 }
                  }
                  className="absolute inset-0 rounded-xl bg-primary shadow-xs"
                />
              )}
              <item.icon
                weight={isActive ? "fill" : "regular"}
                className="relative z-10 size-4 shrink-0"
              />
              <span className="relative z-10">{item.shortTitle}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right: Credits pill + Theme toggle + Account */}
      <div className="flex items-center gap-2.5 shrink-0">
        {currentUser !== undefined && (
          <Link
            href="/app/settings"
            title="Remaining credits"
            className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-card border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/20 transition-colors tabular-nums whitespace-nowrap"
          >
            <span className="text-foreground font-semibold">
              {formatCompactCount(currentUser?.credits ?? 0)}
            </span>
            <span>credits</span>
          </Link>
        )}

        <ModeToggle className="size-9 rounded-xl border border-border bg-card hover:bg-secondary text-foreground shadow-none" />

        <div
          className="relative flex items-center"
          title={
            typeof generationCount === "number"
              ? `${generationCount} renders generated`
              : "Account"
          }
        >
          <UserButton
            appearance={{
              elements: {
                avatarBox:
                  "size-9 rounded-xl ring-1 ring-border hover:ring-foreground/25 transition-all",
              },
            }}
            fallback={<Skeleton className="size-9 rounded-xl bg-secondary" />}
          />
        </div>
      </div>
    </header>
  );
}
