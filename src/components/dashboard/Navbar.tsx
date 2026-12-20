"use client";

import { ListIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { StudioSidebarContent } from "@/components/dashboard/DashboardSidebar";
import { ModeToggle } from "@/components/ui/mode-toggle";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between bg-background/90 backdrop-blur-md px-4 border-b border-border/80">
      <div className="flex items-center gap-2.5">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open navigation menu"
              className="flex size-9 items-center justify-center rounded-xl bg-card border border-border text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <ListIcon weight="bold" className="size-4" />
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="studio-theme w-[276px] p-0 border-r border-border bg-card"
          >
            <SheetTitle className="sr-only">Studio Navigation</SheetTitle>
            <StudioSidebarContent onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>

        <Link href="/app" className="flex items-center gap-2">
          <span className="size-7 rounded-lg bg-primary flex items-center justify-center">
            <Image
              src="/logo.png"
              alt="Resonance"
              width={16}
              height={16}
              className="size-4 object-contain dark:invert"
            />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.03em] text-foreground">
            resonance
          </span>
        </Link>
      </div>

      <ModeToggle className="rounded-xl size-9 border border-border bg-card hover:bg-secondary" />
    </header>
  );
}
