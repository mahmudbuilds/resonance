"use client";

import { useUser } from "@clerk/nextjs";
import {
  ArrowUpRightIcon,
  DotsThreeIcon,
  MicrophoneStageIcon,
  PlayIcon,
  PlusIcon,
  SquaresFourIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { useQuery } from "convex/react";
import { format } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useHaptics } from "@/components/haptics/HapticsProvider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatCompact(n: number): string {
  return formatCompactNumber(n);
}

interface ChartDatum {
  month: string;
  generations: number;
  charsUnits: number;
  rawChars: number;
}

function ActivityTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground shadow-lg flex items-center gap-2 tabular-nums">
      <span>{label}</span>
      <span className="opacity-40">|</span>
      <span>{item.generations} clips</span>
      {item.rawChars > 0 && (
        <>
          <span className="opacity-40">|</span>
          <span>{formatCompact(item.rawChars)} chars</span>
        </>
      )}
    </div>
  );
}

export default function DashboardOverviewPage() {
  const trigger = useHaptics();
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [localeFilter, setLocaleFilter] = useState<string>("ALL");

  const numberOfUserGenerations = useQuery(api.voice.getNumberOfGenerations);
  const numberOfUserVoices = useQuery(api.voice.getNumberOfUserVoices);
  const clonedVoices = useQuery(api.voice.listClonedVoices);
  const topVoices = useQuery(api.voice.getTopVoices);
  const currentUser = useQuery(api.users.getCurrentUser);
  const userGenerations = useQuery(api.inworld.listUserGenerations);

  const isRegistryLoading = topVoices === undefined;
  const showcaseVoices: Doc<"voices">[] = (topVoices as Doc<"voices">[]) || [];

  const firstName =
    user?.firstName || currentUser?.name?.split(" ")[0] || "Creator";

  const availableLocales = useMemo(() => {
    const set = new Set<string>();
    for (const v of showcaseVoices) {
      if (v.langCode) set.add(v.langCode);
    }
    return Array.from(set).sort();
  }, [showcaseVoices]);

  const filteredVoices = useMemo(() => {
    if (localeFilter === "ALL") return showcaseVoices;
    return showcaseVoices.filter(
      (v) => (v.langCode || "EN-US") === localeFilter,
    );
  }, [showcaseVoices, localeFilter]);

  const chartData = useMemo<ChartDatum[]>(() => {
    const buckets: ChartDatum[] = MONTHS.map((month) => ({
      month,
      generations: 0,
      charsUnits: 0,
      rawChars: 0,
    }));

    if (userGenerations?.length) {
      for (const gen of userGenerations) {
        const d = new Date(gen._creationTime);
        const m = d.getMonth();
        buckets[m].generations += 1;
        const chars = gen.prompt?.length || 0;
        buckets[m].rawChars += chars;
        buckets[m].charsUnits = Math.max(
          buckets[m].charsUnits,
          Math.ceil(buckets[m].rawChars / 120),
        );
      }
    }
    return buckets;
  }, [userGenerations]);

  const recentGenerations = useMemo(() => {
    if (!userGenerations?.length) return [];
    return [...userGenerations]
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 3);
  }, [userGenerations]);

  const hasChartActivity = (userGenerations?.length || 0) > 0;

  const handleUseVoice = (inworldVoiceId: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedVoice", JSON.stringify(inworldVoiceId));
      trigger("success");
      toast.success("Voice loaded into Text to Speech");
      router.push("/app/text-to-speech");
    }
  };

  return (
    <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 animate-editorial-enter min-w-0">
        {/* Editorial Greeting Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
          <div className="space-y-1.5 min-w-0">
            {!isLoaded ? (
              <Skeleton className="h-10 w-64 rounded-xl" />
            ) : (
              <h1 className="font-serif font-normal text-[1.95rem] sm:text-[2.45rem] tracking-[-0.03em] leading-[1.08] text-foreground break-words">
                Welcome back, {firstName}.
              </h1>
            )}
            <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed max-w-lg">
              Manage scripts, audition speakers, and monitor your voice studio.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <Link
              href="/app/voice-cloning"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-card border border-border px-4 text-sm font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
            >
              <MicrophoneStageIcon className="size-4 text-muted-foreground shrink-0" />
              Clone voice
            </Link>
            <Link
              href="/app/text-to-speech"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] whitespace-nowrap shadow-xs"
            >
              <PlusIcon weight="bold" className="size-3.5 shrink-0" />
              New speech
            </Link>
          </div>
        </header>

        {/* ZONE 1: Airy Editorial Metrics Row */}
        <section
          aria-label="Studio Snapshot"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5"
        >
          {/* Left: Clean Spacious Counters */}
          <div className="bento-card lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-muted-foreground">
                Workspace snapshot
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <Link
                href="/app/text-to-speech"
                className="group rounded-2xl border border-transparent bg-[var(--studio-row)] p-3.5 transition-colors hover:border-border hover:bg-[var(--studio-row-hover)] sm:rounded-none sm:border-transparent sm:bg-transparent sm:p-0 sm:hover:border-transparent sm:hover:bg-transparent space-y-1 min-w-0"
              >
                {numberOfUserGenerations === undefined ? (
                  <Skeleton className="h-8 w-14 rounded-lg" />
                ) : (
                  <div className="text-[1.7rem] sm:text-[2rem] font-normal tracking-[-0.03em] leading-none tabular-nums text-foreground group-hover:text-[var(--sky-accent)] transition-colors truncate">
                    {formatCompact(numberOfUserGenerations)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground pt-1 truncate">
                  {numberOfUserGenerations === 1 ? "generation" : "generations"}
                </div>
              </Link>

              <Link
                href="/app/voices"
                className="group rounded-2xl border border-transparent bg-[var(--studio-row)] p-3.5 transition-colors hover:border-border hover:bg-[var(--studio-row-hover)] sm:rounded-none sm:border-transparent sm:bg-transparent sm:p-0 sm:hover:border-transparent sm:hover:bg-transparent space-y-1 min-w-0"
              >
                {numberOfUserVoices === undefined ? (
                  <Skeleton className="h-8 w-14 rounded-lg" />
                ) : (
                  <div className="text-[1.7rem] sm:text-[2rem] font-normal tracking-[-0.03em] leading-none tabular-nums text-[#4f694b] dark:text-[#a8cca2] group-hover:opacity-80 transition-opacity truncate">
                    {formatCompact(numberOfUserVoices)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground pt-1 truncate">
                  {numberOfUserVoices === 1 ? "saved voice" : "saved voices"}
                </div>
              </Link>

              <Link
                href="/app/voice-cloning"
                className="group rounded-2xl border border-transparent bg-[var(--studio-row)] p-3.5 transition-colors hover:border-border hover:bg-[var(--studio-row-hover)] sm:rounded-none sm:border-transparent sm:bg-transparent sm:p-0 sm:hover:border-transparent sm:hover:bg-transparent space-y-1 min-w-0"
              >
                {clonedVoices === undefined ? (
                  <Skeleton className="h-8 w-12 rounded-lg" />
                ) : (
                  <div className="text-[1.7rem] sm:text-[2rem] font-normal tracking-[-0.03em] leading-none tabular-nums text-[#8e5347] dark:text-[#d9a499] group-hover:opacity-80 transition-opacity truncate">
                    {formatCompact(clonedVoices.length)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground pt-1 truncate">
                  {clonedVoices?.length === 1
                    ? "cloned profile"
                    : "cloned profiles"}
                </div>
              </Link>

              <Link
                href="/app/settings"
                title={
                  currentUser
                    ? `${(currentUser.credits ?? 0).toLocaleString()} credits remaining`
                    : undefined
                }
                className="group rounded-2xl border border-transparent bg-[var(--studio-row)] p-3.5 transition-colors hover:border-border hover:bg-[var(--studio-row-hover)] sm:rounded-none sm:border-transparent sm:bg-transparent sm:p-0 sm:hover:border-transparent sm:hover:bg-transparent space-y-1 min-w-0"
              >
                {currentUser === undefined ? (
                  <Skeleton className="h-8 w-16 rounded-lg" />
                ) : (
                  <div className="text-[1.7rem] sm:text-[2rem] font-normal tracking-[-0.03em] leading-none tabular-nums text-foreground/90 group-hover:text-[var(--sky-accent)] transition-colors truncate">
                    {formatCompact(currentUser?.credits ?? 0)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground pt-1 truncate">
                  credits left
                </div>
              </Link>
            </div>
          </div>

          {/* Right: Quick Engine & Capabilities Summary */}
          <div className="bento-card lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-muted-foreground">
                Active engine
              </span>
              <Link
                href="/app/text-to-speech"
                className="font-mono text-xs text-[var(--sky-accent)] hover:opacity-80 transition-opacity truncate"
              >
                inworld-tts-2
              </Link>
            </div>

            <div className="grid grid-cols-3 divide-x divide-border/70">
              <div className="pr-3 sm:pr-4 space-y-1 min-w-0">
                <div className="text-[1.55rem] sm:text-[1.75rem] font-normal tracking-[-0.03em] tabular-nums text-foreground leading-none">
                  2
                </div>
                <div className="text-[11px] sm:text-xs text-muted-foreground pt-1 truncate">
                  TTS-2 models
                </div>
              </div>
              <div className="px-3 sm:px-4 space-y-1 min-w-0">
                <div className="text-[1.55rem] sm:text-[1.75rem] font-normal tracking-[-0.03em] tabular-nums text-foreground leading-none">
                  200+
                </div>
                <div className="text-[11px] sm:text-xs text-muted-foreground pt-1 truncate">
                  locales
                </div>
              </div>
              <div className="pl-3 sm:pl-4 space-y-1 min-w-0">
                <div className="text-[1.55rem] sm:text-[1.75rem] font-normal tracking-[-0.03em] tabular-nums text-foreground leading-none">
                  48k
                </div>
                <div className="text-[11px] sm:text-xs text-muted-foreground pt-1 truncate">
                  Hz output
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ZONE 2: Activity Chart + Session Cards */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
          {/* Monthly Activity Chart */}
          <div className="bento-card xl:col-span-7 p-5 sm:p-7 flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5 sm:mb-6">
              <div className="min-w-0">
                <h2 className="font-serif font-normal text-[1.35rem] sm:text-[1.4rem] tracking-[-0.02em] text-foreground leading-tight">
                  Studio activity
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Monthly speech renders and character volume
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-primary" />
                  Renders
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-[var(--sky-accent)]/60" />
                  Volume
                </span>
              </div>
            </div>

            <div className="relative h-[220px] sm:h-[230px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
                  barGap={3}
                >
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10.5 }}
                    interval="preserveStartEnd"
                    minTickGap={10}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={40}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10.5 }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--studio-row)", radius: 10 }}
                    content={<ActivityTooltip />}
                  />
                  <Bar
                    dataKey="generations"
                    fill="var(--primary)"
                    radius={[5, 5, 5, 5]}
                    barSize={7}
                  />
                  <Bar
                    dataKey="charsUnits"
                    fill="var(--sky-accent)"
                    fillOpacity={0.42}
                    radius={[5, 5, 5, 5]}
                    barSize={7}
                  />
                </BarChart>
              </ResponsiveContainer>

              {userGenerations !== undefined && !hasChartActivity && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/85 backdrop-blur-[2px] rounded-2xl text-center px-4">
                  <p className="font-serif text-lg font-normal text-foreground">
                    No renders logged yet
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-[260px]">
                    Generate your first speech clip to track monthly studio
                    activity here.
                  </p>
                  <Link
                    href="/app/text-to-speech"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    <PlusIcon weight="bold" className="size-3.5" />
                    Start synthesizing
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Right: Recent Renders / Quick Launch */}
          <div className="bento-card xl:col-span-5 p-5 sm:p-7 flex flex-col min-w-0 overflow-hidden">
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <h2 className="font-serif font-normal text-[1.35rem] sm:text-[1.4rem] tracking-[-0.02em] text-foreground leading-tight">
                {recentGenerations.length > 0
                  ? "Recent renders"
                  : "Quick launch"}
              </h2>
              <Link
                href="/app/text-to-speech"
                aria-label="Open Text to Speech"
                className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                <DotsThreeIcon weight="bold" className="size-5" />
              </Link>
            </div>

            {userGenerations === undefined ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-secondary/60 p-4 flex items-center gap-3.5"
                  >
                    <Skeleton className="size-9 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <Skeleton className="h-3.5 w-32 rounded-full" />
                      <Skeleton className="h-3 w-24 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentGenerations.length > 0 ? (
              <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                {recentGenerations.map((gen) => (
                  <Link
                    key={gen._id}
                    href="/app/text-to-speech"
                    className="bento-row p-3.5 flex flex-col gap-2 group min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-[var(--sky-accent)] truncate">
                          @{gen.inworldVoiceId}
                        </span>
                        <span className="text-muted-foreground tabular-nums shrink-0 text-[11px]">
                          {format(new Date(gen._creationTime), "MMM dd, HH:mm")}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-lg bg-card border border-border px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground group-hover:text-foreground">
                        {gen.format?.toUpperCase() || "MP3"}
                      </span>
                    </div>
                    <p className="text-[13px] text-foreground/90 leading-snug line-clamp-2 break-words">
                      {gen.prompt || "Untitled audio clip"}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                {[
                  {
                    title: "Text to Speech",
                    subtitle: "Plain scripts and line-numbered SSML",
                    action: "Open",
                    href: "/app/text-to-speech",
                    icon: WaveformIcon,
                  },
                  {
                    title: "Voice Cloning",
                    subtitle: "Turn a 5-15s sample into a private voice",
                    action: "Clone",
                    href: "/app/voice-cloning",
                    icon: MicrophoneStageIcon,
                  },
                  {
                    title: "Voice Library",
                    subtitle: "Audition speakers and saved history",
                    action: "Browse",
                    href: "/app/voices",
                    icon: SquaresFourIcon,
                  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="bento-row p-3.5 flex items-center justify-between gap-3 group min-w-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                        <item.icon weight="regular" className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-foreground truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-lg bg-card border border-border px-3 py-1 text-[11px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                      {item.action}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ZONE 3: Featured Voices Directory */}
        <section className="bento-card p-5 sm:p-7 min-w-0 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="min-w-0">
              <h2 className="font-serif font-normal text-[1.35rem] sm:text-[1.4rem] tracking-[-0.02em] text-foreground leading-tight">
                Featured voices
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Select any speaker to load directly into the speech editor
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Select value={localeFilter} onValueChange={setLocaleFilter}>
                <SelectTrigger className="h-9 flex-1 sm:flex-initial sm:w-[138px] rounded-xl border-border bg-secondary/50 px-3.5 text-xs font-medium text-foreground shadow-none">
                  <SelectValue placeholder="Locale" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL">All locales</SelectItem>
                  {availableLocales.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Link
                href="/app/voices"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-card border border-border px-3.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
              >
                Browse all
              </Link>
            </div>
          </div>

          {/* Column Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-4 pb-2.5 text-[11.5px] font-medium text-muted-foreground border-b border-border/70 mb-2.5">
            <div className="col-span-4">Speaker</div>
            <div className="col-span-2">Locale</div>
            <div className="col-span-3">Style</div>
            <div className="col-span-2">Usage</div>
            <div className="col-span-1 text-right">Open</div>
          </div>

          {isRegistryLoading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bento-row px-4 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-9 rounded-xl" />
                    <Skeleton className="h-4 w-32 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-16 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full hidden sm:block" />
                </div>
              ))}
            </div>
          ) : filteredVoices.length === 0 ? (
            <div className="bento-row py-12 text-center text-sm text-muted-foreground">
              No voice profiles match the selected locale.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredVoices.map((voice) => (
                <button
                  key={voice._id}
                  type="button"
                  onClick={() =>
                    voice.inworldVoiceId && handleUseVoice(voice.inworldVoiceId)
                  }
                  className="bento-row w-full text-left px-3.5 py-3 md:px-4 grid grid-cols-12 gap-x-3 gap-y-1.5 md:gap-4 items-center group cursor-pointer"
                >
                  <div className="col-span-10 md:col-span-4 flex items-center gap-3 min-w-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                      <PlayIcon weight="fill" className="size-3.5 ml-0.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium text-foreground truncate">
                        {voice.displayName}
                      </span>
                      <div className="flex md:hidden items-center gap-2 text-[11px] text-muted-foreground mt-0.5 truncate">
                        <span className="font-mono text-[var(--sky-accent)] shrink-0">
                          {voice.langCode || "EN-US"}
                        </span>
                        <span className="opacity-40">·</span>
                        <span className="tabular-nums shrink-0">
                          {(voice.playCount || 0).toLocaleString()} plays
                        </span>
                        {voice.tags?.length ? (
                          <>
                            <span className="opacity-40">·</span>
                            <span className="truncate">{voice.tags[0]}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:flex md:col-span-2 items-center">
                    <span className="font-mono text-xs text-[var(--sky-accent)]">
                      {voice.langCode || "EN-US"}
                    </span>
                  </div>

                  <div className="hidden md:block md:col-span-3 text-xs text-muted-foreground truncate">
                    {voice.tags?.length
                      ? voice.tags.slice(0, 3).join(", ")
                      : "General narration"}
                  </div>

                  <div className="hidden md:block md:col-span-2">
                    <span className="inline-flex items-center rounded-lg bg-card border border-border/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-muted-foreground">
                      {(voice.playCount || 0).toLocaleString()} plays
                    </span>
                  </div>

                  <div className="col-span-2 md:col-span-1 flex justify-end">
                    <span className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground group-hover:bg-card group-hover:text-foreground transition-colors">
                      <ArrowUpRightIcon weight="bold" className="size-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
