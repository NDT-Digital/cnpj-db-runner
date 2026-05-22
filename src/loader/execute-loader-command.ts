import { spawn } from 'node:child_process';
import type { RunnerConfig } from '../config/types.js';
import type { Logger } from '../logging/logger.js';
import { maskArgs } from '../utils/mask.js';
import type { LoaderCommandPlan, LoaderCommandResult } from './types.js';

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

  logger.info('loader_command_started', 'Comando do CNPJ DB Loader iniciado.', {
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

    logger.info('loader_command_finished', 'Dry-run concluído. O comando não foi executado.', {
      jobId: context.jobId,
      runId: context.runId,
      command: plan.command,
      args: safeArgs,
      stage: plan.stage,
      reference: context.reference,
      pipelineMode: context.pipelineMode,
      exitCode: 0,
      durationMs,
    });

    return {
      ...plan,
      exitCode: 0,
      stdout: '',
      stderr: '',
      startedAt,
      finishedAt: finishedAtDate.toISOString(),
      durationMs,
      timedOut: false,
    };
  }

  return await new Promise<LoaderCommandResult>((resolve) => {
    const child = spawn(plan.command, plan.args, {
      env: process.env,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timeout = config.commandTimeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          child.kill('SIGTERM');
        }, config.commandTimeoutMs)
      : undefined;

    child.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stdout = appendLimited(stdout, text);
      forwardLoaderOutput('loader_stdout', text, config, logger, context, plan.stage);
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stderr = appendLimited(stderr, text);
      forwardLoaderOutput('loader_stderr', text, config, logger, context, plan.stage);
    });

    child.on('error', (error: Error) => {
      stderr = appendLimited(stderr, error.message);
    });

    child.on('close', (code) => {
      if (timeout) clearTimeout(timeout);

      const finishedAtDate = new Date();
      const durationMs = finishedAtDate.getTime() - startedAtDate.getTime();
      const exitCode = timedOut ? 124 : (code ?? 1);
      const event = exitCode === 0 ? 'loader_command_finished' : 'loader_command_failed';
      const level = exitCode === 0 ? 'info' : 'error';
      const message = exitCode === 0
        ? 'Comando do CNPJ DB Loader concluído com sucesso.'
        : 'Falha ao executar comando do CNPJ DB Loader.';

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
        error: exitCode === 0 ? undefined : {
          stderr: stderr || undefined,
        },
      });

      resolve({
        ...plan,
        exitCode,
        stdout,
        stderr,
        startedAt,
        finishedAt: finishedAtDate.toISOString(),
        durationMs,
        timedOut,
      });
    });
  });
}

function appendLimited(current: string, next: string): string {
  const combined = current + next;
  if (Buffer.byteLength(combined, 'utf8') <= maxBufferedOutputBytes) return combined;
  return combined.slice(-maxBufferedOutputBytes);
}

function forwardLoaderOutput(
  event: 'loader_stdout' | 'loader_stderr',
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
