import { z } from 'zod';

import { DEFAULT_CATALOG, DEFAULT_PLAN_WINDOWS, DEFAULT_PREFERENCES } from '@/domain/catalog';
import type {
  Episode,
  PlanWindow,
  Season,
  Show,
  UserPreferences,
  WatchLog,
} from '@/domain/types';

export const STORAGE_KEY = 'watchflow:v1';

export interface AppData {
  version: 1;
  onboarded: boolean;
  preferences: UserPreferences;
  shows: Show[];
  seasons: Season[];
  episodes: Episode[];
  planWindows: PlanWindow[];
  logs: WatchLog[];
  createdAt: string;
  updatedAt: string;
}

const preferencesSchema = z.object({
  timezone: z.string(),
  theme: z.enum(['light', 'dark', 'system']),
  showEpisodeTitles: z.boolean(),
  includeEstimates: z.boolean(),
  shortEpisodeThresholdMinutes: z.number().positive(),
  startDate: z.string(),
  restWeekdays: z.array(z.number().int().min(0).max(6)),
});

const appDataSchema = z.object({
  version: z.literal(1),
  onboarded: z.boolean(),
  preferences: preferencesSchema,
  shows: z.array(z.any()),
  seasons: z.array(z.any()),
  episodes: z.array(z.any()),
  planWindows: z.array(z.any()),
  logs: z.array(z.any()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export function createInitialData(overrides?: Partial<Pick<AppData, 'preferences' | 'planWindows'>>): AppData {
  const now = new Date().toISOString();
  return {
    version: 1,
    onboarded: false,
    preferences: { ...DEFAULT_PREFERENCES, ...overrides?.preferences },
    shows: structuredClone(DEFAULT_CATALOG.shows),
    seasons: structuredClone(DEFAULT_CATALOG.seasons),
    episodes: structuredClone(DEFAULT_CATALOG.episodes),
    planWindows: structuredClone(overrides?.planWindows ?? DEFAULT_PLAN_WINDOWS),
    logs: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function loadAppData(): AppData | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = appDataSchema.parse(JSON.parse(raw));
    return parsed as AppData;
  } catch {
    return null;
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === 'undefined') return;
  const next = { ...data, updatedAt: new Date().toISOString() };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function clearAppData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function exportJson(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function importJson(raw: string): AppData {
  const parsed = appDataSchema.parse(JSON.parse(raw));
  return parsed as AppData;
}

export function exportCsv(data: AppData): string {
  const episodeById = new Map(data.episodes.map((episode) => [episode.id, episode]));
  const showById = new Map(data.shows.map((show) => [show.id, show]));
  const header = 'watchedAt,show,season,episode,completionPercent,minutesWatched,source';
  const rows = data.logs.map((log) => {
    const episode = episodeById.get(log.episodeId);
    const show = episode ? showById.get(episode.showId) : undefined;
    return [
      log.watchedAt,
      show?.title ?? '',
      episode?.seasonNumber ?? '',
      episode?.episodeNumber ?? '',
      log.completionPercent,
      log.minutesWatched,
      log.source,
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}
