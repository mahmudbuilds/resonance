import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import type React from "react";
import { ModeToggle } from "@/components/ui/mode-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] w-full grid grid-cols-1 lg:grid-cols-12 bg-background text-foreground">
      {/* Left Framed Sky & Meadow Visual Panel */}
      <aside className="hidden lg:flex lg:col-span-6 p-3.5 xl:p-4">
        <div className="w-full rounded-[26px] p-8 xl:p-12 flex flex-col justify-between relative overflow-hidden bg-[#d7e6f0] dark:bg-[#111820]">
          <Image
            src="/images/resonance-sky-meadow.jpg"
            alt="Open morning blue sky over sunlit green meadow"
            fill
            priority
            sizes="50vw"
            className="object-cover object-bottom select-none pointer-events-none dark:brightness-[0.35] dark:saturate-[0.7]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15 dark:from-[#0d1116]/65 dark:via-[#0d1116]/30 dark:to-[#0d1116]/65 pointer-events-none"
          />

          <Link href="/" className="flex items-center gap-2.5 w-fit group z-10">
            <span className="size-8 rounded-[10px] bg-[#171a1d] dark:bg-[#eef2f5] flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105">
              <Image
                src="/logo.png"
                alt="Resonance"
                width={20}
                height={20}
                className="size-5 object-contain invert dark:invert-0"
              />
            </span>
            <span className="text-[17px] font-semibold tracking-[-0.03em] text-[#171a1d] dark:text-[#eef2f5]">
              resonance
            </span>
          </Link>

          <div className="space-y-5 max-w-md my-auto py-8 z-10">
            <h1 className="font-serif font-normal text-4xl xl:text-[3.1rem] tracking-[-0.03em] leading-[1.06] text-[#171a1d] dark:text-[#eef2f5]">
              Your vocal studio, ready when you are.
            </h1>
            <p className="text-sm sm:text-[15px] text-[#2f3b47] dark:text-[#b7c4d0] leading-relaxed max-w-[38ch]">
              Access custom voice profiles, structured SSML scripts, and private
              generation history in one quiet space.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-[#263222]/90 dark:text-[#b5c2ce] z-10">
            <span className="rounded-lg bg-white/75 dark:bg-black/35 backdrop-blur-md px-3 py-1.5 border border-black/[0.05] dark:border-white/[0.08]">
              © 2026 Resonance Inc.
            </span>
            <Link
              href="/app/support"
              className="rounded-lg bg-white/75 dark:bg-black/35 backdrop-blur-md px-3 py-1.5 border border-black/[0.05] dark:border-white/[0.08] hover:bg-white/95 dark:hover:bg-black/50 transition-colors"
            >
              Support
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Auth Column */}
      <main className="lg:col-span-6 flex flex-col min-h-[100dvh] px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeftIcon className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
            <span>Back to resonance</span>
          </Link>

          <ModeToggle className="rounded-xl size-9 border border-border bg-card hover:bg-secondary shadow-none" />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center py-10">
          <div className="w-full max-w-[420px] space-y-6">
            <Link
              href="/"
              className="flex lg:hidden items-center justify-center gap-2.5"
            >
              <span className="size-8 rounded-[10px] bg-primary flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Resonance"
                  width={20}
                  height={20}
                  className="size-5 object-contain invert dark:invert-0"
                />
              </span>
              <span className="text-[17px] font-semibold tracking-[-0.03em] text-foreground">
                resonance
              </span>
            </Link>

            <div className="w-full flex justify-center animate-editorial-enter">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
