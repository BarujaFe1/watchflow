import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = Math.round(total % 60);
  if (hours <= 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export function formatEquivalents(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
}

export function episodeLabel(
  seasonNumber: number,
  episodeNumber: number,
  title?: string | null,
  showTitles = false,
): string {
  const base = `T${String(seasonNumber).padStart(2, '0')} · E${String(episodeNumber).padStart(2, '0')}`;
  if (showTitles && title) return `${base} — ${title}`;
  return base;
}
