import type { Episode, PlanWindow, Season, Show, UserPreferences } from './types';

interface SeriesDefinition {
  id: string;
  slug: string;
  title: string;
  sortOrder: number;
  episodeCounts: number[];
  runtimes: (seasonNumber: number, episodeNumber: number) => number;
}

function createSeries(definition: SeriesDefinition): {
  shows: Show[];
  seasons: Season[];
  episodes: Episode[];
} {
  const shows: Show[] = [{
    id: definition.id,
    slug: definition.slug,
    title: definition.title,
    sortOrder: definition.sortOrder,
  }];
  const seasons: Season[] = [];
  const episodes: Episode[] = [];

  definition.episodeCounts.forEach((episodeCount, seasonIndex) => {
    const seasonNumber = seasonIndex + 1;
    const seasonId = `${definition.id}-s${String(seasonNumber).padStart(2, '0')}`;
    seasons.push({
      id: seasonId,
      showId: definition.id,
      seasonNumber,
      status: 'confirmed',
    });

    for (let episodeNumber = 1; episodeNumber <= episodeCount; episodeNumber += 1) {
      episodes.push({
        id: `${definition.id}-s${String(seasonNumber).padStart(2, '0')}e${String(episodeNumber).padStart(2, '0')}`,
        showId: definition.id,
        seasonId,
        seasonNumber,
        episodeNumber,
        title: null,
        runtimeMinutes: definition.runtimes(seasonNumber, episodeNumber),
        status: 'confirmed',
      });
    }
  });

  return { shows, seasons, episodes };
}

const gameOfThrones = createSeries({
  id: 'got',
  slug: 'game-of-thrones',
  title: 'Game of Thrones',
  sortOrder: 1,
  episodeCounts: [10, 10, 10, 10, 10, 10, 7, 6],
  runtimes: (seasonNumber, episodeNumber) => [57, 58, 59, 60, 61, 62, 67, 70][seasonNumber - 1] + ((episodeNumber % 3) - 1),
});

const houseOfTheDragon = createSeries({
  id: 'hotd',
  slug: 'house-of-the-dragon',
  title: 'House of the Dragon',
  sortOrder: 2,
  episodeCounts: [10, 8],
  runtimes: (_seasonNumber, episodeNumber) => 64 + (episodeNumber % 3),
});

const knightOfSevenKingdoms = createSeries({
  id: 'kot7k',
  slug: 'knight-of-seven-kingdoms',
  title: 'O Cavaleiro dos Sete Reinos',
  sortOrder: 3,
  episodeCounts: [6],
  runtimes: (_seasonNumber, episodeNumber) => [38, 40, 35, 42, 36, 41][episodeNumber - 1],
});

const from = createSeries({
  id: 'from',
  slug: 'from',
  title: 'From',
  sortOrder: 4,
  episodeCounts: [10, 10, 10, 10],
  runtimes: (_seasonNumber, episodeNumber) => 51 + (episodeNumber % 3),
});

export const DEFAULT_CATALOG: {
  shows: Show[];
  seasons: Season[];
  episodes: Episode[];
} = {
  shows: [...gameOfThrones.shows, ...houseOfTheDragon.shows, ...knightOfSevenKingdoms.shows, ...from.shows],
  seasons: [...gameOfThrones.seasons, ...houseOfTheDragon.seasons, ...knightOfSevenKingdoms.seasons, ...from.seasons],
  episodes: [...gameOfThrones.episodes, ...houseOfTheDragon.episodes, ...knightOfSevenKingdoms.episodes, ...from.episodes],
};

export const DEFAULT_PLAN_WINDOWS: PlanWindow[] = [
  {
    id: 'felipe-summer-2026',
    startsAt: '2026-07-10',
    endsAt: '2026-08-02',
    allowedWeekdays: [0, 1, 2, 3, 4, 5],
    longEpisodeDailyTarget: 1.5,
    shortEpisodeDailyTarget: 2,
    priority: 1,
  },
  {
    id: 'felipe-weekly-2026',
    startsAt: '2026-08-03',
    endsAt: '2026-12-13',
    allowedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    longEpisodeDailyTarget: 1.5,
    shortEpisodeDailyTarget: 2,
    weeklyTarget: 1.5,
    priority: 2,
  },
  {
    id: 'felipe-winter-2026',
    startsAt: '2026-12-14',
    endsAt: '2027-02-15',
    allowedWeekdays: [0, 1, 2, 3, 4, 5],
    longEpisodeDailyTarget: 1.5,
    shortEpisodeDailyTarget: 2,
    priority: 3,
  },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  timezone: 'America/Sao_Paulo',
  theme: 'dark',
  showEpisodeTitles: false,
  includeEstimates: false,
  shortEpisodeThresholdMinutes: 45,
  startDate: '2026-07-10',
  restWeekdays: [6],
};
