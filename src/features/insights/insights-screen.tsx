'use client';

import { useMemo } from 'react';
import { ProgressChart } from '@/components/progress-chart';
import { Card, CardTitle } from '@/components/ui/card';
import {
  buildBaselineSchedule,
  buildCalendarDays,
  buildScenarios,
  computeObservedPace,
} from '@/domain/planning';
import { formatShortDatePt, todayInTimezone } from '@/lib/dates';
import { useWatchflow } from '@/lib/store';
import { formatEquivalents, formatMinutes } from '@/lib/utils';

export function InsightsScreen() {
  const { data, orderedEpisodes, progress, hydrated } = useWatchflow();
  const today = todayInTimezone(data.preferences.timezone);

  const insights = useMemo(() => {
    const baseline = buildBaselineSchedule(
      data.preferences.startDate,
      data.planWindows,
      orderedEpisodes,
      data.preferences,
    );
    const calendar = buildCalendarDays(
      data.preferences.startDate,
      today,
      baseline,
      data.logs,
      orderedEpisodes,
      data.preferences.shortEpisodeThresholdMinutes,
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
    const scenarios = buildScenarios({
      asOfDate: today,
      remainingEquivalents: progress.remainingEquivalents,
      observedDailyPace: observed.dailyPace,
      plannedDailyPace: plannedPace,
    });

    const byWeekday = Array.from({ length: 7 }, (_, weekday) => {
      const logs = data.logs.filter(
        (log) => new Date(`${log.watchedAt.slice(0, 10)}T12:00:00`).getDay() === weekday,
      );
      return {
        weekday,
        label: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][weekday],
        sessions: logs.length,
        minutes: logs.reduce((sum, log) => sum + log.minutesWatched, 0),
      };
    });

    const sessionDays = new Set(data.logs.map((log) => log.watchedAt.slice(0, 10))).size;
    const avgEpisodes = sessionDays === 0 ? 0 : progress.completedCount / sessionDays;
    const avgMinutes = sessionDays === 0 ? 0 : progress.minutesWatched / sessionDays;

    const chartData = calendar
      .filter(
        (_, index) =>
          index % Math.max(1, Math.floor(calendar.length / 40)) === 0 ||
          index === calendar.length - 1,
      )
      .map((day) => ({
        date: day.date.slice(5),
        planejado: Number(day.plannedCumulative.toFixed(2)),
        realizado: Number(day.actualCumulative.toFixed(2)),
      }));

    return { chartData, scenarios, observed, byWeekday, avgEpisodes, avgMinutes, sessionDays };
  }, [data, orderedEpisodes, progress, today]);

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando insights…</div>;
  }

  if (data.logs.length === 0) {
    return (
      <div className="space-y-6">
        <header>
          <p className="text-sm text-muted">Leitura do ritmo</p>
          <h1 className="font-serif text-3xl text-cream md:text-4xl">Insights</h1>
        </header>
        <Card>
          <CardTitle>Ainda sem dados suficientes</CardTitle>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Após algumas sessões, esta tela desbloqueia: gráfico planejado × realizado, ritmo de
            7/30/90 dias, dias mais produtivos e cenários de conclusão. Marque o primeiro episódio em
            Hoje.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted">Leitura do ritmo</p>
        <h1 className="font-serif text-3xl text-cream md:text-4xl">Insights</h1>
      </header>

      <Card>
        <CardTitle>Progresso acumulado</CardTitle>
        <div className="mt-4 w-full">
          <ProgressChart data={insights.chartData} />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            label: 'Ritmo recente',
            value:
              insights.observed.dailyPace != null
                ? `${formatEquivalents(insights.observed.dailyPace)} eq./dia`
                : '—',
          },
          {
            label: 'Média por sessão',
            value: `${formatEquivalents(insights.avgEpisodes)} eps · ${formatMinutes(insights.avgMinutes)}`,
          },
          { label: 'Restante', value: `${formatEquivalents(progress.remainingEquivalents)} eq.` },
        ].map((item) => (
          <Card key={item.label}>
            <CardTitle>{item.label}</CardTitle>
            <p className="mt-3 font-serif text-2xl text-cream">{item.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardTitle>Dias da semana</CardTitle>
        <ul className="mt-4 grid grid-cols-7 gap-2">
          {insights.byWeekday.map((day) => (
            <li key={day.weekday} className="rounded-xl border border-line bg-surface-2 p-2 text-center">
              <p className="text-[10px] uppercase text-muted">{day.label}</p>
              <p className="mt-1 font-serif text-lg text-cream">{day.sessions}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>Cenários de conclusão</CardTitle>
        <ul className="mt-4 space-y-3">
          {[
            {
              title: 'Mantendo o ritmo real recente',
              result: insights.scenarios.currentPace,
              note: 'Usa a média móvel ponderada do histórico, com outliers suavizados.',
            },
            {
              title: 'Voltando ao plano',
              result: insights.scenarios.returnToPlan,
              note: 'Ignora o ritmo observado e projeta só com a capacidade das janelas.',
            },
            {
              title: 'Adicionando +1 episódio por semana',
              result: insights.scenarios.plusOneEpisodePerWeek,
              note: 'Soma ~0,14 equivalentes/dia à capacidade do plano.',
            },
          ].map((scenario) => (
            <li key={scenario.title} className="rounded-xl border border-line bg-surface-2 p-4">
              <p className="text-sm text-cream">{scenario.title}</p>
              <p className="mt-1 font-serif text-xl text-copper-light">
                {scenario.result.estimatedEndDate
                  ? formatShortDatePt(scenario.result.estimatedEndDate)
                  : 'Indeterminado'}
              </p>
              <p className="mt-2 text-xs text-muted">{scenario.note}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
