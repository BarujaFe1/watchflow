'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { computeProgress, getNextEpisode, getOrderedEpisodes } from '@/domain/planning';
import type { Episode, PlanWindow, UserPreferences } from '@/domain/types';
import { todayInTimezone } from '@/lib/dates';
import {
  clearAppData,
  createId,
  createInitialData,
  importJson,
  loadAppData,
  saveAppData,
  type AppData,
} from './storage';

type Store = {
  data: AppData;
  hydrated: boolean;
  onboard: () => void;
  markWatched: (episodeId: string) => void;
  markMultiple: (episodeIds: string[]) => void;
  setPartialProgress: (episodeId: string, percent: number, minutes?: number) => void;
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  updatePlanWindows: (planWindows: PlanWindow[]) => void;
  updateCatalog: (catalog: Partial<Pick<AppData, 'shows' | 'seasons' | 'episodes'>>) => void;
  importData: (raw: string) => void;
  resetAll: () => void;
  orderedEpisodes: Episode[];
  nextEpisode: Episode | null;
  progress: ReturnType<typeof computeProgress>;
};

const StoreContext = createContext<Store | null>(null);

export function WatchflowProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => createInitialData());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setData(loadAppData() ?? createInitialData());
    setHydrated(true);
  }, []);

  const update = useCallback((recipe: (current: AppData) => AppData) => {
    setData((current) => {
      const next = recipe(current);
      saveAppData(next);
      return next;
    });
  }, []);

  const appendLogs = useCallback(
    (
      entries: Array<{ episodeId: string; completionPercent: number; minutesWatched: number }>,
    ) => {
      update((current) => {
        const watchedAt = todayInTimezone(current.preferences.timezone);
        return {
          ...current,
          logs: [
            ...current.logs,
            ...entries.map((entry) => ({
              id: createId('log'),
              watchedAt,
              episodeId: entry.episodeId,
              completionPercent: entry.completionPercent,
              minutesWatched: entry.minutesWatched,
              source: 'tap' as const,
            })),
          ],
        };
      });
    },
    [update],
  );

  const orderedEpisodes = useMemo(
    () => getOrderedEpisodes(data.shows, data.seasons, data.episodes),
    [data.episodes, data.seasons, data.shows],
  );

  const progress = useMemo(
    () =>
      computeProgress(
        orderedEpisodes,
        data.logs,
        data.preferences.includeEstimates,
        data.preferences.shortEpisodeThresholdMinutes,
      ),
    [data.logs, data.preferences.includeEstimates, data.preferences.shortEpisodeThresholdMinutes, orderedEpisodes],
  );

  const value = useMemo<Store>(
    () => ({
      data,
      hydrated,
      orderedEpisodes,
      progress,
      nextEpisode: getNextEpisode(orderedEpisodes, data.logs, data.preferences.includeEstimates),
      onboard: () => update((current) => ({ ...current, onboarded: true })),
      markWatched: (id) => {
        const episode = data.episodes.find((item) => item.id === id);
        if (episode) appendLogs([{ episodeId: id, completionPercent: 100, minutesWatched: episode.runtimeMinutes }]);
      },
      markMultiple: (ids) => {
        const entries = ids.flatMap((id) => {
          const episode = data.episodes.find((item) => item.id === id);
          return episode
            ? [{ episodeId: id, completionPercent: 100, minutesWatched: episode.runtimeMinutes }]
            : [];
        });
        if (entries.length) appendLogs(entries);
      },
      setPartialProgress: (id, percent, minutes) => {
        const episode = data.episodes.find((item) => item.id === id);
        if (!episode) return;
        appendLogs([
          {
            episodeId: id,
            completionPercent: Math.max(0, Math.min(100, percent)),
            minutesWatched: minutes ?? Math.round((episode.runtimeMinutes * percent) / 100),
          },
        ]);
      },
      updatePreferences: (preferences) =>
        update((current) => ({
          ...current,
          preferences: { ...current.preferences, ...preferences },
        })),
      updatePlanWindows: (planWindows) => update((current) => ({ ...current, planWindows })),
      updateCatalog: (catalog) => update((current) => ({ ...current, ...catalog })),
      importData: (raw) => update(() => importJson(raw)),
      resetAll: () => {
        clearAppData();
        setData(createInitialData());
      },
    }),
    [appendLogs, data, hydrated, orderedEpisodes, progress, update],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useWatchflow() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useWatchflow deve estar dentro de WatchflowProvider');
  return store;
}
