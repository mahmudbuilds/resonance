"use client";

import {
  CaretDownIcon,
  CheckIcon,
  PauseIcon,
  PlayIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface AuditionPreset {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  avatarText: string;
  channel: string;
  register: string;
  locale: string;
  sampleLine: string;
  charCount: string;
  baseFreq: number;
  formantFreq: number;
  bars: { id: string; height: number }[];
}

const toBars = (values: number[]) =>
  values.map((height, idx) => ({ id: `b-${idx}`, height }));

const PRESETS: AuditionPreset[] = [
  {
    id: "nadia",
    name: "Nadia",
    initials: "N",
    avatarBg: "bg-[#dfe9f2] dark:bg-[#223242]",
    avatarText: "text-[#294a69] dark:text-[#b6d4ec]",
    channel: "#doc-opening-v2",
    register: "warm studio cadence",
    locale: "EN-US",
    sampleLine: "Light enters the room before the first word is spoken.",
    charCount: "1 284",
    baseFreq: 196,
    formantFreq: 520,
    bars: toBars([
      0.34, 0.58, 0.86, 0.64, 0.94, 0.72, 0.46, 0.82, 0.96, 0.68, 0.5, 0.84,
      0.6, 0.42, 0.76, 0.88, 0.56, 0.72, 0.44, 0.68,
    ]),
  },
  {
    id: "tomas",
    name: "Tomas",
    initials: "T",
    avatarBg: "bg-[#e3ece1] dark:bg-[#243426]",
    avatarText: "text-[#355436] dark:text-[#b8d8b7]",
    channel: "#product-film-es",
    register: "measured baritone",
    locale: "ES-ES",
    sampleLine: "Pacing and breath give technical writing a human pulse.",
    charCount: "942",
    baseFreq: 138,
    formantFreq: 410,
    bars: toBars([
      0.44, 0.7, 0.54, 0.88, 0.94, 0.58, 0.48, 0.82, 0.74, 0.96, 0.62, 0.5, 0.8,
      0.66, 0.52, 0.74, 0.86, 0.46, 0.62, 0.54,
    ]),
  },
  {
    id: "hana",
    name: "Hana",
    initials: "H",
    avatarBg: "bg-[#ede8e1] dark:bg-[#352f28]",
    avatarText: "text-[#5a4b39] dark:text-[#decbb3]",
    channel: "#walkthrough-jp",
    register: "crisp articulation",
    locale: "JA-JP",
    sampleLine: "Clean studio articulation tuned for concise walkthroughs.",
    charCount: "2 108",
    baseFreq: 224,
    formantFreq: 610,
    bars: toBars([
      0.32, 0.64, 0.8, 0.94, 0.56, 0.7, 0.86, 0.5, 0.74, 0.9, 0.64, 0.44, 0.78,
      0.92, 0.58, 0.48, 0.72, 0.84, 0.52, 0.66,
    ]),
  },
];

export function HeroAudioAudition() {
  const prefersReducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(PRESETS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);

  const activePreset = PRESETS.find((p) => p.id === activeId) ?? PRESETS[0];

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    for (const node of activeNodesRef.current) {
      try {
        node.disconnect();
      } catch {
        // Ignore already disconnected nodes.
      }
    }
    activeNodesRef.current = [];
    setIsPlaying(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopPlayback]);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const durationSec = 3.2;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(activePreset.baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(
        activePreset.baseFreq * 1.06,
        now + 1.1,
      );
      osc.frequency.exponentialRampToValueAtTime(
        activePreset.baseFreq * 0.96,
        now + durationSec,
      );

      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(activePreset.baseFreq * 2, now);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(activePreset.formantFreq, now);
      filter.Q.setValueAtTime(2.4, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.14);
      gain.gain.setValueAtTime(0.075, now + durationSec - 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      subOsc.start(now);
      osc.stop(now + durationSec);
      subOsc.stop(now + durationSec);

      activeNodesRef.current = [osc, subOsc, filter, gain];
      setIsPlaying(true);

      const startMs = performance.now();
      const totalMs = durationSec * 1000;

      const tick = (t: number) => {
        const pct = Math.min(1, (t - startMs) / totalMs);
        setProgress(pct);
        if (pct < 1) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
      timerRef.current = window.setTimeout(() => {
        stopPlayback();
      }, totalMs);
    } catch {
      setIsPlaying(true);
      const startMs = performance.now();
      const totalMs = 3200;
      const tick = (t: number) => {
        const pct = Math.min(1, (t - startMs) / totalMs);
        setProgress(pct);
        if (pct < 1) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      timerRef.current = window.setTimeout(() => {
        stopPlayback();
      }, totalMs);
    }
  };

  const handleSelectPreset = (id: string) => {
    if (isPlaying) {
      stopPlayback();
    }
    setActiveId(id);
  };

  return (
    <div className="w-full max-w-[780px] mx-auto rounded-t-[26px] rounded-b-[20px] sm:rounded-b-none border border-black/[0.06] dark:border-white/[0.09] sm:border-b-0 bg-white/95 dark:bg-[#141920]/94 backdrop-blur-md shadow-[0_24px_64px_-22px_rgba(25,44,24,0.28)] dark:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.65)] p-4 sm:p-5 sm:pb-6">
      {/* Studio Session Top Bar */}
      <div className="flex items-center justify-between gap-4 pb-4">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-[#f4f7f9] dark:bg-white/[0.05] border border-black/[0.05] dark:border-white/[0.06] pl-1.5 pr-3.5 py-1.5">
          <span className="size-7 rounded-full bg-[#171a1d] dark:bg-[#eef2f5] flex items-center justify-center shrink-0">
            <Image
              src="/logo.png"
              alt="Resonance"
              width={18}
              height={18}
              className="size-[18px] object-contain invert dark:invert-0"
            />
          </span>
          <div className="leading-tight text-left">
            <div className="text-[12px] font-semibold text-foreground">
              Untitled session
            </div>
            <div className="text-[10.5px] text-muted-foreground">
              studio space
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm sm:text-[17px] tracking-tight">
          <span className="text-muted-foreground/75 font-normal">Voice:</span>
          <span className="text-foreground font-medium">
            {activePreset.name}
          </span>
          <CaretDownIcon className="size-3.5 text-muted-foreground mt-0.5" />
        </div>
      </div>

      {/* Main 3-Part Interactive Preview Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1.28fr] gap-3.5 items-stretch">
        {/* Left Metric Stack */}
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl bg-[#f7f9fb] dark:bg-white/[0.04] border border-black/[0.045] dark:border-white/[0.06] p-4 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Profiles</span>
              <span className="font-mono tabular-nums text-foreground/70">
                20
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div>
                <div className="text-2xl font-normal tracking-tight tabular-nums text-[#5b6659] dark:text-[#b4c7af]">
                  16
                </div>
                <div className="text-[10.5px] text-muted-foreground mt-0.5">
                  locales
                </div>
              </div>
              <div>
                <div className="text-2xl font-normal tracking-tight tabular-nums text-foreground">
                  2
                </div>
                <div className="text-[10.5px] text-muted-foreground mt-0.5">
                  models
                </div>
              </div>
              <div>
                <div className="text-2xl font-normal tracking-tight tabular-nums text-[#8e5347] dark:text-[#d8a196]">
                  1
                </div>
                <div className="text-[10.5px] text-muted-foreground mt-0.5">
                  cloned
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#f7f9fb] dark:bg-white/[0.04] border border-black/[0.045] dark:border-white/[0.06] p-4 flex items-end justify-between gap-4">
            <div>
              <div className="text-xs text-muted-foreground mb-2">
                Characters
              </div>
              <div
                key={activePreset.id}
                className="text-2xl sm:text-[1.75rem] font-normal tracking-tight tabular-nums text-foreground/85 leading-none animate-panel-swap"
              >
                {activePreset.charCount}
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground">today</span>
          </div>
        </div>

        {/* Center Voice Switcher Rail */}
        <div
          role="tablist"
          aria-label="Preview speakers"
          className="flex md:flex-col items-center justify-center gap-2.5 rounded-full md:rounded-full bg-[#f7f9fb] dark:bg-white/[0.04] border border-black/[0.045] dark:border-white/[0.06] px-3 py-2 md:py-3.5 md:px-2"
        >
          {PRESETS.map((preset) => {
            const selected = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={selected}
                aria-label={`Select ${preset.name}`}
                title={`${preset.name} (${preset.locale})`}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={cn(
                  "relative size-9 rounded-full flex items-center justify-center text-xs font-semibold transition-transform duration-150 cursor-pointer",
                  preset.avatarBg,
                  preset.avatarText,
                  selected
                    ? "scale-105"
                    : "opacity-70 hover:opacity-100 hover:scale-105",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="hero-speaker-ring"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 32 }
                    }
                    className="absolute -inset-1 rounded-full border-2 border-[#171a1d] dark:border-[#eef2f5]"
                  />
                )}
                <span>{preset.initials}</span>
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className="hidden md:flex size-9 rounded-full bg-[#171a1d] dark:bg-[#eef2f5] text-white dark:text-[#111519] items-center justify-center mt-0.5"
          >
            <WaveformIcon weight="bold" className="size-4" />
          </span>
        </div>

        {/* Right Interactive Script & Audition Card */}
        <div className="rounded-2xl bg-[#f7f9fb] dark:bg-white/[0.04] border border-black/[0.045] dark:border-white/[0.06] p-4 flex flex-col justify-between gap-3.5 text-left">
          <div
            key={activePreset.id}
            className="rounded-xl bg-white dark:bg-[#192028] border border-black/[0.05] dark:border-white/[0.07] p-3.5 shadow-[0_2px_8px_-3px_rgba(23,26,29,0.06)] space-y-2 animate-panel-swap"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs min-w-0">
                <span className="font-semibold text-foreground">
                  {activePreset.name}
                </span>
                <span className="font-mono text-[10.5px] text-muted-foreground truncate">
                  {activePreset.channel}
                </span>
              </div>
              <span className="font-mono text-[10.5px] text-muted-foreground shrink-0">
                {activePreset.locale}
              </span>
            </div>

            <p className="text-[12.5px] sm:text-[13px] text-foreground/90 leading-relaxed">
              <span className="text-[var(--sky-accent)] font-medium">
                @resonance
              </span>{" "}
              {activePreset.sampleLine}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div
                className="flex items-center gap-[2.5px] h-6 flex-1 max-w-[140px]"
                aria-hidden="true"
              >
                {activePreset.bars.map((bar, idx) => {
                  const barProgress = idx / activePreset.bars.length;
                  const active = isPlaying && barProgress <= progress;
                  const waveScale =
                    isPlaying && !prefersReducedMotion
                      ? 1 +
                        Math.sin(progress * Math.PI * 10 + idx * 0.85) * 0.16
                      : 1;

                  return (
                    <div
                      key={bar.id}
                      className={cn(
                        "flex-1 rounded-full transition-[height,background-color] duration-200",
                        active ? "bg-[var(--sky-accent)]" : "bg-foreground/15",
                      )}
                      style={{
                        height: `${Math.round(bar.height * 100)}%`,
                        transform: `scaleY(${waveScale.toFixed(3)})`,
                      }}
                    />
                  );
                })}
              </div>

              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.08] px-2.5 py-1 text-[10.5px] font-medium text-muted-foreground whitespace-nowrap">
                {isPlaying ? (
                  <>Playing {(progress * 3.2).toFixed(1)}s</>
                ) : (
                  <>
                    <CheckIcon
                      weight="bold"
                      className="size-3 text-[#4d7541] dark:text-[#8fbe82]"
                    />
                    Ready
                  </>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={
                isPlaying
                  ? `Pause ${activePreset.name} preview`
                  : `Play ${activePreset.name} preview`
              }
              className="size-9 rounded-xl bg-[#171a1d] dark:bg-[#eef2f5] text-white dark:text-[#111519] hover:opacity-90 active:scale-[0.96] transition-[opacity,transform] duration-150 flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
            >
              {isPlaying ? (
                <PauseIcon weight="fill" className="size-3.5" />
              ) : (
                <PlayIcon weight="fill" className="size-3.5 ml-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
