export interface CronParts {
  minute: Set<number>;
  hour: Set<number>;
  dayOfMonth: Set<number>;
  month: Set<number>;
  dayOfWeek: Set<number>;
}

export interface ZonedDateParts {
  minute: number;
  hour: number;
  dayOfMonth: number;
  month: number;
  dayOfWeek: number;
}

export function parseCron(expression: string): CronParts {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error(`Invalid cron expression "${expression}". Expected 5 fields.`);
  }

  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields;

  if (!minute || !hour || !dayOfMonth || !month || !dayOfWeek) {
    throw new Error(`Invalid cron expression "${expression}". Empty fields are not allowed.`);
  }

  return {
    minute: parseCronField(minute, 0, 59),
    hour: parseCronField(hour, 0, 23),
    dayOfMonth: parseCronField(dayOfMonth, 1, 31),
    month: parseCronField(month, 1, 12),
    dayOfWeek: parseCronField(dayOfWeek.replace(/7/g, '0'), 0, 6),
  };
}

export function cronMatches(cron: CronParts, parts: ZonedDateParts): boolean {
  return cron.minute.has(parts.minute)
    && cron.hour.has(parts.hour)
    && cron.dayOfMonth.has(parts.dayOfMonth)
    && cron.month.has(parts.month)
    && cron.dayOfWeek.has(parts.dayOfWeek);
}

function parseCronField(field: string, min: number, max: number): Set<number> {
  const values = new Set<number>();

  for (const segment of field.split(',')) {
    const [rangePart, stepPart] = segment.split('/');
    const step = stepPart ? Number.parseInt(stepPart, 10) : 1;

    if (!rangePart) {
      throw new Error(`Invalid cron field segment "${segment}".`);
    }

    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid cron step "${stepPart}".`);
    }

    let start: number;
    let end: number;

    if (rangePart === '*') {
      start = min;
      end = max;
    } else if (rangePart.includes('-')) {
      const [rawStart, rawEnd] = rangePart.split('-');
      start = parseCronNumber(rawStart, min, max);
      end = parseCronNumber(rawEnd, min, max);
    } else {
      start = parseCronNumber(rangePart, min, max);
      end = start;
    }

    if (start > end) {
      throw new Error(`Invalid cron range "${rangePart}".`);
    }

    for (let value = start; value <= end; value += step) {
      values.add(value);
    }
  }

  return values;
}

function parseCronNumber(value: string | undefined, min: number, max: number): number {
  if (!value) throw new Error('Invalid empty cron value.');

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Cron value "${value}" must be between ${min} and ${max}.`);
  }

  return parsed;
}
