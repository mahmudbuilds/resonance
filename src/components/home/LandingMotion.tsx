"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";

const SMOOTH_SPRING = { stiffness: 120, damping: 24, mass: 0.5 };

export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-foreground/70 origin-left z-50 pointer-events-none"
    />
  );
}

interface HeroScrollStageProps {
  backdrop: ReactNode;
  header: ReactNode;
  copy: ReactNode;
  audition: ReactNode;
}

export function HeroScrollStage({
  backdrop,
  header,
  copy,
  audition,
}: HeroScrollStageProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, SMOOTH_SPRING);

  const frameScale = useTransform(smoothProgress, [0, 1], [1, 0.955]);
  const frameRadius = useTransform(smoothProgress, [0, 1], [26, 44]);
  const backdropY = useTransform(smoothProgress, [0, 1], ["0%", "14%"]);
  const backdropScale = useTransform(smoothProgress, [0, 1], [1, 1.12]);
  const copyY = useTransform(smoothProgress, [0, 1], [0, -56]);
  const copyOpacity = useTransform(smoothProgress, [0, 0.75], [1, 0.15]);
  const auditionY = useTransform(smoothProgress, [0, 1], [0, -24]);

  return (
    <div ref={containerRef} className="p-2 sm:p-3">
      <motion.section
        style={
          prefersReduced
            ? undefined
            : {
                scale: frameScale,
                borderRadius: frameRadius,
              }
        }
        className="relative overflow-hidden rounded-[22px] sm:rounded-[28px] min-h-[calc(100dvh-16px)] sm:min-h-[calc(100dvh-24px)] flex flex-col justify-between bg-[#d7e6f0] dark:bg-[#111820] will-change-transform"
      >
        <motion.div
          aria-hidden="true"
          style={
            prefersReduced
              ? undefined
              : {
                  y: backdropY,
                  scale: backdropScale,
                }
          }
          className="absolute inset-0 will-change-transform"
        >
          {backdrop}
        </motion.div>

        {header}

        <motion.div
          style={
            prefersReduced
              ? undefined
              : {
                  y: copyY,
                  opacity: copyOpacity,
                }
          }
          className="relative z-10 flex flex-col items-center text-center px-5 pt-8 sm:pt-12 pb-8 sm:pb-10 will-change-transform"
        >
          {copy}
        </motion.div>

        <motion.div
          style={prefersReduced ? undefined : { y: auditionY }}
          className="relative z-10 px-4 sm:px-8 pt-2 pb-4 sm:pb-0 animate-editorial-enter animate-stagger-3 will-change-transform"
        >
          {audition}
        </motion.div>
      </motion.section>
    </div>
  );
}

export interface MorphNavItem {
  href: string;
  label: string;
  active: boolean;
  icon: ReactNode;
}

export function MorphPillNav({ items }: { items: MorphNavItem[] }) {
  const defaultHref = items.find((i) => i.active)?.href ?? items[0]?.href ?? "";
  const [hoveredHref, setHoveredHref] = useState<string>(defaultHref);

  return (
    <nav
      aria-label="Workspace shortcuts"
      onMouseLeave={() => setHoveredHref(defaultHref)}
      className="hidden md:flex items-center gap-1 floating-pill-nav rounded-2xl p-1.5"
    >
      {items.map((item) => {
        const isHighlighted = hoveredHref === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            title={item.label}
            onMouseEnter={() => setHoveredHref(item.href)}
            onFocus={() => setHoveredHref(item.href)}
            className="relative size-9 rounded-xl flex items-center justify-center transition-colors"
          >
            {isHighlighted && (
              <motion.span
                layoutId="hero-morph-nav-pill"
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 32,
                }}
                className="absolute inset-0 rounded-xl bg-[#171a1d] dark:bg-[#eef2f5] shadow-xs"
              />
            )}
            <span
              className={
                isHighlighted
                  ? "relative z-10 text-white dark:text-[#111519] transition-colors"
                  : "relative z-10 text-[#3c4650] dark:text-[#aeb9c4] transition-colors"
              }
            >
              {item.icon}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

interface ScrollMorphSectionProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function ScrollMorphCard({
  children,
  className,
  delay = 0,
}: ScrollMorphSectionProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.965 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const WAVEFORM_BASE = [
  24, 42, 68, 36, 84, 58, 92, 46, 74, 30, 64, 88, 52, 96, 62, 40, 78, 50, 86,
  38, 66, 44, 72, 28,
];

const WAVEFORM_MORPHED = [
  52, 78, 38, 86, 44, 94, 56, 82, 34, 72, 90, 48, 84, 42, 96, 68, 36, 88, 54,
  76, 32, 80, 46, 60,
];

function MorphBar({
  base,
  target,
  progress,
}: {
  base: number;
  target: number;
  progress: ReturnType<typeof useSpring>;
}) {
  const height = useTransform(progress, [0, 0.5, 1], [base, target, base]);
  const heightPercent = useTransform(height, (v) => `${v}%`);

  return (
    <motion.span
      style={{ height: heightPercent }}
      className="flex-1 rounded-full bg-foreground/22 group-hover:bg-foreground/40 transition-colors will-change-[height]"
    />
  );
}

export function ScrollMorphWaveform() {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 20,
    mass: 0.4,
  });

  return (
    <div
      ref={ref}
      className="flex items-center justify-between gap-1 h-16 px-1"
      aria-hidden="true"
    >
      {WAVEFORM_BASE.map((base, index) =>
        prefersReduced ? (
          <span
            key={index}
            style={{ height: `${base}%` }}
            className="flex-1 rounded-full bg-foreground/20"
          />
        ) : (
          <MorphBar
            key={index}
            base={base}
            target={WAVEFORM_MORPHED[index]}
            progress={smoothProgress}
          />
        ),
      )}
    </div>
  );
}

interface ScrollParallaxColumnProps {
  children: ReactNode;
  className?: string;
  offset?: number;
}

export function ScrollParallaxColumn({
  children,
  className,
  offset = 24,
}: ScrollParallaxColumnProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, SMOOTH_SPRING);
  const y = useTransform(smooth, [0, 1], [offset, -offset]);

  return (
    <motion.div
      ref={ref}
      style={prefersReduced ? undefined : { y }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollLocaleRibbon({
  locales,
}: {
  locales: Array<{ code: string; label: string }>;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, SMOOTH_SPRING);
  const xRowOne = useTransform(smooth, [0, 1], ["0%", "-14%"]);
  const xRowTwo = useTransform(smooth, [0, 1], ["-14%", "0%"]);

  const reversed = [...locales].reverse();

  return (
    <div
      ref={ref}
      className="relative py-5 border-y border-border/70 bg-card/70 overflow-hidden space-y-3"
    >
      <motion.div
        style={prefersReduced ? undefined : { x: xRowOne }}
        className="flex w-max gap-3 will-change-transform"
      >
        {[...locales, ...locales].map((loc, idx) => (
          <div
            key={`row1-${loc.code}-${idx}`}
            className="rounded-xl border border-border/80 bg-background px-4 py-2 flex items-center gap-2.5 shrink-0"
          >
            <span className="font-mono text-xs font-medium text-[var(--sky-accent)]">
              {loc.code}
            </span>
            <span className="text-xs text-muted-foreground">{loc.label}</span>
          </div>
        ))}
      </motion.div>

      <motion.div
        style={prefersReduced ? undefined : { x: xRowTwo }}
        className="flex w-max gap-3 will-change-transform"
      >
        {[...reversed, ...reversed].map((loc, idx) => (
          <div
            key={`row2-${loc.code}-${idx}`}
            className="rounded-xl border border-border/80 bg-background px-4 py-2 flex items-center gap-2.5 shrink-0"
          >
            <span className="font-mono text-xs font-medium text-[var(--sky-accent)]">
              {loc.code}
            </span>
            <span className="text-xs text-muted-foreground">{loc.label}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

interface ClosingHorizonMorphProps {
  backdrop: ReactNode;
  children: ReactNode;
}

export function ClosingHorizonMorph({
  backdrop,
  children,
}: ClosingHorizonMorphProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  const smooth = useSpring(scrollYProgress, SMOOTH_SPRING);
  const scale = useTransform(smooth, [0, 1], [0.92, 1]);
  const borderRadius = useTransform(smooth, [0, 1], [44, 26]);
  const imageScale = useTransform(smooth, [0, 1], [1.14, 1.02]);
  const imageY = useTransform(smooth, [0, 1], ["-6%", "4%"]);

  return (
    <div ref={ref}>
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                scale,
                borderRadius,
              }
        }
        className="relative overflow-hidden rounded-[26px] border border-border/80 px-6 py-16 sm:px-12 sm:py-24 text-center bg-[#d7e6f0] dark:bg-[#121922] will-change-transform"
      >
        <motion.div
          aria-hidden="true"
          style={
            prefersReduced
              ? undefined
              : {
                  scale: imageScale,
                  y: imageY,
                }
          }
          className="absolute inset-0 will-change-transform"
        >
          {backdrop}
        </motion.div>

        {children}
      </motion.div>
    </div>
  );
}
