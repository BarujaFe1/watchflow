# Watchflow

**Uma jornada, um episódio de cada vez.**

Planejador adaptativo pessoal para acompanhar séries na ordem definida — com previsões que se recalculam a cada sessão, sem spoilers e sem pressão agressiva.

[![License: MIT](https://img.shields.io/badge/License-MIT-copper.svg)](LICENSE)

## Demo

**Produção:** https://watchflow-delta.vercel.app

Repositório: https://github.com/BarujaFe1/watchflow

> Nota: o deploy inicial foi feito via CLI. Para auto-deploy em pushes na `main`, conecte o repositório GitHub ao projeto Vercel `baruja-fe/watchflow` no dashboard (a CLI não tinha permissão de write no link GitHub).

## Funcionalidades

- **Onboarding** local-first com plano pré-configurado (editável)
- **Hoje** — sessão do dia, marcação rápida (1/N episódios ou parcial), previsão adaptativa
- **Jornada** — quatro séries em ordem, expandível, sem spoilers
- **Calendário** — planejado × realizado, sábados de descanso
- **Insights** — ritmo, cenários e gráfico acumulado
- **Ajustes** — janelas, catálogo, export/import JSON·CSV, tema, sync Supabase
- **PWA** instalável (`manifest.webmanifest`)

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript
- Tailwind CSS 4 · Lucide · date-fns (pt-BR)
- Zod · Vitest · Playwright (E2E opcional)
- Supabase (Auth magic link + RLS + snapshot) — opcional
- Deploy: Vercel

## Instalação

```bash
git clone https://github.com/BarujaFe1/watchflow.git
cd watchflow
npm install
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `NEXT_PUBLIC_APP_URL` | recomendada | URL pública do app |
| `NEXT_PUBLIC_SUPABASE_URL` | opcional | Projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | opcional | Chave anon (nunca service role) |

Sem Supabase, o app funciona 100% em `localStorage`.

## Arquitetura (resumo)

```
src/domain/     motor puro de planejamento e previsão
src/features/   telas (hoje, jornada, calendário, insights, ajustes)
src/lib/        storage local-first, store, datas, supabase thin client
supabase/       migrations + RLS
tests/          Vitest do domínio
```

Detalhes: [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) · plano: [`docs/PLAN.md`](docs/PLAN.md)

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
```

## Créditos

Produto pessoal de **Felipe Alírio Baruja**.  
Licença [MIT](LICENSE). Sem assets protegidos de franquias.
