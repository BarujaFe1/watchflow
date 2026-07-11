'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronDown, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { computeProgress } from '@/domain/planning';
import { useWatchflow } from '@/lib/store';
import { episodeLabel, formatMinutes } from '@/lib/utils';
import type { Show } from '@/domain/types';

function showStatus(
  show: Show,
  completedIds: Set<string>,
  episodeIds: string[],
  activeShowId: string | null,
): 'completed' | 'current' | 'locked' {
  if (episodeIds.every((id) => completedIds.has(id))) return 'completed';
  if (show.id === activeShowId) return 'current';
  const firstIncomplete = episodeIds.find((id) => !completedIds.has(id));
  if (!firstIncomplete) return 'completed';
  return 'locked';
}

export function JourneyScreen() {
  const { data, orderedEpisodes, nextEpisode, markWatched, hydrated } = useWatchflow();
  const [openShowId, setOpenShowId] = useState<string | null>(nextEpisode?.showId ?? data.shows[0]?.id ?? null);
  const [celebrated, setCelebrated] = useState<string | null>(null);

  const completedIds = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of data.logs) {
      map.set(log.episodeId, Math.max(map.get(log.episodeId) ?? 0, log.completionPercent));
    }
    return new Set([...map.entries()].filter(([, value]) => value >= 100).map(([id]) => id));
  }, [data.logs]);

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando jornada…</div>;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted">Linha do tempo</p>
        <h1 className="font-serif text-3xl text-cream md:text-4xl">Jornada</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Quatro checkpoints. Sem spoilers — só série, temporada e número.
        </p>
      </header>

      <ol className="relative space-y-4 before:absolute before:left-[1.15rem] before:top-4 before:bottom-4 before:w-px before:bg-line">
        {data.shows
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((show) => {
            const episodes = orderedEpisodes.filter((episode) => episode.showId === show.id);
            const episodeIds = episodes.map((episode) => episode.id);
            const status = showStatus(show, completedIds, episodeIds, nextEpisode?.showId ?? null);
            const showProgress = computeProgress(
              episodes,
              data.logs,
              data.preferences.includeEstimates,
              data.preferences.shortEpisodeThresholdMinutes,
            );
            const open = openShowId === show.id;
            const seasons = data.seasons
              .filter((season) => season.showId === show.id)
              .sort((a, b) => a.seasonNumber - b.seasonNumber);

            return (
              <li key={show.id} className="relative pl-12">
                <span
                  className={`absolute left-0 top-5 flex h-9 w-9 items-center justify-center rounded-full border ${
                    status === 'completed'
                      ? 'border-success/40 bg-success/15 text-success'
                      : status === 'current'
                        ? 'border-copper bg-copper-dim text-copper-light'
                        : 'border-line bg-surface text-muted'
                  }`}
                  aria-hidden
                >
                  {status === 'completed' ? <Check className="h-4 w-4" /> : status === 'locked' ? <Lock className="h-3.5 w-3.5" /> : show.sortOrder}
                </span>

                <Card className="overflow-hidden p-0">
                  <button
                    type="button"
                    className="flex w-full items-start justify-between gap-4 p-5 text-left"
                    onClick={() => setOpenShowId(open ? null : show.id)}
                    aria-expanded={open}
                  >
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-muted">
                        {status === 'completed' ? 'Concluída' : status === 'current' ? 'Em andamento' : 'Aguardando'}
                      </p>
                      <h2 className="mt-1 font-serif text-2xl text-cream">{show.title}</h2>
                      <p className="mt-2 text-sm text-muted">
                        {showProgress.completedCount}/{showProgress.eligibleCount} episódios ·{' '}
                        {formatMinutes(Math.max(0, episodes.reduce((sum, ep) => sum + ep.runtimeMinutes, 0) - showProgress.minutesWatched))} restantes
                      </p>
                      <Progress className="mt-3 max-w-xs" value={showProgress.percent} />
                    </div>
                    <ChevronDown className={`mt-1 h-5 w-5 text-muted transition ${open ? 'rotate-180' : ''}`} />
                  </button>

                  {open ? (
                      <div className="border-t border-line">
                        <div className="space-y-5 p-5">
                          {seasons.map((season) => {
                            const seasonEpisodes = episodes.filter(
                              (episode) => episode.seasonNumber === season.seasonNumber,
                            );
                            return (
                              <div key={season.id}>
                                <p className="mb-2 text-xs uppercase tracking-wide text-muted">
                                  Temporada {String(season.seasonNumber).padStart(2, '0')}
                                  {season.status !== 'confirmed' ? ` · ${season.status}` : ''}
                                </p>
                                <ul className="space-y-2">
                                  {seasonEpisodes.map((episode) => {
                                    const done = completedIds.has(episode.id);
                                    const isNext = nextEpisode?.id === episode.id;
                                    return (
                                      <li
                                        key={episode.id}
                                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                                          isNext ? 'border-copper/40 bg-copper-dim/40' : 'border-line bg-surface-2'
                                        }`}
                                      >
                                        <div>
                                          <p className="text-sm text-cream">
                                            {episodeLabel(
                                              episode.seasonNumber,
                                              episode.episodeNumber,
                                              episode.title,
                                              data.preferences.showEpisodeTitles,
                                            )}
                                          </p>
                                          <p className="text-xs text-muted">~{episode.runtimeMinutes} min</p>
                                        </div>
                                        <Button
                                          size="sm"
                                          variant={done ? 'ghost' : 'outline'}
                                          disabled={done || (status === 'locked' && !isNext)}
                                          onClick={() => {
                                            markWatched(episode.id);
                                            const remaining = seasonEpisodes.filter(
                                              (item) => item.id !== episode.id && !completedIds.has(item.id),
                                            );
                                            if (
                                              remaining.length === 0 &&
                                              episodes.filter(
                                                (item) => !completedIds.has(item.id) && item.id !== episode.id,
                                              ).length === 0
                                            ) {
                                              setCelebrated(show.id);
                                              window.setTimeout(() => setCelebrated(null), 2500);
                                            }
                                          }}
                                        >
                                          {done ? 'Assistido' : 'Marcar'}
                                        </Button>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                </Card>

                {celebrated === show.id ? (
                  <p className="mt-3 text-sm text-copper-light">
                    Série concluída. A próxima etapa da jornada está liberada.
                  </p>
                ) : null}
              </li>
            );
          })}
      </ol>
    </div>
  );
}
