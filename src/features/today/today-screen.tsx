'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronRight, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  buildBaselineSchedule,
  compareToBaseline,
  computeObservedPace,
  dailyCapacityEquivalents,
  getActiveWindow,
  projectCompletion,
} from '@/domain/planning';
import { formatDatePt, greetingForNow, todayInTimezone } from '@/lib/dates';
import { useWatchflow } from '@/lib/store';
import { episodeLabel, formatEquivalents, formatMinutes } from '@/lib/utils';

export function TodayScreen() {
  const {
    data,
    hydrated,
    nextEpisode,
    progress,
    markWatched,
    markMultiple,
    setPartialProgress,
    orderedEpisodes,
  } = useWatchflow();
  const [multiCount, setMultiCount] = useState(1);
  const [partial, setPartial] = useState(50);
  const [justMarked, setJustMarked] = useState(false);

  const today = todayInTimezone(data.preferences.timezone);
  const show = nextEpisode ? data.shows.find((item) => item.id === nextEpisode.showId) : null;
  const activeWindow = getActiveWindow(data.planWindows, today);
  const capacity = dailyCapacityEquivalents(
    activeWindow,
    today,
    data.preferences.shortEpisodeThresholdMinutes,
  );
  const isRestDay = data.preferences.restWeekdays.includes(new Date(`${today}T12:00:00`).getDay());

  const forecast = useMemo(() => {
    const baseline = buildBaselineSchedule(
      data.preferences.startDate,
      data.planWindows,
      orderedEpisodes,
      data.preferences,
    );
    const observed = computeObservedPace(
      data.logs,
      orderedEpisodes,
      today,
      data.preferences.shortEpisodeThresholdMinutes,
    );
    const plannedPace = baseline.length
      ? baseline.reduce((sum, day) => sum + day.dailyCapacity, 0) / baseline.length
      : null;
    const projection = projectCompletion({
      asOfDate: today,
      remainingEquivalents: progress.remainingEquivalents,
      observedDailyPace: observed.dailyPace,
      plannedDailyPace: plannedPace,
    });
    const comparison = compareToBaseline(baseline, progress.completedEquivalents, today);
    return { projection, comparison, observed, plannedPace };
  }, [data, orderedEpisodes, progress, today]);

  const upcoming = useMemo(() => {
    if (!nextEpisode) return [];
    const start = orderedEpisodes.findIndex((episode) => episode.id === nextEpisode.id);
    return orderedEpisodes.slice(start, start + Math.max(1, multiCount));
  }, [multiCount, nextEpisode, orderedEpisodes]);

  const currentShowProgress = useMemo(() => {
    if (!nextEpisode) return null;
    const showEpisodes = orderedEpisodes.filter((episode) => episode.showId === nextEpisode.showId);
    const done = showEpisodes.filter((episode) =>
      data.logs.some((log) => log.episodeId === episode.id && log.completionPercent >= 100),
    ).length;
    return { done, total: showEpisodes.length, title: show?.title ?? '' };
  }, [data.logs, nextEpisode, orderedEpisodes, show]);

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando seu diário…</div>;
  }

  function handleMark() {
    if (!nextEpisode) return;
    if (multiCount > 1) {
      markMultiple(upcoming.map((episode) => episode.id));
    } else {
      markWatched(nextEpisode.id);
    }
    setJustMarked(true);
    window.setTimeout(() => setJustMarked(false), 1200);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-muted">{greetingForNow(data.preferences.timezone)}, Felipe</p>
        <h1 className="font-serif text-3xl capitalize tracking-tight text-cream md:text-4xl">
          {formatDatePt(today)}
        </h1>
      </header>

      <Card className="relative overflow-hidden">
        <CardTitle>Sessão de hoje</CardTitle>
        {isRestDay ? (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Sábado de descanso no plano. Você ainda pode marcar algo se quiser — o ritmo se adapta.
          </p>
        ) : null}

        {nextEpisode && show ? (
          <div className="mt-4 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-copper">{show.title}</p>
              <p className="mt-2 font-serif text-3xl text-cream">
                {episodeLabel(
                  nextEpisode.seasonNumber,
                  nextEpisode.episodeNumber,
                  nextEpisode.title,
                  data.preferences.showEpisodeTitles,
                )}
              </p>
              <p className="mt-2 text-sm text-muted">
                ~{nextEpisode.runtimeMinutes} min · meta do dia:{' '}
                {capacity > 0
                  ? `${formatEquivalents(capacity)} episódio${capacity === 1 ? '' : 's'} equivalentes`
                  : 'descanso'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[1, 2, 3].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setMultiCount(count)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${
                    multiCount === count
                      ? 'border-copper bg-copper-dim text-copper-light'
                      : 'border-line text-muted hover:text-cream'
                  }`}
                >
                  {count === 1 ? '1 episódio' : `${count} episódios`}
                </button>
              ))}
            </div>

            <Button className="h-12 w-full text-base" onClick={handleMark} aria-live="polite">
              {justMarked ? (
                <span className="inline-flex items-center gap-2 animate-in fade-in">
                  <Check className="h-5 w-5" /> Registrado
                </span>
              ) : (
                <span>Marcar como assistido{multiCount > 1 ? ` (${multiCount})` : ''}</span>
              )}
            </Button>

            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
                <Layers className="h-3.5 w-3.5" />
                Progresso parcial
              </div>
              <input
                type="range"
                min={5}
                max={95}
                step={5}
                value={partial}
                onChange={(event) => setPartial(Number(event.target.value))}
                className="w-full accent-[var(--copper)]"
                aria-label="Percentual assistido"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm text-cream">{partial}% deste episódio</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPartialProgress(nextEpisode.id, partial)}
                >
                  Salvar parcial
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-2">
            <p className="font-serif text-2xl text-cream">Jornada concluída</p>
            <p className="text-sm text-muted">
              Todos os episódios confirmados foram assistidos. Adicione temporadas futuras em Ajustes se quiser continuar.
            </p>
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle>Progresso global</CardTitle>
          <p className="mt-4 font-serif text-4xl text-cream">
            {progress.completedCount}
            <span className="text-xl text-muted"> / {progress.eligibleCount}</span>
          </p>
          <p className="mt-1 text-sm text-muted">{formatMinutes(progress.minutesWatched)} assistidos</p>
          <Progress className="mt-4" value={progress.percent} label="Equivalentes concluídos" />
        </Card>

        <Card>
          <CardTitle>Previsão</CardTitle>
          <p className="mt-4 font-serif text-2xl leading-snug text-cream">
            {forecast.projection.estimatedEndDate
              ? `No ritmo atual, por volta de ${formatDatePt(forecast.projection.estimatedEndDate, "d 'de' MMMM yyyy")}`
              : 'Marque algumas sessões para projetar o fim.'}
          </p>
          <p className="mt-3 text-sm text-muted">
            Premissa:{' '}
            {forecast.projection.premise === 'observed-pace'
              ? `ritmo observado (${forecast.observed.periodDays === 'all' ? 'desde o início' : `${forecast.observed.periodDays} dias`})`
              : forecast.projection.premise === 'plan-pace'
                ? 'capacidade do plano original'
                : 'ainda sem base suficiente'}
          </p>
          <p className="mt-2 text-sm text-cream">
            {forecast.comparison.status === 'on-track'
              ? 'Alinhado à projeção original.'
              : forecast.comparison.status === 'ahead'
                ? `${formatEquivalents(Math.abs(forecast.comparison.differenceEquivalents))} episódios à frente da projeção original.`
                : `${formatEquivalents(Math.abs(forecast.comparison.differenceEquivalents))} episódios atrás da projeção original — sem drama; o plano se adapta.`}
          </p>
        </Card>
      </div>

      {currentShowProgress ? (
        <Card>
          <CardTitle>Próximo marco</CardTitle>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-serif text-2xl text-cream">Término de {currentShowProgress.title}</p>
              <p className="mt-1 text-sm text-muted">
                {currentShowProgress.done} de {currentShowProgress.total} episódios · depois, a próxima série se abre
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted" aria-hidden />
          </div>
          <Progress
            className="mt-4"
            value={(currentShowProgress.done / currentShowProgress.total) * 100}
          />
        </Card>
      ) : null}
    </div>
  );
}
