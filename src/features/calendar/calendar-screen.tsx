'use client';

import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { buildBaselineSchedule, getDayWatchSummary } from '@/domain/planning';
import { todayInTimezone } from '@/lib/dates';
import { useWatchflow } from '@/lib/store';
import { cn, formatEquivalents } from '@/lib/utils';

export function CalendarScreen() {
  const { data, orderedEpisodes, hydrated } = useWatchflow();
  const today = todayInTimezone(data.preferences.timezone);
  const [cursor, setCursor] = useState(() => startOfMonth(parseISO(today)));
  const [selected, setSelected] = useState(today);

  const baseline = useMemo(
    () =>
      buildBaselineSchedule(
        data.preferences.startDate,
        data.planWindows,
        orderedEpisodes,
        data.preferences,
      ),
    [data, orderedEpisodes],
  );
  const baselineByDate = useMemo(
    () => new Map(baseline.map((day) => [day.date, day])),
    [baseline],
  );

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const selectedSummary = getDayWatchSummary(data.logs, selected);
  const selectedPlan = baselineByDate.get(selected);
  const isRest = data.preferences.restWeekdays.includes(parseISO(selected).getDay());

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando calendário…</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Planejado × realizado</p>
          <h1 className="font-serif text-3xl capitalize text-cream md:text-4xl">
            {format(cursor, 'MMMM yyyy', { locale: ptBR })}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label="Mês anterior"
            onClick={() => setCursor((value) => addMonths(value, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Próximo mês"
            onClick={() => setCursor((value) => addMonths(value, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <Card className="p-3 md:p-5">
        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wide text-muted">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((label) => (
            <div key={label}>{label}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const summary = getDayWatchSummary(data.logs, key);
            const plan = baselineByDate.get(key);
            const rest = data.preferences.restWeekdays.includes(day.getDay());
            const inMonth = isSameMonth(day, cursor);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                className={cn(
                  'flex min-h-16 flex-col items-start rounded-xl border p-2 text-left transition',
                  selected === key ? 'border-copper bg-copper-dim' : 'border-transparent hover:border-line',
                  !inMonth && 'opacity-35',
                )}
              >
                <span className="text-xs text-muted">{format(day, 'd')}</span>
                {rest ? (
                  <span className="mt-auto text-[10px] text-muted-2">descanso</span>
                ) : summary.completedEpisodes > 0 ? (
                  <span className="mt-auto text-[10px] text-copper-light">
                    {summary.completedEpisodes} ep
                  </span>
                ) : plan && plan.dailyCapacity > 0 ? (
                  <span className="mt-auto text-[10px] text-muted-2">
                    plano {formatEquivalents(plan.dailyCapacity)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardTitle>Dia selecionado · {format(parseISO(selected), "d 'de' MMMM", { locale: ptBR })}</CardTitle>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-surface-2 p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Planejado</p>
            <p className="mt-2 font-serif text-2xl text-cream">
              {isRest
                ? 'Descanso'
                : selectedPlan
                  ? `${formatEquivalents(selectedPlan.dailyCapacity)} eq.`
                  : 'Fora do plano'}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Realizado</p>
            <p className="mt-2 font-serif text-2xl text-cream">
              {selectedSummary.completedEpisodes} episódio{selectedSummary.completedEpisodes === 1 ? '' : 's'}
            </p>
            <p className="mt-1 text-sm text-muted">{selectedSummary.minutesWatched} min</p>
          </div>
        </div>
        {selectedSummary.logs.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Nenhum registro neste dia. Marque episódios em Hoje ou na Jornada — nada é inventado aqui.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {selectedSummary.logs.map((log) => {
              const episode = data.episodes.find((item) => item.id === log.episodeId);
              return (
                <li key={log.id} className="rounded-xl border border-line px-3 py-2 text-sm text-cream">
                  {episode
                    ? `T${String(episode.seasonNumber).padStart(2, '0')} · E${String(episode.episodeNumber).padStart(2, '0')}`
                    : log.episodeId}{' '}
                  · {log.completionPercent}% · {log.minutesWatched} min
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
