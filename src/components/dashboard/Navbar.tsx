"use client";

import { UserButton } from "@clerk/nextjs";
import { CoinsIcon, HeadphonesIcon } from "@phosphor-icons/react";
import { useQuery } from "convex/react";
import Image from "next/image";
import Link from "next/link";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";

export default function Navbar() {
  const currentUser = useQuery(api.users.getCurrentUser);

  return (
    <header className="lg:hidden sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-3 bg-background/85 backdrop-blur-xl px-4 border-b border-border/70">
      <Link href="/app" className="flex items-center gap-2.5 min-w-0 shrink-0">
        <span className="size-8 rounded-[10px] bg-primary flex items-center justify-center shrink-0 shadow-xs">
          <Image
            src="/logo.png"
            alt="Resonance"
            width={20}
            height={20}
            className="size-5 object-contain invert dark:invert-0"
          />
        </span>
        <span className="text-[16px] font-semibold tracking-[-0.03em] text-foreground truncate">
          resonance
        </span>
      </Link>

      <div className="flex items-center gap-1.5 shrink-0">
        {currentUser !== undefined && (
          <Link
            href="/app/settings"
            title={`${(currentUser?.credits ?? 0).toLocaleString()} credits remaining`}
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-card border border-border px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors tabular-nums whitespace-nowrap"
          >
            <CoinsIcon weight="regular" className="size-3.5 shrink-0" />
            <span className="font-semibold text-foreground">
              {formatCompactNumber(currentUser?.credits ?? 0)}
            </span>
          </Link>
        )}

        <Link
          href="/app/support"
          aria-label="Support"
          className="flex size-8 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <HeadphonesIcon weight="regular" className="size-4" />
        </Link>

        <ModeToggle className="size-8 rounded-xl border border-border bg-card hover:bg-secondary text-foreground shadow-none" />

        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-8 rounded-xl ring-1 ring-border",
            },
          }}
          fallback={<Skeleton className="size-8 rounded-xl bg-secondary" />}
        />
      </div>
    </header>
  );
}
