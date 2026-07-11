import { cn } from '@/lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn('h-7 w-7', className)}
    >
      <rect x="3" y="6" width="26" height="20" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 12h26M3 20h26" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
      <circle cx="10" cy="16" r="2.2" fill="currentColor" className="text-copper" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" opacity="0.55" />
      <circle cx="22" cy="16" r="2.2" fill="currentColor" opacity="0.3" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 text-cream">
      <BrandMark />
      <div className={cn(compact && 'sr-only')}>
        <p className="font-serif text-lg leading-none tracking-tight">Watchflow</p>
        {!compact ? (
          <p className="mt-0.5 text-[11px] tracking-wide text-muted">Uma jornada, um episódio</p>
        ) : null}
      </div>
    </div>
  );
}
