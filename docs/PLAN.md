# Watchflow — Plano Técnico

**Tagline:** Uma jornada, um episódio de cada vez.  
**Owner:** Felipe Alírio Baruja · `America/Sao_Paulo` · pt-BR  
**Início do plano:** 2026-07-10

## Escopo fechado (v1)

Produto pessoal premium para acompanhar, nesta ordem:

1. Game of Thrones (73 eps)
2. House of the Dragon (18 eps confirmados: T1=10, T2=8)
3. O Cavaleiro dos Sete Reinos (6 eps curtos)
4. From (40 eps confirmados; temporadas futuras configuráveis)

### Inclui
- Onboarding local-first com seed do plano pré-configurado
- Home / Hoje com marcação rápida (inteiro, múltiplo, parcial)
- Jornada vertical das 4 séries
- Calendário mensal (planejado vs realizado)
- Insights com ritmo, cenários e gráfico acumulado
- Configurações (plano, catálogo, export/import, tema, auth)
- Motor de previsão adaptativo puro + Vitest
- Supabase Auth (magic link) + schema RLS + sync opcional
- PWA instalável
- Deploy Vercel + docs + README

### Fora de escopo (v1)
- Multi-tenant / times / billing
- Integração com APIs de streaming ou TMDB
- Spoilers, sinopses, imagens de cenas
- Sync offline-first CRDT complexo (localStorage sólido + push/pull sob auth)
- Notificações push

## Arquitetura

```
app/                 # Next.js App Router (rotas + layouts)
components/          # UI visual (design system)
features/            # Features por tela (hoje, jornada, …)
domain/              # Tipos + motor puro de planejamento/previsão
lib/                 # Persistência, supabase, datas, utils
supabase/migrations/ # SQL versionado + RLS
tests/               # Vitest (domínio)
e2e/                 # Playwright (fluxo crítico)
```

**Decisão de persistência:** local-first em `localStorage` (chave `watchflow:v1`) como fonte de verdade no cliente. Quando Supabase estiver configurado e o usuário autenticado, sync bidirecional simples (pull no login, push após mutações). Sem service role no cliente.

## Modelo de dados

- `Profile` — timezone, startDate, showTitles, includeEstimates, theme, shortThresholdMinutes
- `Show` — id, title, sortOrder, targetDate?
- `Season` — id, showId, number, status: confirmed|estimated|unknown
- `Episode` — id, showId, seasonNumber, episodeNumber, title?, runtimeMinutes, status
- `WatchLog` — id, episodeId, watchedAt (ISO date SP), completionPercent, minutesWatched, source
- `PlanWindow` — startsAt, endsAt?, allowedWeekdays, longDaily, shortDaily, weeklyTarget?, mode: daily|weekly
- `Forecast` — derivado, nunca persistido como verdade

## Janelas padrão

| Janela | Período | Regra |
|--------|---------|-------|
| Rápida 1 | 10/07–02/08/2026 | Dom–sex; longos 1.5/dia; curtos 2/dia |
| Lenta | 03/08–13/12/2026 | 1.5 eps equivalentes/semana |
| Rápida 2 | 14/12/2026–15/02/2027 | Igual Janela 1 |

Sábados = descanso (weekday 6).

## Motor de previsão

1. Capacidade futura a partir das `PlanWindow` restantes
2. Ritmo observado: fallback 30d → 90d → desde início → plano
3. Média móvel ponderada + winsorização de outliers
4. Baseline original congelada no onboarding para comparação
5. Episódios `unknown` fora do cálculo; `estimated` só se `includeEstimates`

## Design system

- Fundo: `#0B0C0E` / superfícies `#14161A` / `#1C1F26`
- Accent: cobre queimado `#C4843A`
- Texto: `#F2EDE6` / muted `#9A948A`
- Sans: Geist (interface)
- Serif editorial: Instrument Serif (títulos/contadores)
- Cards: borda 1px `rgba(255,255,255,0.06)`, sombra mínima
- Motion: Framer Motion com `useReducedMotion`

## Checklist de entrega

- [x] Scaffold Next.js + Tailwind + deps
- [x] Domain engine + testes
- [ ] UI completa (6 telas)
- [ ] Supabase migrations + auth
- [ ] PWA + metadados
- [ ] Lint / typecheck / test / build
- [ ] README + IMPLEMENTATION.md
- [ ] Push GitHub + deploy Vercel
