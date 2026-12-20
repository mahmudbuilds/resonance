import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CodeSimpleIcon,
  GearSixIcon,
  GlobeHemisphereWestIcon,
  MicrophoneStageIcon,
  SparkleIcon,
  SquaresFourIcon,
  WaveformIcon,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { HeroAudioAudition } from "@/components/home/HeroAudioAudition";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

const SUPPORTED_LOCALES = [
  { code: "EN-US", label: "English" },
  { code: "ES-ES", label: "Spanish" },
  { code: "FR-FR", label: "French" },
  { code: "DE-DE", label: "German" },
  { code: "JA-JP", label: "Japanese" },
  { code: "KO-KR", label: "Korean" },
  { code: "ZH-CN", label: "Chinese" },
  { code: "HI-IN", label: "Hindi" },
  { code: "AR-SA", label: "Arabic" },
  { code: "PT-BR", label: "Portuguese" },
  { code: "IT-IT", label: "Italian" },
  { code: "PL-PL", label: "Polish" },
  { code: "NL-NL", label: "Dutch" },
  { code: "RU-RU", label: "Russian" },
  { code: "HE-IL", label: "Hebrew" },
  { code: "AUTO", label: "Auto-detect" },
];

const INWORLD_MODELS = [
  {
    name: "inworld-tts-2",
    note: "Flagship natural prosody and expressive warmth",
  },
  {
    name: "inworld-tts-1.5-max",
    note: "Extended dynamic range for narration and films",
  },
  {
    name: "inworld-tts-1.5-mini",
    note: "Low-latency synthesis for rapid script drafts",
  },
];

const HERO_TOOL_LINKS = [
  { href: "/app", label: "Dashboard", icon: SquaresFourIcon, active: true },
  {
    href: "/app/text-to-speech",
    label: "Text to Speech",
    icon: WaveformIcon,
    active: false,
  },
  {
    href: "/app/voices",
    label: "Voice Library",
    icon: GlobeHemisphereWestIcon,
    active: false,
  },
  {
    href: "/app/voice-cloning",
    label: "Voice Cloning",
    icon: MicrophoneStageIcon,
    active: false,
  },
  {
    href: "/app/settings",
    label: "Settings",
    icon: GearSixIcon,
    active: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <main className="flex-1">
        {/* Framed Sky & Meadow Hero */}
        <div className="p-2 sm:p-3">
          <section className="relative overflow-hidden rounded-[22px] sm:rounded-[28px] min-h-[calc(100dvh-16px)] sm:min-h-[calc(100dvh-24px)] flex flex-col justify-between bg-[#d7e6f0] dark:bg-[#111820]">
            {/* Full-bleed daylight sky & meadow backdrop */}
            <Image
              src="/images/resonance-sky-meadow.jpg"
              alt="Open pale blue morning sky over sunlit green meadow grass"
              fill
              priority
              sizes="100vw"
              className="object-cover object-bottom select-none pointer-events-none animate-hero-media dark:brightness-[0.36] dark:saturate-[0.7]"
            />

            {/* Subtle top sky veil for crisp header legibility */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent dark:from-[#0d1116]/70 dark:via-[#0d1116]/35 dark:to-[#0d1116]/55 pointer-events-none"
            />

            {/* Single-line Floating Top Navigation */}
            <header className="relative z-20 h-[72px] px-4 sm:px-7 lg:px-9 flex items-center justify-between gap-4">
              <Link
                href="/"
                className="flex items-center gap-2.5 shrink-0 group"
              >
                <span className="size-8 rounded-[10px] bg-[#171a1d] dark:bg-[#eef2f5] flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <Image
                    src="/logo.png"
                    alt="Resonance"
                    width={18}
                    height={18}
                    className="size-[18px] object-contain dark:invert"
                  />
                </span>
                <span className="text-[17px] font-semibold tracking-[-0.03em] text-[#171a1d] dark:text-[#eef2f5] whitespace-nowrap">
                  resonance
                </span>
              </Link>

              {/* Center Floating Pill Toolbar */}
              <nav
                aria-label="Workspace shortcuts"
                className="hidden md:flex items-center gap-1 floating-pill-nav rounded-2xl p-1.5"
              >
                {HERO_TOOL_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-label={item.label}
                      title={item.label}
                      className={
                        item.active
                          ? "size-9 rounded-xl bg-[#171a1d] dark:bg-[#eef2f5] text-white dark:text-[#111519] flex items-center justify-center shadow-xs transition-transform active:scale-95"
                          : "size-9 rounded-xl text-[#3c4650] dark:text-[#aeb9c4] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-foreground flex items-center justify-center transition-colors"
                      }
                    >
                      <Icon
                        weight={item.active ? "fill" : "regular"}
                        className="size-[18px]"
                      />
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center gap-2 shrink-0">
                <ModeToggle className="size-10 rounded-xl border border-black/[0.07] dark:border-white/[0.1] bg-white/85 dark:bg-[#151a21]/85 backdrop-blur-md hover:bg-white dark:hover:bg-[#1c232b] text-[#171a1d] dark:text-[#eef2f5] shadow-[0_2px_10px_-2px_rgba(23,26,29,0.06)]" />
                <Button
                  asChild
                  className="h-10 px-5 rounded-xl bg-white dark:bg-[#eef2f5] text-[#171a1d] dark:text-[#111519] hover:bg-white/90 dark:hover:bg-white border border-black/[0.06] dark:border-transparent shadow-[0_2px_12px_-2px_rgba(23,26,29,0.08)] font-medium text-sm whitespace-nowrap active:scale-[0.98] transition-[background-color,transform]"
                >
                  <Link href="/sign-up">Get started</Link>
                </Button>
              </div>
            </header>

            {/* Centered Editorial Serif Hero Copy */}
            <div className="relative z-10 flex flex-col items-center text-center px-5 pt-8 sm:pt-12 pb-8 sm:pb-10">
              <div className="animate-editorial-enter inline-flex items-center gap-2 rounded-lg bg-white/88 dark:bg-[#151a21]/88 backdrop-blur-md border border-black/[0.05] dark:border-white/[0.09] px-3 py-1.5 text-xs font-medium text-[#3b4652] dark:text-[#b7c3cf] shadow-[0_2px_10px_-3px_rgba(23,26,29,0.08)] mb-6">
                <span>Works with</span>
                <SparkleIcon
                  weight="fill"
                  className="size-3.5 text-[#b46848] dark:text-[#d99374]"
                />
                <span className="text-[#171a1d] dark:text-[#eef2f5]">
                  Inworld TTS
                </span>
              </div>

              <h1 className="animate-editorial-enter animate-stagger-1 font-serif font-normal text-[#171a1d] dark:text-[#eef2f5] text-[2.5rem] sm:text-[3.7rem] lg:text-[4.55rem] tracking-[-0.03em] leading-[1.04] max-w-[16ch]">
                The voice studio for stories and agents. Speak clearly, live
              </h1>

              <div className="animate-editorial-enter animate-stagger-2 mt-7 sm:mt-8">
                <Button
                  asChild
                  size="lg"
                  className="h-11 px-7 rounded-xl bg-[#171a1d] dark:bg-[#eef2f5] text-white dark:text-[#111519] hover:opacity-90 active:scale-[0.98] font-medium text-sm whitespace-nowrap shadow-[0_10px_24px_-10px_rgba(23,26,29,0.5)] transition-[opacity,transform]"
                >
                  <Link href="/app">Start creating</Link>
                </Button>
              </div>
            </div>

            {/* Floating Live Audio Preview Card emerging from the meadow */}
            <div className="relative z-10 px-4 sm:px-8 pt-2 pb-4 sm:pb-0 animate-editorial-enter animate-stagger-3">
              <HeroAudioAudition />
            </div>
          </section>
        </div>

        {/* Section 2: Quiet Daylight Bento Grid (Exact 3 cells) */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 lg:py-24 space-y-10">
          <ScrollReveal className="max-w-2xl space-y-3">
            <h2 className="font-serif font-normal text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.08] text-foreground">
              Write, direct, and export in one calm workspace.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-[52ch]">
              Browse curated speakers, clone voices from short recordings, and
              fine-tune pauses without clutter.
            </p>
          </ScrollReveal>

          <ScrollReveal className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Large Left Feature Tile: Daylight Studio Photo + Cloning */}
            <Link
              href="/app/voice-cloning"
              className="lg:col-span-7 bento-card overflow-hidden flex flex-col justify-between group"
            >
              <div className="overflow-hidden border-b border-border/70 bg-secondary">
                <Image
                  src="/images/resonance-studio-daylight.jpg"
                  alt="Minimalist sunlit desk with studio condenser microphone beside a window"
                  width={1200}
                  height={900}
                  className="w-full aspect-[16/10] object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
                />
              </div>
              <div className="p-6 sm:p-8 flex items-start justify-between gap-4">
                <div className="space-y-2 max-w-md">
                  <h3 className="font-serif font-normal text-2xl tracking-[-0.02em] text-foreground">
                    Clone a voice in seconds
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Capture 5 to 15 seconds directly in your browser or upload
                    clean WAV and MP3 samples to build a private voice profile.
                  </p>
                </div>
                <span className="size-10 rounded-xl bg-secondary text-foreground group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors">
                  <ArrowUpRightIcon weight="bold" className="size-4" />
                </span>
              </div>
            </Link>

            {/* Right Stacked Pair */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              {/* Top Cell: Voice Library */}
              <Link
                href="/app/voices"
                className="bento-card p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6 group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-serif font-normal text-2xl tracking-[-0.02em] text-foreground">
                      Voice library
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Filter natural speakers by locale and tone, then load any
                      profile directly into your script.
                    </p>
                  </div>
                  <MicrophoneStageIcon className="size-5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 mt-1" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {["EN-US", "ES-ES", "FR-FR", "JA-JP", "DE-DE", "AR-SA"].map(
                    (code) => (
                      <span
                        key={code}
                        className="rounded-xl bg-secondary/80 border border-border/70 px-3 py-2 font-mono text-xs text-foreground flex items-center justify-between"
                      >
                        {code}
                        <GlobeHemisphereWestIcon className="size-3.5 text-muted-foreground" />
                      </span>
                    ),
                  )}
                </div>
              </Link>

              {/* Bottom Cell: Structured SSML */}
              <div className="bento-card p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif font-normal text-2xl tracking-[-0.02em] text-foreground">
                    Structured SSML
                  </h3>
                  <CodeSimpleIcon className="size-4 text-muted-foreground" />
                </div>

                <pre className="rounded-2xl bg-secondary/75 border border-border/70 p-4 font-mono text-xs leading-relaxed overflow-x-auto text-foreground">
                  <code>
                    <span className="text-[var(--sky-accent)]">
                      &lt;speak&gt;
                    </span>
                    {"\n  Keep the opening measured."}
                    {"\n  "}
                    <span className="text-[var(--sky-accent)]">
                      &lt;break time=&quot;350ms&quot; /&gt;
                    </span>
                    {"\n  Then land the final line."}
                    {"\n"}
                    <span className="text-[var(--sky-accent)]">
                      &lt;/speak&gt;
                    </span>
                  </code>
                </pre>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* Section 3: Open Airy Acoustic Engine Band */}
        <section className="border-y border-border/80 bg-[#eaf1f5]/60 dark:bg-white/[0.02]">
          <ScrollReveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-serif font-normal text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.08] text-foreground">
                Precision over every breath and pause.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-[40ch]">
                Tune speaking rate from 0.5x to 1.5x and shape vocal variation
                with temperature controls across three Inworld models.
              </p>
              <div className="pt-2">
                <Link
                  href="/app/text-to-speech"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--sky-accent)] hover:opacity-80 transition-opacity group"
                >
                  Open text to speech editor
                  <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bento-card p-6 space-y-1.5">
                <div className="text-xs text-muted-foreground">
                  Speaking rate
                </div>
                <div className="font-serif text-3xl font-normal tracking-tight tabular-nums text-foreground">
                  0.5x - 1.5x
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Fine-grained tempo control for narration or rapid previews.
                </p>
              </div>
              <div className="bento-card p-6 space-y-1.5">
                <div className="text-xs text-muted-foreground">Temperature</div>
                <div className="font-serif text-3xl font-normal tracking-tight tabular-nums text-foreground">
                  0.00 - 1.00
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Move smoothly between consistent reads and expressive
                  delivery.
                </p>
              </div>

              <div className="sm:col-span-2 bento-card p-6 divide-y divide-border/70">
                {INWORLD_MODELS.map((m) => (
                  <div
                    key={m.name}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <span className="font-mono text-xs sm:text-[13px] font-medium text-foreground">
                      {m.name}
                    </span>
                    <span className="text-xs sm:text-[13px] text-muted-foreground">
                      {m.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* Section 4: Sixteen Locales Ribbon */}
        <section className="py-16 lg:py-20 overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 mb-8">
            <h2 className="font-serif font-normal text-3xl sm:text-4xl tracking-[-0.03em] text-foreground">
              Sixteen locales, natural inflection
            </h2>
          </div>

          <div className="relative py-4 border-y border-border/70 bg-card/70 overflow-hidden">
            <div className="flex w-max gap-3 animate-locale-marquee">
              {[...SUPPORTED_LOCALES, ...SUPPORTED_LOCALES].map((loc, idx) => (
                <div
                  key={`${loc.code}-${idx}`}
                  className="rounded-xl border border-border/80 bg-background px-4 py-2 flex items-center gap-2.5 shrink-0"
                >
                  <span className="font-mono text-xs font-medium text-[var(--sky-accent)]">
                    {loc.code}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {loc.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: Luminous Meadow Closing Band */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-16 lg:pb-24">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-[26px] border border-border/80 px-6 py-16 sm:px-12 sm:py-24 text-center bg-[#d7e6f0] dark:bg-[#121922]">
              <Image
                src="/images/resonance-meadow-horizon.jpg"
                alt="Soft morning blue sky over green meadow horizon"
                fill
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover object-bottom pointer-events-none select-none dark:brightness-[0.3] dark:saturate-[0.7]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent dark:from-[#0d1116]/60 dark:to-[#0d1116]/45 pointer-events-none"
              />

              <div className="relative z-10 max-w-xl mx-auto space-y-6">
                <h2 className="font-serif font-normal text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.08] text-[#171a1d] dark:text-[#eef2f5]">
                  Ready when your script is.
                </h2>
                <p className="text-sm sm:text-base text-[#3a4652] dark:text-[#b4c0cc] leading-relaxed">
                  Open the workspace to audition voices, clone a profile, or
                  render your first track.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <Button
                    asChild
                    size="lg"
                    className="h-11 px-7 rounded-xl bg-[#171a1d] dark:bg-[#eef2f5] text-white dark:text-[#111519] hover:opacity-90 active:scale-[0.98] font-medium text-sm whitespace-nowrap transition-[opacity,transform]"
                  >
                    <Link href="/app">Start creating</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="h-11 px-6 rounded-xl bg-white/88 dark:bg-white/[0.08] border-black/[0.08] dark:border-white/[0.12] hover:bg-white dark:hover:bg-white/[0.14] text-[#171a1d] dark:text-[#eef2f5] font-medium text-sm whitespace-nowrap backdrop-blur-md"
                  >
                    <Link href="/sign-in">Sign in</Link>
                  </Button>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-background">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="size-6 rounded-md bg-foreground flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="Resonance"
                width={13}
                height={13}
                className="size-[13px] object-contain dark:invert"
              />
            </span>
            <span className="text-sm font-semibold tracking-[-0.02em] text-foreground">
              resonance
            </span>
            <span className="text-xs text-muted-foreground ml-2">
              © 2026 Resonance Inc.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <Link
              href="/app/voices"
              className="hover:text-foreground transition-colors whitespace-nowrap"
            >
              Voice Library
            </Link>
            <Link
              href="/app/text-to-speech"
              className="hover:text-foreground transition-colors whitespace-nowrap"
            >
              Text to Speech
            </Link>
            <Link
              href="/app/voice-cloning"
              className="hover:text-foreground transition-colors whitespace-nowrap"
            >
              Voice Cloning
            </Link>
            <Link
              href="/app/support"
              className="hover:text-foreground transition-colors whitespace-nowrap"
            >
              Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
