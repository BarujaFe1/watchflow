import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const DEFAULT_TZ = 'America/Sao_Paulo';

function formatInTimeZone(date: Date, timeZone: string, pattern: string): string {
  // Lightweight timezone formatting via Intl — avoids date-fns-tz dependency.
  if (pattern === 'yyyy-MM-dd') {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }
  if (pattern === 'H') {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      hour12: false,
    })
      .formatToParts(date)
      .find((part) => part.type === 'hour')
      ?.value?.replace(/^24$/, '0') ?? '0';
  }
  return format(date, pattern, { locale: ptBR });
}

export function todayInTimezone(timezone = DEFAULT_TZ): string {
  return formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd');
}

export function formatDatePt(date: string, pattern = "EEEE, d 'de' MMMM"): string {
  return format(parseISO(`${date}T12:00:00`), pattern, { locale: ptBR });
}

export function formatShortDatePt(date: string): string {
  return format(parseISO(`${date}T12:00:00`), 'd MMM yyyy', { locale: ptBR });
}

export function greetingForNow(timezone = DEFAULT_TZ): string {
  const hour = Number(formatInTimeZone(new Date(), timezone, 'H'));
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function zonedDate(date: string, timezone = DEFAULT_TZ): Date {
  void timezone;
  return parseISO(`${date.slice(0, 10)}T12:00:00`);
}
