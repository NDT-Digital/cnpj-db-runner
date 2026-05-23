import type { LogFormat, LogLevel, RunnerConfig } from "../config/types.js";

const priority: Record<LogLevel, number> = {
  trace: 10,
  debug: 20,
  info: 30,
  warning: 40,
  error: 50,
  fatal: 60,
};

const ansi = {
  reset: "\u001b[0m",
  dim: "\u001b[2m",
  cyan: "\u001b[36m",
  green: "\u001b[32m",
  yellow: "\u001b[33m",
  red: "\u001b[31m",
  magenta: "\u001b[35m",
  gray: "\u001b[90m",
};

export interface Logger {
  trace(event: string, message: string, context?: LogContext): void;
  debug(event: string, message: string, context?: LogContext): void;
  info(event: string, message: string, context?: LogContext): void;
  warning(event: string, message: string, context?: LogContext): void;
  error(event: string, message: string, context?: LogContext): void;
  fatal(event: string, message: string, context?: LogContext): void;
}

export type LogContext = Record<string, unknown>;

export function createLogger(
  config: Pick<RunnerConfig, "logLevel" | "serviceName" | "logFormat">,
): Logger {
  function write(
    level: LogLevel,
    event: string,
    message: string,
    context: LogContext = {},
  ): void {
    if (priority[level] < priority[config.logLevel]) return;

    const payload = {
      timestamp: new Date().toISOString(),
      level,
      service: config.serviceName,
      event,
      ...context,
      message,
    };

    const stream =
      level === "error" || level === "fatal" ? process.stderr : process.stdout;
    const line = formatLogLine(
      config.logFormat,
      payload,
      level,
      event,
      message,
      context,
      stream.isTTY,
    );
    stream.write(line);
  }

  return {
    trace: (event, message, context) => write("trace", event, message, context),
    debug: (event, message, context) => write("debug", event, message, context),
    info: (event, message, context) => write("info", event, message, context),
    warning: (event, message, context) =>
      write("warning", event, message, context),
    error: (event, message, context) => write("error", event, message, context),
    fatal: (event, message, context) => write("fatal", event, message, context),
  };
}

function formatLogLine(
  format: LogFormat,
  payload: Record<string, unknown>,
  level: LogLevel,
  event: string,
  message: string,
  context: LogContext,
  streamIsTty: boolean | undefined,
): string {
  if (format === "json") return `${JSON.stringify(payload)}\n`;
  return formatPrettyLine(level, event, message, context, streamIsTty);
}

function formatPrettyLine(
  level: LogLevel,
  event: string,
  message: string,
  context: LogContext,
  streamIsTty: boolean | undefined,
): string {
  const useColors = Boolean(streamIsTty) && process.env.NO_COLOR === undefined;
  const time = colorize(
    new Date().toLocaleTimeString("pt-BR", { hour12: false }),
    "dim",
    useColors,
  );
  const tag = formatLevelTag(level, event, useColors);
  const eventLabel = colorize(`[${event}]`, "gray", useColors);
  const details = formatContext(context, useColors);
  const suffix = details ? ` ${details}` : "";

  return `${time} ${tag} ${eventLabel} ${message}${suffix}\n`;
}

function formatLevelTag(
  level: LogLevel,
  event: string,
  useColors: boolean,
): string {
  if (level === "info" && isSuccessEvent(event)) {
    return colorize("[OK]", "green", useColors);
  }

  const labels: Record<LogLevel, string> = {
    trace: "[TRACE]",
    debug: "[DEBUG]",
    info: "[INFO]",
    warning: "[WARN]",
    error: "[ERROR]",
    fatal: "[FATAL]",
  };

  const colors: Record<LogLevel, keyof typeof ansi> = {
    trace: "gray",
    debug: "gray",
    info: "cyan",
    warning: "yellow",
    error: "red",
    fatal: "magenta",
  };

  return colorize(labels[level], colors[level], useColors);
}

function isSuccessEvent(event: string): boolean {
  return (
    event.endsWith("_finished") ||
    event === "webhook_sent" ||
    event === "scheduled_check_finished"
  );
}

function formatContext(context: LogContext, useColors: boolean): string {
  const pairs = Object.entries(context)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      const renderedValue = renderContextValue(value);
      return `${colorize(key, "dim", useColors)}=${colorize(renderedValue, "dim", useColors)}`;
    });

  return pairs.join(" ");
}

function renderContextValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (value === null) return "null";

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function colorize(
  value: string,
  color: keyof typeof ansi,
  enabled: boolean,
): string {
  if (!enabled) return value;
  return `${ansi[color]}${value}${ansi.reset}`;
}
