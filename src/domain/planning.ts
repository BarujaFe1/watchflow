import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  isWithinInterval,
  parseISO,
  startOfWeek,
} from 'date-fns';

import type {
  Episode,
  ForecastConfidence,
  ForecastResult,
  PlanWindow,
  Season,
  Show,
  UserPreferences,
  WatchLog,
} from './types';

export interface ProgressResult {
  completedCount: number;
  eligibleCount: number;
  percent: number;
  minutesWatched: number;
  remainingCount: number;
  completedEquivalents: number;
  remainingEquivalents: number;
}

export interface BaselineDay {
  date: string;
  dailyCapacity: number;
  plannedCumulative: number;
}

export interface ObservedPace {
  dailyPace: number | null;
  periodDays: 30 | 90 | 'all' | null;
  sampleDays: number;
}

export interface CompletionProjectionParams {
  asOfDate: string;
  remainingEquivalents: number;
  observedDailyPace?: number | null;
  plannedDailyPace?: number | null;
}

export interface BaselineComparison {
  plannedEquivalents: number;
  actualEquivalents: number;
  differenceEquivalents: number;
  status: 'ahead' | 'behind' | 'on-track';
}

export interface ForecastScenarios {
  currentPace: ForecastResult;
  returnToPlan: ForecastResult;
  plusOneEpisodePerWeek: ForecastResult;
}

export interface DayWatchSummary {
  date: string;
  logs: WatchLog[];
  minutesWatched: number;
  uniqueEpisodes: number;
  completedEpisodes: number;
}

export interface CalendarDay {
  date: string;
  plannedCumulative: number;
  actualCumulative: number;
  plannedDailyCapacity: number;
  watchedMinutes: number;
}

const DEFAULT_LONG_DAILY_TARGET = 1.5;
const DEFAULT_SHORT_DAILY_TARGET = 2;
const EPSILON = 0.000001;

/**
 * Domain dates are plain `YYYY-MM-DD` dates in the caller's conceptual
 * calendar (normally America/Sao_Paulo). No timezone conversion occurs here.
 */
function dateOnly(value: string): string {
  return value.slice(0, 10);
}

function toDate(value: string): Date {
  return parseISO(dateOnly(value));
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function dateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let cursor = toDate(startDate);
  const end = toDate(endDate);
  while (cursor <= end) {
    dates.push(format(cursor, 'yyyy-MM-dd'));
    cursor = addDays(cursor, 1);
  }
  return dates;
}

export function isShortEpisode(runtimeMinutes: number, thresholdMinutes: number): boolean {
  return runtimeMinutes <= thresholdMinutes;
}

/**
 * Returns long-equivalent units. One unit is one long-episode slot; short
 * episodes consume `longTarget / shortTarget` units (0.75 with Felipe's plan).
 */
export function episodeEquivalent(
  runtimeMinutes: number,
  thresholdMinutes: number,
  longEpisodeDailyTarget = DEFAULT_LONG_DAILY_TARGET,
  shortEpisodeDailyTarget = DEFAULT_SHORT_DAILY_TARGET,
): number {
  if (longEpisodeDailyTarget <= 0 || shortEpisodeDailyTarget <= 0) {
    throw new RangeError('Episode targets must be greater than zero.');
  }
  return isShortEpisode(runtimeMinutes, thresholdMinutes)
    ? longEpisodeDailyTarget / shortEpisodeDailyTarget
    : 1;
}

export function getActiveWindow(windows: readonly PlanWindow[], date: string): PlanWindow | null {
  const day = toDate(date);
  const matches = windows.filter((window) => {
    const startsAt = toDate(window.startsAt);
    const endsAt = window.endsAt ? toDate(window.endsAt) : undefined;
    return day >= startsAt && (!endsAt || day <= endsAt);
  });
  return matches.sort((left, right) => right.priority - left.priority)[0] ?? null;
}

function eligibleDaysInWeek(window: PlanWindow, date: string): number {
  const weekStart = startOfWeek(toDate(date), { weekStartsOn: 0 });
  const weekEnd = endOfWeek(toDate(date), { weekStartsOn: 0 });
  return dateRange(format(weekStart, 'yyyy-MM-dd'), format(weekEnd, 'yyyy-MM-dd'))
    .filter((candidate) => window.allowedWeekdays.includes(toDate(candidate).getDay())).length;
}

export function dailyCapacityEquivalents(
  window: PlanWindow | null,
  date: string,
  thresholdMinutes: number,
): number {
  void thresholdMinutes;
  if (!window || !window.allowedWeekdays.includes(toDate(date).getDay())) {
    return 0;
  }
  if (window.weeklyTarget != null) {
    const eligibleDays = eligibleDaysInWeek(window, date);
    return eligibleDays === 0 ? 0 : window.weeklyTarget / eligibleDays;
  }
  return window.longEpisodeDailyTarget;
}

export function getOrderedEpisodes(
  shows: readonly Show[],
  seasons: readonly Season[],
  episodes: readonly Episode[],
): Episode[] {
  const showOrder = new Map(shows.map((show) => [show.id, show.sortOrder]));
  const seasonsById = new Map(seasons.map((season) => [season.id, season]));

  return episodes
    .filter((episode) => {
      const season = seasonsById.get(episode.seasonId);
      return season?.status !== 'unknown' && episode.status !== 'unknown';
    })
    .slice()
    .sort((left, right) =>
      (showOrder.get(left.showId) ?? Number.MAX_SAFE_INTEGER) - (showOrder.get(right.showId) ?? Number.MAX_SAFE_INTEGER)
      || left.seasonNumber - right.seasonNumber
      || left.episodeNumber - right.episodeNumber,
    );
}

function isEligibleEpisode(episode: Episode, includeEstimates: boolean): boolean {
  return episode.status === 'confirmed' || (includeEstimates && episode.status === 'estimated');
}

function completionByEpisode(logs: readonly WatchLog[]): Map<string, number> {
  const completions = new Map<string, number>();
  for (const log of logs) {
    const completion = clamp(log.completionPercent, 0, 100);
    completions.set(log.episodeId, Math.max(completions.get(log.episodeId) ?? 0, completion));
  }
  return completions;
}

export function getNextEpisode(
  orderedEpisodes: readonly Episode[],
  logs: readonly WatchLog[],
  includeEstimates: boolean,
): Episode | null {
  const completions = completionByEpisode(logs);
  return orderedEpisodes.find(
    (episode) => isEligibleEpisode(episode, includeEstimates) && (completions.get(episode.id) ?? 0) < 100,
  ) ?? null;
}

export function computeProgress(
  episodes: readonly Episode[],
  logs: readonly WatchLog[],
  includeEstimates: boolean,
  shortEpisodeThresholdMinutes = 45,
): ProgressResult {
  const eligibleEpisodes = episodes.filter((episode) => isEligibleEpisode(episode, includeEstimates));
  const completions = completionByEpisode(logs);
  const totalEquivalents = eligibleEpisodes.reduce(
    (total, episode) => total + episodeEquivalent(episode.runtimeMinutes, shortEpisodeThresholdMinutes),
    0,
  );
  const completedEquivalents = eligibleEpisodes.reduce((total, episode) => {
    const completion = completions.get(episode.id) ?? 0;
    return total + episodeEquivalent(episode.runtimeMinutes, shortEpisodeThresholdMinutes) * (completion / 100);
  }, 0);
  const completedCount = eligibleEpisodes.filter((episode) => (completions.get(episode.id) ?? 0) >= 100).length;
  const eligibleIds = new Set(eligibleEpisodes.map((episode) => episode.id));
  const minutesWatched = logs.reduce(
    (total, log) => total + (eligibleIds.has(log.episodeId) ? Math.max(0, log.minutesWatched) : 0),
    0,
  );

  return {
    completedCount,
    eligibleCount: eligibleEpisodes.length,
    percent: totalEquivalents === 0 ? 0 : (completedEquivalents / totalEquivalents) * 100,
    minutesWatched,
    remainingCount: eligibleEpisodes.length - completedCount,
    completedEquivalents,
    remainingEquivalents: Math.max(0, totalEquivalents - completedEquivalents),
  };
}

export function buildBaselineSchedule(
  startDate: string,
  windows: readonly PlanWindow[],
  episodes: readonly Episode[],
  preferences: Pick<UserPreferences, 'shortEpisodeThresholdMinutes' | 'includeEstimates'>,
): BaselineDay[] {
  const eligibleEpisodes = episodes.filter((episode) => isEligibleEpisode(episode, preferences.includeEstimates));
  const totalEquivalents = eligibleEpisodes.reduce(
    (total, episode) => total + episodeEquivalent(episode.runtimeMinutes, preferences.shortEpisodeThresholdMinutes),
    0,
  );
  const lastWindowDate = windows
    .map((window) => window.endsAt)
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);
  if (totalEquivalents === 0 || !lastWindowDate || toDate(lastWindowDate) < toDate(startDate)) {
    return [];
  }

  const schedule: BaselineDay[] = [];
  let cumulative = 0;
  for (const date of dateRange(startDate, lastWindowDate)) {
    const capacity = dailyCapacityEquivalents(
      getActiveWindow(windows, date),
      date,
      preferences.shortEpisodeThresholdMinutes,
    );
    cumulative = Math.min(totalEquivalents, cumulative + capacity);
    schedule.push({ date, dailyCapacity: capacity, plannedCumulative: cumulative });
  }
  return schedule;
}

function percentile(sortedValues: readonly number[], proportion: number): number {
  if (sortedValues.length === 0) return 0;
  const index = (sortedValues.length - 1) * proportion;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (index - lower);
}

function dailyProgressIncrements(
  logs: readonly WatchLog[],
  episodes: readonly Episode[],
  thresholdMinutes: number,
): Map<string, number> {
  const episodeById = new Map(episodes.map((episode) => [episode.id, episode]));
  const orderedLogs = logs.slice().sort((left, right) => left.watchedAt.localeCompare(right.watchedAt));
  const completion = new Map<string, number>();
  const increments = new Map<string, number>();

  for (const log of orderedLogs) {
    const episode = episodeById.get(log.episodeId);
    if (!episode) continue;
    const nextCompletion = clamp(log.completionPercent, 0, 100);
    const previousCompletion = completion.get(log.episodeId) ?? 0;
    if (nextCompletion <= previousCompletion) continue;
    const increment = ((nextCompletion - previousCompletion) / 100)
      * episodeEquivalent(episode.runtimeMinutes, thresholdMinutes);
    const day = dateOnly(log.watchedAt);
    increments.set(day, (increments.get(day) ?? 0) + increment);
    completion.set(log.episodeId, nextCompletion);
  }
  return increments;
}

export function computeObservedPace(
  logs: readonly WatchLog[],
  episodes: readonly Episode[],
  asOfDate: string,
  shortEpisodeThresholdMinutes = 45,
): ObservedPace {
  const increments = dailyProgressIncrements(logs, episodes, shortEpisodeThresholdMinutes);
  const historicalDays = [...increments.keys()].filter((date) => date <= asOfDate).sort();
  if (historicalDays.length === 0) return { dailyPace: null, periodDays: null, sampleDays: 0 };

  const asOf = toDate(asOfDate);
  const candidatePeriods: Array<30 | 90 | 'all'> = [30, 90, 'all'];
  for (const period of candidatePeriods) {
    const start = period === 'all'
      ? historicalDays[0]
      : format(addDays(asOf, -(period - 1)), 'yyyy-MM-dd');
    const days = dateRange(start, asOfDate);
    const values = days.map((date) => increments.get(date) ?? 0);
    if (values.every((value) => value === 0)) continue;
    const sorted = values.slice().sort((left, right) => left - right);
    const lower = percentile(sorted, 0.05);
    const upper = percentile(sorted, 0.95);
    const weightedTotal = values.reduce((total, value, index) => total + clamp(value, lower, upper) * (index + 1), 0);
    const weight = values.reduce((total, _value, index) => total + index + 1, 0);
    return { dailyPace: weight === 0 ? null : weightedTotal / weight, periodDays: period, sampleDays: days.length };
  }
  return { dailyPace: null, periodDays: null, sampleDays: 0 };
}

function confidenceForPace(pace: number | null, observed: boolean): ForecastConfidence {
  if (pace == null || pace <= 0) return 'none';
  return observed ? 'medium' : 'low';
}

export function projectCompletion(params: CompletionProjectionParams): ForecastResult {
  const remainingEquivalents = Math.max(0, params.remainingEquivalents);
  const observedPace = params.observedDailyPace != null && params.observedDailyPace > 0
    ? params.observedDailyPace
    : null;
  const plannedPace = params.plannedDailyPace != null && params.plannedDailyPace > 0
    ? params.plannedDailyPace
    : null;
  const dailyPaceUsed = observedPace ?? plannedPace;
  const premise = observedPace ? 'observed-pace' : plannedPace ? 'plan-pace' : 'no-pace';

  return {
    estimatedEndDate: remainingEquivalents === 0
      ? asOfDateOnly(params.asOfDate)
      : dailyPaceUsed == null
        ? null
        : format(addDays(toDate(params.asOfDate), Math.ceil(remainingEquivalents / dailyPaceUsed) - 1), 'yyyy-MM-dd'),
    premise,
    remainingEquivalents,
    dailyPaceUsed,
    confidence: confidenceForPace(dailyPaceUsed, premise === 'observed-pace'),
  };
}

function asOfDateOnly(value: string): string {
  return format(toDate(value), 'yyyy-MM-dd');
}

export function compareToBaseline(
  baseline: readonly BaselineDay[],
  actualCompleted: number,
  asOfDate: string,
): BaselineComparison {
  const plannedEquivalents = baseline
    .filter((day) => day.date <= asOfDate)
    .at(-1)?.plannedCumulative ?? 0;
  const differenceEquivalents = actualCompleted - plannedEquivalents;
  return {
    plannedEquivalents,
    actualEquivalents: actualCompleted,
    differenceEquivalents,
    status: Math.abs(differenceEquivalents) < EPSILON
      ? 'on-track'
      : differenceEquivalents > 0 ? 'ahead' : 'behind',
  };
}

export function buildScenarios(params: CompletionProjectionParams): ForecastScenarios {
  const planPace = params.plannedDailyPace ?? null;
  return {
    currentPace: projectCompletion(params),
    returnToPlan: projectCompletion({ ...params, observedDailyPace: null }),
    plusOneEpisodePerWeek: projectCompletion({
      ...params,
      observedDailyPace: null,
      plannedDailyPace: (planPace ?? 0) + (1 / 7),
    }),
  };
}

export function getDayWatchSummary(logs: readonly WatchLog[], date: string): DayWatchSummary {
  const dayLogs = logs.filter((log) => dateOnly(log.watchedAt) === date);
  return {
    date,
    logs: dayLogs,
    minutesWatched: dayLogs.reduce((total, log) => total + Math.max(0, log.minutesWatched), 0),
    uniqueEpisodes: new Set(dayLogs.map((log) => log.episodeId)).size,
    completedEpisodes: new Set(dayLogs.filter((log) => clamp(log.completionPercent, 0, 100) >= 100).map((log) => log.episodeId)).size,
  };
}

export function buildCalendarDays(
  startDate: string,
  endDate: string,
  baseline: readonly BaselineDay[],
  logs: readonly WatchLog[],
  episodes: readonly Episode[],
  shortEpisodeThresholdMinutes = 45,
): CalendarDay[] {
  const baselineByDate = new Map(baseline.map((day) => [day.date, day]));
  const increments = dailyProgressIncrements(logs, episodes, shortEpisodeThresholdMinutes);
  let actualCumulative = 0;
  return dateRange(startDate, endDate).map((date) => {
    actualCumulative += increments.get(date) ?? 0;
    const planned = baselineByDate.get(date);
    return {
      date,
      plannedCumulative: planned?.plannedCumulative ?? 0,
      plannedDailyCapacity: planned?.dailyCapacity ?? 0,
      actualCumulative,
      watchedMinutes: getDayWatchSummary(logs, date).minutesWatched,
    };
  });
}

export function isDateInWindow(window: PlanWindow, date: string): boolean {
  const day = toDate(date);
  return isWithinInterval(day, {
    start: toDate(window.startsAt),
    end: window.endsAt ? toDate(window.endsAt) : new Date(8640000000000000),
  });
}

export function daysBetween(startDate: string, endDate: string): number {
  return differenceInCalendarDays(toDate(endDate), toDate(startDate));
}
