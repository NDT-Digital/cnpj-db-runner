import type { ZonedDateParts } from './cron.js';

export function getZonedDateParts(date: Date, timezone: string): ZonedDateParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    minute: '2-digit',
    hour: '2-digit',
    day: '2-digit',
    month: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map = new Map(parts.map((part) => [part.type, part.value]));
  const weekday = map.get('weekday') ?? 'Sun';

  return {
    minute: Number.parseInt(required(map, 'minute'), 10),
    hour: Number.parseInt(required(map, 'hour'), 10),
    dayOfMonth: Number.parseInt(required(map, 'day'), 10),
    month: Number.parseInt(required(map, 'month'), 10),
    dayOfWeek: weekdayToNumber(weekday),
  };
}

export function getMinuteKey(date: Date, timezone: string): string {
  const parts = getZonedDateParts(date, timezone);
  return `${parts.month}-${parts.dayOfMonth}-${parts.hour}-${parts.minute}`;
}

function required(map: Map<string, string>, key: string): string {
  const value = map.get(key);
  if (!value) throw new Error(`Could not read timezone part "${key}".`);
  return value;
}

function weekdayToNumber(value: string): number {
  const normalized = value.toLowerCase();
  if (normalized.startsWith('sun')) return 0;
  if (normalized.startsWith('mon')) return 1;
  if (normalized.startsWith('tue')) return 2;
  if (normalized.startsWith('wed')) return 3;
  if (normalized.startsWith('thu')) return 4;
  if (normalized.startsWith('fri')) return 5;
  if (normalized.startsWith('sat')) return 6;
  throw new Error(`Unsupported weekday "${value}".`);
}
