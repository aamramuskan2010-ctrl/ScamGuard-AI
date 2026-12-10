import clsx, { type ClassValue } from 'clsx';
import type { RiskLevel, ScanKind } from './types';

export const cn = (...inputs: ClassValue[]): string => clsx(inputs);

export const RISK_META: Record<
  RiskLevel,
  { label: string; text: string; bg: string; border: string; ring: string; bar: string; glow: string; hex: string }
> = {
  low: {
    label: 'Low risk',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-400/30',
    ring: 'ring-emerald-400/30',
    bar: 'bg-emerald-400',
    glow: 'shadow-[0_0_40px_-12px_rgba(52,211,153,0.7)]',
    hex: '#34d399',
  },
  medium: {
    label: 'Medium risk',
    text: 'text-amber-300',
    bg: 'bg-amber-500/10',
    border: 'border-amber-400/30',
    ring: 'ring-amber-400/30',
    bar: 'bg-amber-400',
    glow: 'shadow-[0_0_40px_-12px_rgba(251,191,36,0.7)]',
    hex: '#fbbf24',
  },
  high: {
    label: 'High risk',
    text: 'text-orange-300',
    bg: 'bg-orange-500/10',
    border: 'border-orange-400/30',
    ring: 'ring-orange-400/30',
    bar: 'bg-orange-400',
    glow: 'shadow-[0_0_40px_-12px_rgba(251,146,60,0.7)]',
    hex: '#fb923c',
  },
  critical: {
    label: 'Critical risk',
    text: 'text-red-300',
    bg: 'bg-red-500/10',
    border: 'border-red-400/30',
    ring: 'ring-red-400/30',
    bar: 'bg-red-400',
    glow: 'shadow-[0_0_40px_-12px_rgba(248,113,113,0.75)]',
    hex: '#f87171',
  },
};

export const KIND_META: Record<ScanKind, { label: string; short: string }> = {
  message: { label: 'Message scan', short: 'Message' },
  url: { label: 'URL scan', short: 'URL' },
  email: { label: 'Email scan', short: 'Email' },
  screenshot: { label: 'Screenshot scan', short: 'Screenshot' },
  offer: { label: 'Offer scan', short: 'Offer' },
};

export const SOURCE_META: Record<string, { label: string; className: string }> = {
  observed: { label: 'Observed', className: 'text-sky-300 bg-sky-500/10 border-sky-400/30' },
  heuristic: { label: 'Heuristic', className: 'text-violet-300 bg-violet-500/10 border-violet-400/30' },
  ai: { label: 'AI', className: 'text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-400/30' },
  external: { label: 'External', className: 'text-red-300 bg-red-500/10 border-red-400/30' },
};

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function riskFromScore(score: number): RiskLevel {
  if (score >= 85) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

export function truncate(text: string, max = 120): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Validate a URL without navigating to it (client-side sanity check only). */
export function looksLikeHttpUrl(value: string): boolean {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname.includes('.')) && !/\s/.test(url.hostname);
  } catch {
    return false;
  }
}
