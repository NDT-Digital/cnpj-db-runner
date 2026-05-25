#!/usr/bin/env node
import "dotenv/config";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import { loadConfig } from "./config/env.js";
import { logFormatSchema, pipelineModeSchema } from "./config/schema.js";
import {
  initConfigFile,
  initSecretsFile,
  listConfigKeys,
  listSecretKeys,
  readOperationalConfig,
  readSecretsConfig,
  resolveRunnerPaths,
  setConfigValue,
  setSecretValue,
  unsetConfigValue,
  unsetSecretValue,
} from "./config/files.js";
import { buildDoctorCommand } from "./loader/build-loader-command.js";
import { executeLoaderCommand } from "./loader/execute-loader-command.js";
import { createLogger } from "./logging/logger.js";
import { PipelineRunner } from "./runner/pipeline-runner.js";
import { RunnerScheduler } from "./scheduler/scheduler.js";
import { createJobId, createRunId } from "./utils/ids.js";
import { sanitizeConfigForOutput } from "./utils/mask.js";
import type { LogFormat, PipelineMode, RunnerConfig } from "./config/types.js";

interface PackageMetadata {
  version: string;
}

function getPackageVersion(): string {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const packageJsonPath = resolve(currentDir, "../package.json");

  const packageJson = JSON.parse(
    readFileSync(packageJsonPath, "utf-8"),
  ) as PackageMetadata;

  return packageJson.version;
}

interface LogFormatOption {
  logFormat?: string;
}

interface RunOnceOptions extends LogFormatOption {
  pipelineMode?: string;
}

async function runSchedule(options: LogFormatOption = {}): Promise<void> {
  const config = applyLogFormatOverride(loadConfig(), options);
  const logger = createLogger(config);
  const runner = new PipelineRunner(config, logger);

  logger.info("runner_started", "CNPJ DB Runner iniciado.", {
    command: "schedule",
    pipelineMode: config.pipelineMode,
    scheduleEnabled: config.scheduleEnabled,
    configFile: config.configFile,
  });

  if (config.runOnStart) {
    void runner.run("startup");
  }

  const scheduler = new RunnerScheduler(config, logger, runner);
  scheduler.start();

  const shutdown = (signal: NodeJS.Signals): void => {
    scheduler.stop();
    logger.info("runner_stopped", "CNPJ DB Runner finalizado.", {
      signal,
    });
    process.exit(0);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

async function runOnce(options: RunOnceOptions = {}): Promise<void> {
  const config = applyRunOnceOverrides(loadConfig(), options);
  const logger = createLogger(config);
  const runner = new PipelineRunner(config, logger);

  logger.info("runner_started", "CNPJ DB Runner iniciado.", {
    command: "once",
    pipelineMode: config.pipelineMode,
    configFile: config.configFile,
  });

  await runner.run("manual");
}

async function runDoctor(options: LogFormatOption = {}): Promise<void> {
  const config = applyLogFormatOverride(loadConfig(), options);
  const logger = createLogger(config);

  logger.info("runner_started", "CNPJ DB Runner iniciado.", {
    command: "doctor",
    configFile: config.configFile,
  });

  const now = new Date();
  const result = await executeLoaderCommand(
    buildDoctorCommand(config),
    config,
    logger,
    {
      jobId: createJobId(now),
      runId: createRunId(now),
      pipelineMode: "doctor",
    },
  );

  process.exitCode = result.exitCode;
}

async function printConfig(): Promise<void> {
  const config = loadConfig();
  process.stdout.write(
    `${JSON.stringify(sanitizeConfigForOutput(config), null, 2)}\n`,
  );
}

async function initFiles(force: boolean): Promise<void> {
  const paths = resolveRunnerPaths();
  const configStatus = await initConfigFile(paths, force);
  const secretsStatus = await initSecretsFile(paths, force);

  process.stdout.write(`Configuração: ${describeStatus(configStatus)}\n`);
  process.stdout.write(`Segredos: ${describeStatus(secretsStatus)}\n`);
  process.stdout.write(`Diretório: ${paths.homeDir}\n`);
  process.stdout.write(`Arquivo de configuração: ${paths.configFile}\n`);
  process.stdout.write(`Arquivo de segredos: ${paths.secretsFile}\n`);
}

function describeStatus(status: "created" | "kept" | "overwritten"): string {
  if (status === "created") return "criada";
  if (status === "overwritten") return "sobrescrita";
  return "mantida";
}

function applyLogFormatOverride(
  config: RunnerConfig,
  options: LogFormatOption,
): RunnerConfig {
  if (!options.logFormat) return config;

  return {
    ...config,
    logFormat: parseLogFormatOption(options.logFormat),
  };
}

function applyRunOnceOverrides(
  config: RunnerConfig,
  options: RunOnceOptions,
): RunnerConfig {
  return {
    ...applyLogFormatOverride(config, options),
    pipelineMode: options.pipelineMode
      ? parsePipelineModeOption(options.pipelineMode)
      : config.pipelineMode,
  };
}

function parseLogFormatOption(value: string): LogFormat {
  const parsed = logFormatSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Formato de log inválido "${value}". Use json ou pretty.`);
  }

  return parsed.data;
}

function parsePipelineModeOption(value: string): PipelineMode {
  const parsed = pipelineModeSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      `Pipeline inválida "${value}". Use uma das opções: ${pipelineModeSchema.options.join(", ")}.`,
    );
  }

  return parsed.data;
}

function buildProgram(): Command {
  const program = new Command();

  const packageVersion = getPackageVersion();

  program
    .name("cnpj-db-runner")
    .description(
      "Agendador e orquestrador Docker-first para execuções do CNPJ DB Loader.",
    )
    .version(
      packageVersion,
      "-v, --version",
      "Mostra a versão do CNPJ DB Runner.",
    )
    .showHelpAfterError();

  program
    .command("version")
    .alias("v")
    .description("Mostra a versão do CNPJ DB Runner.")
    .action(() => {
      process.stdout.write(`${packageVersion}\n`);
    });

  program
    .command("schedule")
    .description("Inicia o Runner em modo contínuo usando o cron configurado.")
    .option(
      "--log-format <format>",
      "Sobrescreve o formato de log desta execução: json ou pretty.",
    )
    .action(runSchedule);

  program
    .command("once")
    .description("Executa uma rodada manual usando a configuração atual.")
    .option(
      "--log-format <format>",
      "Sobrescreve o formato de log desta execução: json ou pretty.",
    )
    .option(
      "-p, --pipeline-mode <mode>",
      "Sobrescreve o pipelineMode apenas para esta execução.",
    )
    .action(runOnce);

  program
    .command("doctor")
    .description("Executa o doctor do CNPJ DB Loader com a configuração atual.")
    .option(
      "--log-format <format>",
      "Sobrescreve o formato de log desta execução: json ou pretty.",
    )
    .action(runDoctor);

  program
    .command("print-config")
    .description(
      "Mostra a configuração final carregada, com segredos mascarados.",
    )
    .action(printConfig);

  program
    .command("init")
    .description(
      "Cria ~/.cnpj-db-runner/config.json e ~/.cnpj-db-runner/secrets.json.",
    )
    .option("-f, --force", "Sobrescreve arquivos existentes.")
    .action(async (options: { force?: boolean }) => {
      await initFiles(Boolean(options.force));
    });

  const config = program
    .command("config")
    .description("Gerencia o arquivo config.json do Runner.");

  config
    .command("init")
    .description("Cria somente o arquivo config.json.")
    .option("-f, --force", "Sobrescreve o arquivo existente.")
    .action(async (options: { force?: boolean }) => {
      const paths = resolveRunnerPaths();
      const status = await initConfigFile(paths, Boolean(options.force));
      process.stdout.write(
        `Configuração: ${describeStatus(status)}\n${paths.configFile}\n`,
      );
    });

  config
    .command("path")
    .description("Mostra o caminho do arquivo config.json.")
    .action(() => {
      process.stdout.write(`${resolveRunnerPaths().configFile}\n`);
    });

  config
    .command("show")
    .description("Mostra o config.json mesclado com os valores padrão.")
    .action(async () => {
      const paths = resolveRunnerPaths();
      const value = await readOperationalConfig(paths);
      process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    });

  config
    .command("keys")
    .description("Lista as chaves configuráveis do config.json.")
    .action(() => {
      process.stdout.write(`${listConfigKeys().join("\n")}\n`);
    });

  config
    .command("set <key> <value>")
    .description(
      'Altera uma configuração. Ex: config set schedule.cron "0 3 * * *"',
    )
    .action(async (key: string, value: string) => {
      const paths = resolveRunnerPaths();
      await setConfigValue(paths, key, value);
      process.stdout.write(`Configuração atualizada: ${key}\n`);
    });

  config
    .command("unset <key>")
    .description(
      "Remove uma configuração do config.json, voltando ao valor padrão.",
    )
    .action(async (key: string) => {
      const paths = resolveRunnerPaths();
      await unsetConfigValue(paths, key);
      process.stdout.write(`Configuração removida: ${key}\n`);
    });

  const secrets = program
    .command("secrets")
    .description("Gerencia o arquivo secrets.json opcional do Runner.");

  secrets
    .command("init")
    .description("Cria somente o arquivo secrets.json.")
    .option("-f, --force", "Sobrescreve o arquivo existente.")
    .action(async (options: { force?: boolean }) => {
      const paths = resolveRunnerPaths();
      const status = await initSecretsFile(paths, Boolean(options.force));
      process.stdout.write(
        `Segredos: ${describeStatus(status)}\n${paths.secretsFile}\n`,
      );
    });

  secrets
    .command("path")
    .description("Mostra o caminho do arquivo secrets.json.")
    .action(() => {
      process.stdout.write(`${resolveRunnerPaths().secretsFile}\n`);
    });

  secrets
    .command("show")
    .description("Mostra o secrets.json com valores mascarados.")
    .action(async () => {
      const paths = resolveRunnerPaths();
      const value = await readSecretsConfig(paths);
      process.stdout.write(
        `${JSON.stringify(sanitizeConfigForOutput(value), null, 2)}\n`,
      );
    });

  secrets
    .command("keys")
    .description("Lista as chaves aceitas no secrets.json.")
    .action(() => {
      process.stdout.write(`${listSecretKeys().join("\n")}\n`);
    });

  secrets
    .command("set <key> <value>")
    .description(
      'Altera um segredo. Ex: secrets set postgresUrl "postgres://..."',
    )
    .action(async (key: string, value: string) => {
      const paths = resolveRunnerPaths();
      await setSecretValue(paths, key, value);
      process.stdout.write(`Segredo atualizado: ${key}\n`);
    });

  secrets
    .command("unset <key>")
    .description("Remove um segredo do secrets.json.")
    .action(async (key: string) => {
      const paths = resolveRunnerPaths();
      await unsetSecretValue(paths, key);
      process.stdout.write(`Segredo removido: ${key}\n`);
    });

  return program;
}

function parseSafeLogFormat(value: string | undefined): LogFormat {
  if (!value) return "json";
  const parsed = logFormatSchema.safeParse(value);
  return parsed.success ? parsed.data : "json";
}

async function main(): Promise<void> {
  const program = buildProgram();
  const args =
    process.argv.length <= 2 ? [...process.argv, "schedule"] : process.argv;
  await program.parseAsync(args);
}

main().catch((error: unknown) => {
  const logger = createLogger({
    logLevel: "error",
    serviceName: "cnpj-db-runner",
    logFormat: parseSafeLogFormat(process.env.LOG_FORMAT),
  });

  logger.fatal(
    "runner_fatal_error",
    "Falha fatal ao executar o CNPJ DB Runner.",
    {
      error: {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
    },
  );

  process.exit(1);
});
