# Watchflow — Guia de Implementação

Documento de manutenção para o produto pessoal **Watchflow**.

## 1. Decisões de arquitetura

| Decisão | Escolha | Motivo |
|--------|---------|--------|
| Framework | Next.js App Router + React 19 | Deploy Vercel nativo, RSC por padrão |
| Persistência primária | `localStorage` (`watchflow:v1`) | Zero atrito no primeiro uso; ferramenta pessoal |
| Persistência secundária | Supabase `app_snapshots` + tabelas normalizadas | Auth + backup quando configurado |
| Domínio | Funções puras em `src/domain` | Testável, sem React, previsões determinísticas |
| Equivalentes | Longo = 1; curto = `longDaily/shortDaily` (0,75 no plano Felipe) | Torna 1,5 episódio/dia natural |
| Spoilers | Títulos off por padrão; sem sinopses/imagens | Segurança narrativa |
| Multi-tenant | Não | Produto pessoal; RLS por `auth.uid()` basta |

## 2. Estrutura de diretórios

```
src/
  app/                 # rotas: /, /onboarding, /jornada, /calendario, /insights, /configuracoes, /auth/*
  components/          # Brand, AppShell, Providers, UI
  features/            # telas client-side
  domain/              # types, catalog seed, planning engine
  lib/                 # storage, store, dates, utils, supabase
supabase/migrations/   # SQL versionado + RLS
tests/                 # Vitest
e2e/                   # Playwright
docs/                  # PLAN + IMPLEMENTATION
public/                # PWA manifest + icons
```

## 3. Modelo de dados

### Cliente (`AppData`)

- `preferences` — timezone, tema, títulos, estimativas, limiar curto/longo, startDate, restWeekdays
- `shows` / `seasons` / `episodes` — catálogo editável
- `planWindows` — janelas de capacidade
- `logs` — fonte de verdade do realizado
- `onboarded` — gate do onboarding

### Supabase

Tabelas: `profiles`, `shows`, `seasons`, `episodes`, `plan_windows`, `watch_logs`, `app_snapshots`.  
RLS: `auth.uid() = user_id` (ou `id` em profiles).  
Trigger cria `profiles` no signup.

Status de temporada/episódio: `confirmed` | `estimated` | `unknown`.

## 4. Cálculo das previsões

Arquivo: `src/domain/planning.ts`.

1. **Equivalente** — `episodeEquivalent(runtime, threshold, longTarget, shortTarget)`.
2. **Capacidade diária** — se `weeklyTarget`, divide pelos dias elegíveis da semana; senão usa `longEpisodeDailyTarget` nos `allowedWeekdays`.
3. **Baseline** — agenda acumulada do plano original (`buildBaselineSchedule`).
4. **Progresso** — max `completionPercent` por episódio; parciais contam fracionariamente.
5. **Ritmo observado** — incrementos diários → fallback 30d → 90d → all → plano; média ponderada temporal + winsorização P5–P95.
6. **Projeção** — `ceil(remaining / dailyPace)` a partir de `asOfDate`.
7. **Cenários** — ritmo atual, voltar ao plano, +1 ep/semana.

Forecast nunca é persistido como verdade — sempre derivado.

## 5. Configurar Supabase

1. Crie um projeto no Supabase.
2. Rode `supabase/migrations/20260710000000_init.sql` no SQL Editor (ou CLI).
3. Em Authentication → Providers, habilite Email (magic link). Opcional: Google.
4. Em Authentication → URL Configuration, adicione `http://localhost:3000/auth/callback` e a URL de produção `/auth/callback`.
5. Copie URL e anon key para `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Nunca** coloque `service_role` em variáveis `NEXT_PUBLIC_*`.

## 6. Como rodar

```bash
npm install
cp .env.example .env.local
npm run dev
```

## 7. Como testar

```bash
npm test           # motor de planejamento
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # requer browsers Playwright
```

Casos cobertos no Vitest: sábados, metas fracionárias, parciais, ordering, unknown/estimated, outliers, baseline, cenários.

## 8. Como publicar

```bash
# GitHub
git push origin main

# Vercel (CLI)
npx vercel --prod
```

Configure as mesmas env vars no painel Vercel. Production branch: `main`.

Demo atual: https://watchflow-delta.vercel.app

Para auto-deploy via GitHub: no dashboard Vercel do projeto `watchflow`, conecte o repositório `BarujaFe1/watchflow` (a CLI pode falhar no link se o token não tiver write no repo).

## 9. Design system

- Ink `#0B0C0E`, surface `#14161A` / `#1C1F26`
- Accent cobre `#C4843A`
- Cream `#F2EDE6`, muted `#9A948A`
- Sans: Geist · Serif: Instrument Serif
- Motion: CSS transitions sutis + `prefers-reduced-motion` global (Framer Motion pode ser reintroduzido quando o registry estiver estável)

## 10. Limitações conhecidas

- Sync Supabase é snapshot JSON (`app_snapshots`), não merge campo-a-campo / CRDT.
- Google OAuth exige configuração manual no console Google + Supabase.
- Ícones PWA são o mesmo asset 512 redimensionado visualmente.
- Calendário não edita logs inline além da visualização (marcação em Hoje/Jornada).
- Light theme funcional, mas o dark é o foco de polimento.

## 11. Próximos incrementos recomendados

1. Sync bidirecional com resolução de conflito por `updatedAt` + UI de status.
2. Edição inline de logs no calendário.
3. Widget de “ajuste suave” na Home quando atrás da baseline (+1 ep esta semana).
4. Google Auth one-click.
5. Relatório semanal exportável em PDF/Markdown.
