'use client';

import { useMemo, useState } from 'react';
import { useTheme } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { exportCsv, exportJson } from '@/lib/storage';
import { useWatchflow } from '@/lib/store';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export function SettingsScreen() {
  const {
    data,
    updatePreferences,
    updatePlanWindows,
    updateCatalog,
    importData,
    resetAll,
    hydrated,
  } = useWatchflow();
  const { setTheme, theme } = useTheme();
  const [confirmReset, setConfirmReset] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [futureSeasonShow, setFutureSeasonShow] = useState(data.shows[3]?.id ?? 'from');
  const [futureCount, setFutureCount] = useState(10);
  const [futureStatus, setFutureStatus] = useState<'estimated' | 'unknown'>('estimated');

  const windowsText = useMemo(
    () =>
      data.planWindows
        .map(
          (window) =>
            `${window.id}: ${window.startsAt} → ${window.endsAt ?? '∞'} · longos ${window.longEpisodeDailyTarget}/dia · curtos ${window.shortEpisodeDailyTarget}/dia${
              window.weeklyTarget != null ? ` · semanal ${window.weeklyTarget}` : ''
            }`,
        )
        .join('\n'),
    [data.planWindows],
  );

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando ajustes…</div>;
  }

  function download(filename: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function addFutureSeason() {
    const show = data.shows.find((item) => item.id === futureSeasonShow);
    if (!show) return;
    const existing = data.seasons.filter((season) => season.showId === show.id);
    const nextNumber = Math.max(0, ...existing.map((season) => season.seasonNumber)) + 1;
    const seasonId = `${show.id}-s${String(nextNumber).padStart(2, '0')}`;
    const episodes = Array.from({ length: futureCount }, (_, index) => {
      const episodeNumber = index + 1;
      return {
        id: `${seasonId}e${String(episodeNumber).padStart(2, '0')}`,
        showId: show.id,
        seasonId,
        seasonNumber: nextNumber,
        episodeNumber,
        title: null,
        runtimeMinutes: 50,
        status: futureStatus,
      };
    });
    updateCatalog({
      seasons: [
        ...data.seasons,
        { id: seasonId, showId: show.id, seasonNumber: nextNumber, status: futureStatus },
      ],
      episodes: [...data.episodes, ...episodes],
    });
    setMessage(`Temporada ${nextNumber} adicionada em ${show.title} (${futureStatus}).`);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted">Controle fino</p>
        <h1 className="font-serif text-3xl text-cream md:text-4xl">Configurações</h1>
      </header>

      {message ? (
        <p className="rounded-xl border border-copper/30 bg-copper-dim px-4 py-3 text-sm text-copper-light" role="status">
          {message}
        </p>
      ) : null}

      <Card className="space-y-4">
        <CardTitle>Preferências</CardTitle>
        <label className="flex items-center justify-between gap-4 text-sm text-cream">
          Exibir títulos de episódios
          <input
            type="checkbox"
            checked={data.preferences.showEpisodeTitles}
            onChange={(event) => updatePreferences({ showEpisodeTitles: event.target.checked })}
          />
        </label>
        <label className="flex items-center justify-between gap-4 text-sm text-cream">
          Incluir estimativas na previsão
          <input
            type="checkbox"
            checked={data.preferences.includeEstimates}
            onChange={(event) => updatePreferences({ includeEstimates: event.target.checked })}
          />
        </label>
        <label className="block space-y-2 text-sm text-cream">
          Limite curto/longo (minutos)
          <input
            type="number"
            min={20}
            max={90}
            value={data.preferences.shortEpisodeThresholdMinutes}
            onChange={(event) =>
              updatePreferences({ shortEpisodeThresholdMinutes: Number(event.target.value) || 45 })
            }
            className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3"
          />
        </label>
        <label className="block space-y-2 text-sm text-cream">
          Data de início
          <input
            type="date"
            value={data.preferences.startDate}
            onChange={(event) => updatePreferences({ startDate: event.target.value })}
            className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3"
          />
        </label>
        <label className="block space-y-2 text-sm text-cream">
          Tema
          <select
            value={theme ?? data.preferences.theme}
            onChange={(event) => {
              const value = event.target.value as 'light' | 'dark' | 'system';
              setTheme(value);
              updatePreferences({ theme: value });
            }}
            className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3"
          >
            <option value="dark">Escuro</option>
            <option value="light">Claro</option>
            <option value="system">Sistema</option>
          </select>
        </label>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Janelas do plano</CardTitle>
        <pre className="overflow-x-auto rounded-xl border border-line bg-surface-2 p-3 text-xs leading-relaxed text-muted">
          {windowsText}
        </pre>
        <p className="text-xs text-muted">
          Sábados permanecem como descanso (`restWeekdays = [6]`). Para editar metas, ajuste as janelas abaixo.
        </p>
        {data.planWindows.map((window, index) => (
          <div key={window.id} className="grid gap-2 rounded-xl border border-line p-3 md:grid-cols-3">
            <label className="text-xs text-muted">
              Longos / dia
              <input
                type="number"
                step="0.1"
                value={window.longEpisodeDailyTarget}
                onChange={(event) => {
                  const next = structuredClone(data.planWindows);
                  next[index].longEpisodeDailyTarget = Number(event.target.value);
                  updatePlanWindows(next);
                }}
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
              />
            </label>
            <label className="text-xs text-muted">
              Curtos / dia
              <input
                type="number"
                step="0.1"
                value={window.shortEpisodeDailyTarget}
                onChange={(event) => {
                  const next = structuredClone(data.planWindows);
                  next[index].shortEpisodeDailyTarget = Number(event.target.value);
                  updatePlanWindows(next);
                }}
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
              />
            </label>
            <label className="text-xs text-muted">
              Meta semanal (opcional)
              <input
                type="number"
                step="0.1"
                value={window.weeklyTarget ?? ''}
                onChange={(event) => {
                  const next = structuredClone(data.planWindows);
                  next[index].weeklyTarget = event.target.value === '' ? null : Number(event.target.value);
                  updatePlanWindows(next);
                }}
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
              />
            </label>
          </div>
        ))}
      </Card>

      <Card className="space-y-4">
        <CardTitle>Temporada futura</CardTitle>
        <p className="text-sm text-muted">
          Episódios `unknown` não entram na previsão. `estimated` só entram se a preferência estiver ativa.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-xs text-muted">
            Série
            <select
              value={futureSeasonShow}
              onChange={(event) => setFutureSeasonShow(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
            >
              {data.shows.map((show) => (
                <option key={show.id} value={show.id}>
                  {show.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted">
            Episódios
            <input
              type="number"
              min={1}
              max={20}
              value={futureCount}
              onChange={(event) => setFutureCount(Number(event.target.value) || 1)}
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
            />
          </label>
          <label className="text-xs text-muted">
            Status
            <select
              value={futureStatus}
              onChange={(event) => setFutureStatus(event.target.value as 'estimated' | 'unknown')}
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-cream"
            >
              <option value="estimated">estimated</option>
              <option value="unknown">unknown</option>
            </select>
          </label>
        </div>
        <Button variant="outline" onClick={addFutureSeason}>
          Adicionar temporada
        </Button>
      </Card>

      <Card className="space-y-4">
        <CardTitle>Backup</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => download('watchflow-backup.json', exportJson(data), 'application/json')}>
            Exportar JSON
          </Button>
          <Button variant="outline" onClick={() => download('watchflow-logs.csv', exportCsv(data), 'text/csv')}>
            Exportar CSV
          </Button>
          <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-sm text-cream hover:border-copper">
            Importar JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  importData(await file.text());
                  setMessage('Backup importado com sucesso.');
                } catch {
                  setMessage('JSON inválido. Nada foi alterado.');
                }
              }}
            />
          </label>
        </div>
      </Card>

      <Card className="space-y-4">
        <CardTitle>Conta e sincronização</CardTitle>
        {isSupabaseConfigured() ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Supabase configurado. Entre com magic link para sincronizar este diário na nuvem.
            </p>
            <div className="flex flex-wrap gap-2">
              <a href="/auth/login" className="inline-flex h-11 items-center rounded-xl bg-copper px-4 text-sm font-medium text-ink">
                Entrar / sincronizar
              </a>
              <Button
                variant="outline"
                onClick={async () => {
                  const { pushSnapshot } = await import('@/lib/supabase/sync');
                  const result = await pushSnapshot(data);
                  setMessage(result.ok ? 'Snapshot enviado ao Supabase.' : (result.error ?? 'Falha no sync'));
                }}
              >
                Enviar à nuvem
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  const { pullSnapshot } = await import('@/lib/supabase/sync');
                  const remote = await pullSnapshot();
                  if (!remote) {
                    setMessage('Nenhum snapshot remoto encontrado.');
                    return;
                  }
                  importData(JSON.stringify(remote));
                  setMessage('Snapshot remoto importado.');
                }}
              >
                Puxar da nuvem
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">
            Modo local ativo. Para habilitar auth e sync, configure `NEXT_PUBLIC_SUPABASE_URL` e
            `NEXT_PUBLIC_SUPABASE_ANON_KEY` (veja `.env.example`).
          </p>
        )}
      </Card>

      <Card className="space-y-4 border-danger/30">
        <CardTitle>Zona perigosa</CardTitle>
        <p className="text-sm text-muted">
          Digite <strong className="text-cream">APAGAR</strong> para excluir todos os dados locais.
        </p>
        <input
          value={confirmReset}
          onChange={(event) => setConfirmReset(event.target.value)}
          className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-cream"
          placeholder="APAGAR"
        />
        <Button
          variant="outline"
          disabled={confirmReset !== 'APAGAR'}
          onClick={() => {
            resetAll();
            setConfirmReset('');
            setMessage('Dados locais apagados. Onboarding será exibido novamente.');
            window.location.href = '/onboarding';
          }}
        >
          Excluir tudo
        </Button>
      </Card>

      <p className="pb-8 text-center text-xs text-muted-2">
        Watchflow · local-first · MIT
      </p>
    </div>
  );
}
