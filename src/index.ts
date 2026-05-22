#!/usr/bin/env node
import { loadConfig } from './config/env.js';
import { buildDoctorCommand } from './loader/build-loader-command.js';
import { executeLoaderCommand } from './loader/execute-loader-command.js';
import { createLogger } from './logging/logger.js';
import { PipelineRunner } from './runner/pipeline-runner.js';
import { RunnerScheduler } from './scheduler/scheduler.js';
import { createJobId, createRunId } from './utils/ids.js';
import { sanitizeConfigForOutput } from './utils/mask.js';

const command = process.argv[2] ?? 'schedule';

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const runner = new PipelineRunner(config, logger);

  if (command === 'print-config') {
    process.stdout.write(`${JSON.stringify(sanitizeConfigForOutput(config), null, 2)}\n`);
    return;
  }

  logger.info('runner_started', 'CNPJ DB Runner iniciado.', {
    command,
    pipelineMode: config.pipelineMode,
    scheduleEnabled: config.scheduleEnabled,
  });

  if (command === 'once') {
    await runner.run('manual');
    return;
  }

  if (command === 'doctor') {
    const now = new Date();
    const result = await executeLoaderCommand(buildDoctorCommand(config), config, logger, {
      jobId: createJobId(now),
      runId: createRunId(now),
      pipelineMode: 'doctor',
    });

    process.exitCode = result.exitCode;
    return;
  }

  if (command !== 'schedule') {
    logger.error('invalid_command', 'Comando inválido.', {
      command,
      availableCommands: ['schedule', 'once', 'doctor', 'print-config'],
    });
    process.exitCode = 1;
    return;
  }

  if (config.runOnStart) {
    void runner.run('startup');
  }

  const scheduler = new RunnerScheduler(config, logger, runner);
  scheduler.start();

  const shutdown = (signal: NodeJS.Signals): void => {
    scheduler.stop();
    logger.info('runner_stopped', 'CNPJ DB Runner finalizado.', {
      signal,
    });
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((error: unknown) => {
  const fallbackConfig = {
    logLevel: 'error' as const,
    serviceName: 'cnpj-db-runner',
  };
  const logger = createLogger(fallbackConfig);

  logger.fatal('runner_fatal_error', 'Falha fatal ao iniciar o CNPJ DB Runner.', {
    error: {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    },
  });

  process.exit(1);
});
