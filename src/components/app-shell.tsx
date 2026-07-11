'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, ChartLine, Home, Map, Settings } from 'lucide-react';
import { Brand } from '@/components/brand';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Hoje', icon: Home },
  { href: '/jornada', label: 'Jornada', icon: Map },
  { href: '/calendario', label: 'Calendário', icon: CalendarDays },
  { href: '/insights', label: 'Insights', icon: ChartLine },
  { href: '/configuracoes', label: 'Ajustes', icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideNav = pathname.startsWith('/onboarding') || pathname.startsWith('/auth');

  return (
    <div className="grain relative min-h-dvh">
      {!hideNav ? (
        <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" aria-label="Watchflow — início">
              <Brand compact />
            </Link>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
              {NAV.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'rounded-lg px-3 py-2 text-sm transition',
                      active ? 'bg-copper-dim text-copper-light' : 'text-muted hover:text-cream',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>
      ) : null}

      <main className={cn('mx-auto w-full max-w-5xl px-4', hideNav ? 'py-8' : 'pb-24 pt-6 md:pb-10')}>
        {children}
      </main>

      {!hideNav ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/92 backdrop-blur-md md:hidden"
          aria-label="Navegação móvel"
        >
          <ul className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px]',
                      active ? 'text-copper-light' : 'text-muted',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
