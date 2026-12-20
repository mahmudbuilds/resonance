import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const COMPACT_UNITS = [
  { threshold: 1e15, suffix: "Q" },
  { threshold: 1e12, suffix: "T" },
  { threshold: 1e9, suffix: "B" },
  { threshold: 1e6, suffix: "M" },
  { threshold: 1e3, suffix: "K" },
] as const;

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (abs >= 1e18) return `${sign}∞`;

  for (let i = 0; i < COMPACT_UNITS.length; i++) {
    const unit = COMPACT_UNITS[i];
    if (abs >= unit.threshold) {
      const scaled = abs / unit.threshold;
      if (scaled >= 999.5 && i > 0) {
        const next = COMPACT_UNITS[i - 1];
        return `${sign}1${next.suffix}`;
      }
      const formatted =
        scaled >= 100
          ? scaled.toFixed(0)
          : scaled.toFixed(1).replace(/\.0$/, "");
      return `${sign}${formatted}${unit.suffix}`;
    }
  }

  return Math.round(value).toLocaleString();
}
