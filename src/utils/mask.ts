const secretKeys = new Set([
  "POSTGRES_URL",
  "DATABASE_URL",
  "WEBHOOK_SECRET",
  "FEDERAL_REVENUE_SHARE_TOKEN",
]);

export function maskValue(value: string | undefined): string | undefined {
  if (!value) return value;

  if (looksLikePostgresUrl(value)) {
    return maskDatabaseUrl(value);
  }

  if (value.length <= 6) return "***";
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}

export function maskDatabaseUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.password) url.password = "***";
    if (url.username) url.username = url.username ? `${url.username}` : "";
    return url.toString();
  } catch {
    return "***";
  }
}

export function looksLikePostgresUrl(value: string): boolean {
  return value.startsWith("postgres://") || value.startsWith("postgresql://");
}

export function maskArgs(args: string[]): string[] {
  const masked = [...args];
  const flagsWithSensitiveValue = new Set(["--db-url", "--share-token"]);

  for (let index = 0; index < masked.length; index += 1) {
    const current = masked[index];
    if (!current) continue;

    if (flagsWithSensitiveValue.has(current) && index + 1 < masked.length) {
      masked[index + 1] = "***";
      index += 1;
      continue;
    }

    if (current.startsWith("--db-url=")) {
      masked[index] = "--db-url=***";
      continue;
    }

    if (current.startsWith("--share-token=")) {
      masked[index] = "--share-token=***";
    }
  }

  return masked;
}

export function sanitizeConfigForOutput<T>(value: T): T {
  return sanitizeObject(value) as T;
}

function sanitizeObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeObject);

  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value)) {
      const upperKey = key.toUpperCase();
      const lowerKey = key.toLowerCase();
      const shouldMaskByName =
        lowerKey !== "secretsfile" &&
        (secretKeys.has(upperKey) ||
          lowerKey.includes("secret") ||
          lowerKey.includes("token"));

      if (shouldMaskByName) {
        output[key] = item ? "***" : item;
        continue;
      }

      if (typeof item === "string" && looksLikePostgresUrl(item)) {
        output[key] = maskDatabaseUrl(item);
        continue;
      }

      output[key] = sanitizeObject(item);
    }

    return output;
  }

  return value;
}
