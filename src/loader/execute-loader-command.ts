import path from "node:path";
import { execa } from "execa";
import type { RunnerConfig } from "../config/types.js";
import type { Logger } from "../logging/logger.js";
import { maskArgs } from "../utils/mask.js";
import type { LoaderCommandPlan, LoaderCommandResult } from "./types.js";

const maxBufferedOutputBytes = 128 * 1024;

interface ExecuteContext {
  jobId: string;
  runId: string;
  reference?: string;
  pipelineMode: string;
}

export async function executeLoaderCommand(
  plan: LoaderCommandPlan,
  config: RunnerConfig,
  logger: Logger,
  context: ExecuteContext,
): Promise<LoaderCommandResult> {
  const startedAtDate = new Date();
  const startedAt = startedAtDate.toISOString();
  const safeArgs = maskArgs(plan.args);

  logger.info("loader_command_started", "Comando do CNPJ DB Loader iniciado.", {
    jobId: context.jobId,
    runId: context.runId,
    command: plan.command,
    args: safeArgs,
    stage: plan.stage,
    reference: context.reference,
    pipelineMode: context.pipelineMode,
  });

  if (config.dryRun) {
    const finishedAtDate = new Date();
    const durationMs = finishedAtDate.getTime() - startedAtDate.getTime();

    logger.info(
      "loader_command_finished",
      "Dry-run concluído. O comando não foi executado.",
      {
        jobId: context.jobId,
        runId: context.runId,
        command: plan.command,
        args: safeArgs,
        stage: plan.stage,
        reference: context.reference,
        pipelineMode: context.pipelineMode,
        exitCode: 0,
        durationMs,
      },
    );

    return {
      ...plan,
      exitCode: 0,
      stdout: "",
      stderr: "",
      startedAt,
      finishedAt: finishedAtDate.toISOString(),
      durationMs,
      timedOut: false,
    };
  }

  let stdout = "";
  let stderr = "";
  let exitCode = 1;
  let timedOut = false;

  try {
    const subprocess = execa(plan.command, plan.args, {
      env: buildCommandEnv(),
      extendEnv: true,
      reject: false,
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      timeout:
        config.commandTimeoutMs > 0 ? config.commandTimeoutMs : undefined,
      windowsHide: true,
    });

    subprocess.stdout?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      stdout = appendLimited(stdout, text);
      forwardLoaderOutput(
        "loader_stdout",
        text,
        config,
        logger,
        context,
        plan.stage,
      );
    });

    subprocess.stderr?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      stderr = appendLimited(stderr, text);
      forwardLoaderOutput(
        "loader_stderr",
        text,
        config,
        logger,
        context,
        plan.stage,
      );
    });

    const result = await subprocess;
    stdout = appendLimited(stdout, normalizeOutput(result.stdout));
    stderr = appendLimited(stderr, normalizeOutput(result.stderr));
    timedOut = Boolean(result.timedOut);
    exitCode = timedOut ? 124 : (result.exitCode ?? 1);
  } catch (error) {
    timedOut = isTimedOutError(error);
    exitCode = timedOut ? 124 : 1;
    stderr = appendLimited(
      stderr,
      error instanceof Error ? error.message : String(error),
    );
  }

  const finishedAtDate = new Date();
  const durationMs = finishedAtDate.getTime() - startedAtDate.getTime();
  const event =
    exitCode === 0 ? "loader_command_finished" : "loader_command_failed";
  const level = exitCode === 0 ? "info" : "error";
  const message =
    exitCode === 0
      ? "Comando do CNPJ DB Loader concluído com sucesso."
      : "Falha ao executar comando do CNPJ DB Loader.";

  logger[level](event, message, {
    jobId: context.jobId,
    runId: context.runId,
    command: plan.command,
    args: safeArgs,
    stage: plan.stage,
    reference: context.reference,
    pipelineMode: context.pipelineMode,
    exitCode,
    durationMs,
    timedOut,
    error:
      exitCode === 0
        ? undefined
        : {
            stderr: stderr || undefined,
          },
  });

  return {
    ...plan,
    exitCode,
    stdout,
    stderr,
    startedAt,
    finishedAt: finishedAtDate.toISOString(),
    durationMs,
    timedOut,
  };
}

function appendLimited(current: string, next: string): string {
  const combined = current + next;
  if (Buffer.byteLength(combined, "utf8") <= maxBufferedOutputBytes)
    return combined;
  return combined.slice(-maxBufferedOutputBytes);
}

function normalizeOutput(
  value: string | string[] | Uint8Array | undefined,
): string {
  if (!value) return "";
  if (Array.isArray(value)) return value.join("\n");
  if (value instanceof Uint8Array) return Buffer.from(value).toString("utf8");
  return value;
}

function isTimedOutError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === "object" &&
    "timedOut" in error &&
    error.timedOut === true,
  );
}

function forwardLoaderOutput(
  event: "loader_stdout" | "loader_stderr",
  text: string,
  config: RunnerConfig,
  logger: Logger,
  context: ExecuteContext,
  stage: string,
): void {
  if (!config.forwardLoaderOutput) return;

  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;

    logger.debug(event, line, {
      jobId: context.jobId,
      runId: context.runId,
      stage,
      reference: context.reference,
      pipelineMode: context.pipelineMode,
    });
  }
}

function buildCommandEnv(): NodeJS.ProcessEnv {
  const localBin = path.resolve(process.cwd(), "node_modules", ".bin");
  const currentPath = process.env.PATH ?? "";

  return {
    ...process.env,
    PATH: currentPath.includes(localBin)
      ? currentPath
      : `${localBin}${path.delimiter}${currentPath}`,
  };
}
