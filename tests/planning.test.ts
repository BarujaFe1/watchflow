import { describe, expect, it } from 'vitest';

import { DEFAULT_CATALOG, DEFAULT_PLAN_WINDOWS, DEFAULT_PREFERENCES } from '../src/domain/catalog';
import {
  buildBaselineSchedule,
  buildScenarios,
  compareToBaseline,
  computeObservedPace,
  computeProgress,
  dailyCapacityEquivalents,
  episodeEquivalent,
  getActiveWindow,
  getNextEpisode,
  getOrderedEpisodes,
  isShortEpisode,
  projectCompletion,
} from '../src/domain/planning';
import type { WatchLog } from '../src/domain/types';

const ordered = getOrderedEpisodes(
  DEFAULT_CATALOG.shows,
  DEFAULT_CATALOG.seasons,
  DEFAULT_CATALOG.episodes,
);

describe('episode classification', () => {
  it('treats episodes up to threshold as short', () => {
    expect(isShortEpisode(45, 45)).toBe(true);
    expect(isShortEpisode(46, 45)).toBe(false);
  });

  it('maps short episodes to fractional long-equivalents', () => {
    expect(episodeEquivalent(40, 45, 1.5, 2)).toBe(0.75);
    expect(episodeEquivalent(60, 45, 1.5, 2)).toBe(1);
  });
});

describe('plan windows and capacity', () => {
  it('returns zero capacity on Saturday rest days', () => {
    const window = getActiveWindow(DEFAULT_PLAN_WINDOWS, '2026-07-11');
    expect(window?.id).toBe('felipe-summer-2026');
    expect(dailyCapacityEquivalents(window, '2026-07-11', 45)).toBe(0);
  });

  it('uses 1.5 long-equivalent daily capacity on eligible fast days', () => {
    const window = getActiveWindow(DEFAULT_PLAN_WINDOWS, '2026-07-10');
    expect(dailyCapacityEquivalents(window, '2026-07-10', 45)).toBe(1.5);
  });

  it('spreads weekly target across eligible weekdays', () => {
    const window = getActiveWindow(DEFAULT_PLAN_WINDOWS, '2026-08-05');
    expect(window?.weeklyTarget).toBe(1.5);
    expect(dailyCapacityEquivalents(window, '2026-08-05', 45)).toBeCloseTo(1.5 / 7, 5);
  });
});

describe('ordering and progress', () => {
  it('starts the journey on Game of Thrones S01E01', () => {
    const next = getNextEpisode(ordered, [], false);
    expect(next?.id).toBe('got-s01e01');
  });

  it('respects show order and partial completion', () => {
    const logs: WatchLog[] = [{
      id: 'log-1',
      episodeId: 'got-s01e01',
      watchedAt: '2026-07-10',
      completionPercent: 50,
      minutesWatched: 30,
      source: 'manual',
    }];
    expect(getNextEpisode(ordered, logs, false)?.id).toBe('got-s01e01');
    const progress = computeProgress(ordered, logs, false);
    expect(progress.completedCount).toBe(0);
    expect(progress.completedEquivalents).toBeCloseTo(0.5, 5);
  });

  it('advances after full completion', () => {
    const logs: WatchLog[] = [{
      id: 'log-1',
      episodeId: 'got-s01e01',
      watchedAt: '2026-07-10',
      completionPercent: 100,
      minutesWatched: 57,
      source: 'tap',
    }];
    expect(getNextEpisode(ordered, logs, false)?.id).toBe('got-s01e02');
  });

  it('excludes unknown and estimated episodes by default', () => {
    const withEstimated = [
      ...ordered,
      {
        id: 'from-s05e01',
        showId: 'from',
        seasonId: 'from-s05',
        seasonNumber: 5,
        episodeNumber: 1,
        runtimeMinutes: 50,
        status: 'estimated' as const,
      },
    ];
    const progressDefault = computeProgress(withEstimated, [], false);
    const progressWithEstimates = computeProgress(withEstimated, [], true);
    expect(progressWithEstimates.eligibleCount).toBe(progressDefault.eligibleCount + 1);
  });

  it('seeds the expected catalog sizes', () => {
    expect(DEFAULT_CATALOG.episodes.filter((e) => e.showId === 'got')).toHaveLength(73);
    expect(DEFAULT_CATALOG.episodes.filter((e) => e.showId === 'hotd')).toHaveLength(18);
    expect(DEFAULT_CATALOG.episodes.filter((e) => e.showId === 'kot7k')).toHaveLength(6);
    expect(DEFAULT_CATALOG.episodes.filter((e) => e.showId === 'from')).toHaveLength(40);
  });
});

describe('forecast engine', () => {
  it('falls back to plan pace without history', () => {
    const progress = computeProgress(ordered, [], false);
    const forecast = projectCompletion({
      asOfDate: '2026-07-10',
      remainingEquivalents: progress.remainingEquivalents,
      plannedDailyPace: 1.5,
    });
    expect(forecast.premise).toBe('plan-pace');
    expect(forecast.estimatedEndDate).not.toBeNull();
  });

  it('uses observed pace after enough history and winsorizes outliers', () => {
    const logs: WatchLog[] = Array.from({ length: 10 }, (_, index) => ({
      id: `log-${index}`,
      episodeId: ordered[index].id,
      watchedAt: `2026-07-${String(10 + index).padStart(2, '0')}`,
      completionPercent: 100,
      minutesWatched: ordered[index].runtimeMinutes,
      source: 'tap' as const,
    }));
    logs.push({
      id: 'outlier',
      episodeId: ordered[10].id,
      watchedAt: '2026-07-20',
      completionPercent: 100,
      minutesWatched: ordered[10].runtimeMinutes,
      source: 'tap',
    });
    // Extra binge day
    for (let i = 11; i < 20; i += 1) {
      logs.push({
        id: `binge-${i}`,
        episodeId: ordered[i].id,
        watchedAt: '2026-07-20',
        completionPercent: 100,
        minutesWatched: ordered[i].runtimeMinutes,
        source: 'manual',
      });
    }
    const pace = computeObservedPace(logs, ordered, '2026-07-20');
    expect(pace.dailyPace).not.toBeNull();
    expect(pace.periodDays).toBe(30);
  });

  it('compares baseline against reality without punitive language data', () => {
    const baseline = buildBaselineSchedule(
      DEFAULT_PREFERENCES.startDate,
      DEFAULT_PLAN_WINDOWS,
      ordered,
      DEFAULT_PREFERENCES,
    );
    expect(baseline[0]?.date).toBe('2026-07-10');
    const comparison = compareToBaseline(baseline, 0, '2026-07-10');
    expect(comparison.status).toBe('behind');
    expect(comparison.differenceEquivalents).toBeLessThan(0);
  });

  it('builds alternative scenarios', () => {
    const scenarios = buildScenarios({
      asOfDate: '2026-07-10',
      remainingEquivalents: 100,
      observedDailyPace: 1,
      plannedDailyPace: 1.5,
    });
    expect(scenarios.currentPace.premise).toBe('observed-pace');
    expect(scenarios.returnToPlan.premise).toBe('plan-pace');
    expect(scenarios.plusOneEpisodePerWeek.dailyPaceUsed).toBeCloseTo(1.5 + 1 / 7, 5);
  });
});
