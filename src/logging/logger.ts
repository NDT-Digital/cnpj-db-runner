import type { LogLevel, RunnerConfig } from "../config/types.js";

const priority: Record<LogLevel, number> = {
  trace: 10,
  debug: 20,
  info: 30,
  warning: 40,
  error: 50,
  fatal: 60,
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
  config: Pick<RunnerConfig, "logLevel" | "serviceName">,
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

    const line = `${JSON.stringify(payload)}\n`;

    if (level === "error" || level === "fatal") {
      process.stderr.write(line);
      return;
    }

    process.stdout.write(line);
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
