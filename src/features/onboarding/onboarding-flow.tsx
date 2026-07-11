'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DEFAULT_PLAN_WINDOWS } from '@/domain/catalog';
import { useWatchflow } from '@/lib/store';

export function OnboardingFlow() {
  const router = useRouter();
  const { data, updatePreferences, updatePlanWindows, onboard } = useWatchflow();
  const [step, setStep] = useState(0);
  const [startDate, setStartDate] = useState(data.preferences.startDate);
  const [usePreset, setUsePreset] = useState(true);

  const windowsPreview = useMemo(
    () =>
      usePreset
        ? DEFAULT_PLAN_WINDOWS
        : [
            {
              ...DEFAULT_PLAN_WINDOWS[0],
              startsAt: startDate,
            },
            ...DEFAULT_PLAN_WINDOWS.slice(1),
          ],
    [startDate, usePreset],
  );

  function finish() {
    updatePreferences({ startDate, timezone: 'America/Sao_Paulo' });
    updatePlanWindows(windowsPreview);
    onboard();
    router.replace('/');
  }

  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-lg flex-col justify-center gap-8">
      <Brand />
      <div key={step} className="space-y-6">
        {step === 0 ? (
          <>
            <div>
              <h1 className="font-serif text-4xl leading-tight tracking-tight text-cream">
                Uma jornada,<br />um episódio de cada vez.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Watchflow acompanha seu ritmo real — sem pressão agressiva, sem spoilers —
                e recalcula a previsão sempre que você marca o que assistiu.
              </p>
            </div>
            <Button className="w-full" onClick={() => setStep(1)}>
              Começar
            </Button>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div>
              <h1 className="font-serif text-3xl text-cream">Seu plano</h1>
              <p className="mt-2 text-sm text-muted">
                Tudo é editável depois. Confirme o essencial para criar o diário.
              </p>
            </div>
            <Card className="space-y-4">
              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-wide text-muted">Data de início</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-cream"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-wide text-muted">Fuso horário</span>
                <input
                  readOnly
                  value="America/Sao_Paulo"
                  className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-muted"
                />
              </label>
              <label className="flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-3">
                <input
                  type="checkbox"
                  checked={usePreset}
                  onChange={(event) => setUsePreset(event.target.checked)}
                  className="mt-1"
                />
                <span className="text-sm leading-relaxed text-cream">
                  Usar cronograma pré-configurado (rápido → lento → rápido, sábados de descanso).
                </span>
              </label>
            </Card>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setStep(0)}>
                Voltar
              </Button>
              <Button className="flex-1" onClick={() => setStep(2)}>
                Continuar
              </Button>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div>
              <h1 className="font-serif text-3xl text-cream">Ordem da jornada</h1>
              <p className="mt-2 text-sm text-muted">
                Sem sinopses. Apenas série, temporada e episódio.
              </p>
            </div>
            <ol className="space-y-3">
              {[
                'Game of Thrones · 73 episódios',
                'House of the Dragon · 18 episódios',
                'O Cavaleiro dos Sete Reinos · 6 episódios',
                'From · 40 episódios',
              ].map((item, index) => (
                <li key={item} className="surface-card flex items-center gap-4 p-4">
                  <span className="font-serif text-2xl text-copper">{index + 1}</span>
                  <span className="text-sm text-cream">{item}</span>
                </li>
              ))}
            </ol>
            <Button className="w-full" onClick={finish}>
              Criar meu diário
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
