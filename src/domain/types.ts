export type EpisodeStatus = 'confirmed' | 'estimated' | 'unknown';

export interface Episode {
  id: string;
  showId: string;
  seasonId: string;
  seasonNumber: number;
  episodeNumber: number;
  title?: string | null;
  runtimeMinutes: number;
  releaseDate?: string | null;
  status: EpisodeStatus;
}

export interface Show {
  id: string;
  slug: string;
  title: string;
  sortOrder: number;
  targetDate?: string | null;
}

export interface Season {
  id: string;
  showId: string;
  seasonNumber: number;
  status: EpisodeStatus;
}

export type WatchSource = 'tap' | 'manual' | 'import';

export interface WatchLog {
  id: string;
  watchedAt: string;
  episodeId: string;
  completionPercent: number;
  minutesWatched: number;
  source: WatchSource;
  notes?: string | null;
}

export interface PlanWindow {
  id: string;
  startsAt: string;
  endsAt?: string | null;
  allowedWeekdays: number[];
  longEpisodeDailyTarget: number;
  shortEpisodeDailyTarget: number;
  weeklyTarget?: number | null;
  priority: number;
}

export interface UserPreferences {
  timezone: string;
  theme: 'light' | 'dark' | 'system';
  showEpisodeTitles: boolean;
  includeEstimates: boolean;
  shortEpisodeThresholdMinutes: number;
  startDate: string;
  restWeekdays: number[];
}

export interface JourneyState {
  orderedEpisodes: Episode[];
  nextEpisode: Episode | null;
  completedEpisodeIds: string[];
  completedEquivalents: number;
  progressPercent: number;
}

export type ForecastPremise = 'observed-pace' | 'plan-pace' | 'no-pace';
export type ForecastConfidence = 'high' | 'medium' | 'low' | 'none';

export interface ForecastResult {
  estimatedEndDate: string | null;
  premise: ForecastPremise;
  remainingEquivalents: number;
  dailyPaceUsed: number | null;
  confidence: ForecastConfidence;
}
